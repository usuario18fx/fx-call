"""Accounts: registration, email verification, login (+TOTP), refresh rotation, reset, sessions."""
import base64
import io
import secrets
from datetime import timedelta
from typing import Literal, Optional

import pyotp
import qrcode
from PIL import Image, ImageOps
from fastapi import APIRouter, Depends, HTTPException, Request
from pwdlib import PasswordHash
from pydantic import BaseModel, EmailStr, Field, field_validator, model_validator
from pymongo.errors import DuplicateKeyError

from account_identity import normalize_identifier, normalize_username, identity_query, mask_email

from core import (REFRESH_DAYS, aware, clean, client_ip, code_hash, current_user, db, gen_code,
                  make_access_token, new_id, now, ok, public_user, rate_limit, sha256)
from emailer import send_code_email

router = APIRouter(prefix="/api/auth", tags=["auth"])
passwords = PasswordHash.recommended()
DUMMY_HASH = passwords.hash("fxcall-constant-dummy-password")
MAX_FAILED = 5
LOCK_MINUTES = 15
CODE_MINUTES = 15


class Device(BaseModel):
    platform: Literal["ios", "android", "web"] = "web"
    os: str = Field(default="", max_length=60)
    name: str = Field(default="", max_length=80)


class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=10, max_length=128)
    display_name: str = Field(default="", max_length=60)
    username: Optional[str] = None

    @field_validator("username", mode="before")
    @classmethod
    def valid_username(cls, value):
        return normalize_username(value)


class IdentityIn(BaseModel):
    # Retain the wire key `email` for existing clients; value may also be a username.
    email: str = Field(min_length=1, max_length=254)

    @field_validator("email")
    @classmethod
    def valid_identity(cls, value):
        return normalize_identifier(value)


class EmailIn(BaseModel):
    email: EmailStr


class CodeIn(IdentityIn):
    code: str = Field(pattern=r"^\d{6}$")
    device: Device = Device()


class LoginIn(IdentityIn):
    password: str = Field(min_length=1, max_length=128)
    totp_code: Optional[str] = Field(default=None, pattern=r"^\d{6}$")
    device: Device = Device()


class RefreshIn(BaseModel):
    refresh_token: str = Field(min_length=20, max_length=256)


class RecoveryCodeIn(IdentityIn):
    code: str = Field(pattern=r"^\d{6}$")


class ResetIn(BaseModel):
    email: Optional[str] = Field(default=None, max_length=254)
    code: Optional[str] = Field(default=None, pattern=r"^\d{6}$")
    reset_token: Optional[str] = Field(default=None, min_length=32, max_length=256)
    password: str = Field(min_length=10, max_length=128)

    @model_validator(mode="after")
    def reset_proof(self):
        if not self.reset_token and not (self.email and self.code):
            raise ValueError("Verifica el código de recuperación antes de cambiar la contraseña.")
        return self


class PrivateProfileInfo(BaseModel):
    age: Optional[int] = Field(default=None, ge=18, le=99)
    role: Optional[Literal["Top", "Vers", "Btm"]] = None
    body_type: Optional[Literal["Slim", "Fit", "Muscular", "Average", "Stocky", "Chubby", "Large"]] = None
    into: str = Field(default="", max_length=240)
    kinks: list[Literal["Body Hair", "Jockstraps", "Uniforms", "Masks", "Edging", "BDSM", "Feet", "Hands", "Leather", "Rubber", "Sportswear", "Underwear"]] = Field(default_factory=list, max_length=6)

    @field_validator("kinks")
    @classmethod
    def unique_kinks(cls, value):
        if len(set(value)) != len(value):
            raise ValueError("Choose up to six different kinks.")
        return value


def owner_profile(user: dict) -> dict:
    # Only authenticated account/session responses include these private fields.
    return public_user(user) | {"private_info": PrivateProfileInfo.model_validate(user.get("private_info") or {}).model_dump(), "profile_photo": user.get("profile_photo")}


class ProfileIn(BaseModel):
    display_name: str = Field(min_length=1, max_length=60)
    username: Optional[str] = None
    bio: str = Field(default="", max_length=240)
    current_password: str = Field(min_length=1, max_length=128)
    private_info: Optional[PrivateProfileInfo] = None
    profile_photo: Optional[str] = Field(default=None, max_length=4000000)

    @field_validator("username", mode="before")
    @classmethod
    def valid_username(cls, value):
        return normalize_username(value)


class ChangePasswordIn(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=10, max_length=128)


class TotpIn(BaseModel):
    code: str = Field(pattern=r"^\d{6}$")


class TotpDisableIn(BaseModel):
    password: str = Field(min_length=1, max_length=128)
    code: str = Field(pattern=r"^\d{6}$")


# ---------------------------------------------------------------- helpers
async def issue_challenge(kind: str, email: str) -> None:
    code = gen_code()
    salt = new_id()
    await db.challenges.delete_many({"kind": kind, "email": email})
    await db.challenges.insert_one({
        "id": new_id(), "kind": kind, "email": email, "salt": salt, "code_hash": code_hash(code, salt),
        "attempts": 0, "expires_at": now() + timedelta(minutes=CODE_MINUTES), "created_at": now(),
    })
    await send_code_email(email, {"verify": "verify", "reset": "reset", "guest": "guest"}[kind], code)


async def consume_challenge(kind: str, email: str, code: str) -> None:
    ch = await db.challenges.find_one({"kind": kind, "email": email})
    if not ch or aware(ch["expires_at"]) <= now():
        raise HTTPException(400, "Code invalid or expired. Request a new one.")
    if ch["attempts"] >= 5:
        await db.challenges.delete_one({"id": ch["id"]})
        raise HTTPException(400, "Too many wrong codes. Request a new one.")
    if not secrets.compare_digest(ch["code_hash"], code_hash(code, ch["salt"])):
        await db.challenges.update_one({"id": ch["id"]}, {"$inc": {"attempts": 1}})
        raise HTTPException(400, "Incorrect code.")
    await db.challenges.delete_one({"id": ch["id"]})


async def issue_session(user: dict, device: Device, request: Request) -> dict:
    sid, refresh = new_id(), secrets.token_urlsafe(48)
    await db.sessions.insert_one({
        "id": sid, "user_id": user["id"], "refresh_hash": sha256(refresh), "platform": device.platform,
        "os": device.os, "device_name": device.name, "ip": client_ip(request), "created_at": now(),
        "last_used_at": now(), "expires_at": now() + timedelta(days=REFRESH_DAYS), "revoked_at": None,
    })
    return {"access_token": make_access_token(user["id"], sid), "refresh_token": refresh, "token_type": "bearer", "user": owner_profile(user)}


async def revoke_all(user_id: str) -> None:
    await db.sessions.update_many({"user_id": user_id, "revoked_at": None}, {"$set": {"revoked_at": now()}})


# ---------------------------------------------------------------- routes
@router.post("/register", status_code=202)
async def register(body: RegisterIn, request: Request):
    await rate_limit(f"register:{client_ip(request)}", 10, 3600)
    email = body.email.lower()
    existing = await db.users.find_one({"email": email})
    if existing and existing.get("verified"):
        raise HTTPException(409, "Ya existe una cuenta con este email. Inicia sesión.")
    if body.username:
        owner = await db.users.find_one({"username": body.username})
        if owner and (not existing or owner["id"] != existing["id"]):
            raise HTTPException(409, "Ese username no está disponible. Elige otro o déjalo vacío.")
    fields = {"password_hash": passwords.hash(body.password),
              "display_name": body.display_name.strip() or body.username or email.split("@")[0]}
    if body.username:
        fields["username"] = body.username
    try:
        if existing:
            await db.users.update_one({"id": existing["id"]}, {"$set": fields})
        else:
            await db.users.insert_one({"id": new_id(), "email": email, **fields,
                "bio": "", "profile_completed": False,
                "verified": False, "totp_secret": None, "failed_logins": 0, "locked_until": None, "created_at": now()})
    except DuplicateKeyError:
        raise HTTPException(409, "El email o username ya está en uso. Revisa los datos.")
    await issue_challenge("verify", email)
    return {"message": "Verification code sent.", "email": email}


@router.post("/resend-verification", status_code=202)
async def resend_verification(body: IdentityIn, request: Request):
    identity = body.email
    user = await db.users.find_one(identity_query(identity))
    email = user["email"] if user else identity
    await rate_limit(f"resend:{email}", 5, 3600)
    await rate_limit(f"resend-ip:{client_ip(request)}", 20, 3600)
    if user and not user.get("verified"):
        await issue_challenge("verify", email)
    return {"message": "If the account needs verification, a code has been sent."}


@router.post("/verify-email")
async def verify_email(body: CodeIn, request: Request):
    await rate_limit(f"verify-ip:{client_ip(request)}", 30, 900)
    account = await db.users.find_one(identity_query(body.email))
    email = account["email"] if account else body.email
    await rate_limit(f"verify:{email}", 15, 900)
    await consume_challenge("verify", email, body.code)
    user = await db.users.find_one_and_update({"email": email}, {"$set": {"verified": True}}, return_document=True)
    if not user:
        raise HTTPException(400, "Code invalid or expired.")
    return await issue_session(user, body.device, request)


@router.post("/login")
async def login(body: LoginIn, request: Request):
    identity = body.email
    await rate_limit(f"login-ip:{client_ip(request)}", 30, 600)
    await rate_limit(f"login:{identity}", 15, 600)
    user = await db.users.find_one(identity_query(identity))
    if user:
        await rate_limit(f"login-account:{user['id']}", 15, 600)
    if user and user.get("locked_until") and aware(user["locked_until"]) > now():
        raise HTTPException(423, "Too many failed attempts. Account temporarily locked for 15 minutes.")
    valid = passwords.verify(body.password, user["password_hash"]) if user else passwords.verify(body.password, DUMMY_HASH)
    if not user or not valid:
        if user:
            failed = user.get("failed_logins", 0) + 1
            upd = {"failed_logins": failed}
            if failed >= MAX_FAILED:
                upd = {"failed_logins": 0, "locked_until": now() + timedelta(minutes=LOCK_MINUTES)}
            await db.users.update_one({"id": user["id"]}, {"$set": upd})
        raise HTTPException(401, "Username, email o contraseña incorrectos.")
    if not user.get("verified"):
        await issue_challenge("verify", user["email"])
        raise HTTPException(403, "email_not_verified")
    if user.get("totp_secret"):
        if not body.totp_code:
            raise HTTPException(401, "totp_required")
        totp = pyotp.TOTP(user["totp_secret"])
        step = int(now().timestamp() // 30)
        if not totp.verify(body.totp_code, valid_window=1) or user.get("totp_last_step") == f"{step}:{body.totp_code}":
            raise HTTPException(401, "invalid_totp")
        await db.users.update_one({"id": user["id"]}, {"$set": {"totp_last_step": f"{step}:{body.totp_code}"}})
    await db.users.update_one({"id": user["id"]}, {"$set": {"failed_logins": 0, "locked_until": None}})
    return await issue_session(user, body.device, request)


@router.post("/refresh")
async def refresh(body: RefreshIn, request: Request):
    await rate_limit(f"refresh-ip:{client_ip(request)}", 120, 600)
    session = await db.sessions.find_one_and_update(
        {"refresh_hash": sha256(body.refresh_token), "revoked_at": None},
        {"$set": {"revoked_at": now()}},
    )
    if not session or aware(session["expires_at"]) <= now():
        raise HTTPException(401, "Invalid refresh token")
    user = await db.users.find_one({"id": session["user_id"]})
    if not user:
        raise HTTPException(401, "Invalid refresh token")
    new_refresh = secrets.token_urlsafe(48)
    sid = new_id()
    await db.sessions.insert_one({**{k: v for k, v in session.items() if k != "_id"}, "id": sid, "refresh_hash": sha256(new_refresh),
                                  "revoked_at": None, "last_used_at": now(), "ip": client_ip(request)})
    return {"access_token": make_access_token(user["id"], sid), "refresh_token": new_refresh, "token_type": "bearer", "user": owner_profile(user)}


@router.post("/forgot", status_code=202)
async def forgot(body: IdentityIn, request: Request):
    await rate_limit(f"forgot:{body.email}", 5, 3600)
    await rate_limit(f"forgot-ip:{client_ip(request)}", 20, 3600)
    user = await db.users.find_one(identity_query(body.email))
    if user:
        await rate_limit(f"forgot-account:{user['id']}", 5, 3600)
        await issue_challenge("reset", user["email"])
    # Never expose account existence or a username-to-email link before proof of ownership.
    return {"message": "Si existe la cuenta, enviamos un código a su email registrado."}


@router.post("/recovery/verify")
async def verify_recovery(body: RecoveryCodeIn, request: Request):
    await rate_limit(f"recovery-ip:{client_ip(request)}", 20, 900)
    await rate_limit(f"recovery:{body.email}", 10, 900)
    user = await db.users.find_one(identity_query(body.email))
    if not user:
        raise HTTPException(400, "Código incorrecto o caducado.")
    await consume_challenge("reset", user["email"], body.code)
    token = secrets.token_urlsafe(48)
    await db.challenges.delete_many({"kind": "reset_grant", "email": user["email"]})
    await db.challenges.insert_one({"id": new_id(), "kind": "reset_grant", "email": user["email"],
        "token_hash": sha256(token), "expires_at": now() + timedelta(minutes=5), "created_at": now()})
    return {"reset_token": token, "masked_email": mask_email(user["email"])}


@router.post("/reset")
async def reset(body: ResetIn, request: Request):
    await rate_limit(f"reset-ip:{client_ip(request)}", 20, 900)
    if body.reset_token:
        grant = await db.challenges.find_one_and_delete({"kind": "reset_grant", "token_hash": sha256(body.reset_token), "expires_at": {"$gt": now()}})
        if not grant:
            raise HTTPException(400, "La autorización caducó. Solicita otro código.")
        email = grant["email"]
    else:
        # Backward compatible reset for already installed clients using email + code.
        account = await db.users.find_one(identity_query(body.email))
        email = account["email"] if account else body.email
        await rate_limit(f"reset:{email}", 15, 900)
        await consume_challenge("reset", email, body.code)
    user = await db.users.find_one({"email": email})
    if not user:
        raise HTTPException(400, "Código incorrecto o caducado.")
    await db.users.update_one({"id": user["id"]}, {"$set": {"password_hash": passwords.hash(body.password), "verified": True, "failed_logins": 0, "locked_until": None}})
    await db.challenges.delete_many({"kind": "reset_grant", "email": email})
    await revoke_all(user["id"])
    return ok(message="Contraseña actualizada. Inicia sesión con tu nueva contraseña.")


@router.get("/me")
async def me(user=Depends(current_user)):
    return owner_profile(user)


@router.patch("/me")
async def update_me(body: ProfileIn, user=Depends(current_user)):
    await rate_limit(f"profile-confirm:{user['id']}", 10, 900)
    if not passwords.verify(body.current_password, user["password_hash"]):
        raise HTTPException(400, "La contraseña no es correcta. No se guardaron los cambios.")
    if not body.display_name.strip():
        raise HTTPException(422, "Escribe el nombre que quieres mostrar.")
    if body.username:
        owner = await db.users.find_one({"username": body.username})
        if owner and owner["id"] != user["id"]:
            raise HTTPException(409, "Ese username no está disponible.")
    fields = {"display_name": body.display_name.strip(), "bio": body.bio.strip(), "profile_completed": True}
    if body.private_info is not None:
        fields["private_info"] = body.private_info.model_dump()
    if "profile_photo" in body.model_fields_set:
        if body.profile_photo is None:
            fields["profile_photo"] = None
        else:
            try:
                header, encoded = body.profile_photo.split(",", 1)
                if header != "data:image/jpeg;base64":
                    raise ValueError("Invalid image type")
                raw = base64.b64decode(encoded, validate=True)
                if len(raw) > 2900000:
                    raise ValueError("Image too large")
                with Image.open(io.BytesIO(raw)) as image:
                    if image.format != "JPEG" or image.width * image.height > 16000000:
                        raise ValueError("Invalid image")
                    photo = ImageOps.fit(ImageOps.exif_transpose(image).convert("RGB"), (320, 320))
                    output = io.BytesIO()
                    photo.save(output, format="JPEG", quality=85)
                fields["profile_photo"] = "data:image/jpeg;base64," + base64.b64encode(output.getvalue()).decode("ascii")
            except (ValueError, OSError, Image.DecompressionBombError):
                raise HTTPException(422, "La foto no es válida.")
    update = {"$set": fields}
    if body.username:
        fields["username"] = body.username
    else:
        update["$unset"] = {"username": ""}
    try:
        await db.users.update_one({"id": user["id"]}, update)
    except DuplicateKeyError:
        raise HTTPException(409, "Ese username no está disponible.")
    return owner_profile({**user, **fields, "username": body.username})


@router.post("/change-password")
async def change_password(body: ChangePasswordIn, user=Depends(current_user)):
    if not passwords.verify(body.current_password, user["password_hash"]):
        raise HTTPException(400, "Current password is incorrect.")
    await db.users.update_one({"id": user["id"]}, {"$set": {"password_hash": passwords.hash(body.new_password)}})
    await db.sessions.update_many({"user_id": user["id"], "revoked_at": None, "id": {"$ne": user["_sid"]}}, {"$set": {"revoked_at": now()}})
    return ok(message="Password changed. Other devices were signed out.")


@router.post("/2fa/setup")
async def totp_setup(user=Depends(current_user)):
    if user.get("totp_secret"):
        raise HTTPException(400, "Two-factor sign-in is already enabled.")
    secret = pyotp.random_base32()
    await db.users.update_one({"id": user["id"]}, {"$set": {"totp_pending": secret}})
    uri = pyotp.TOTP(secret).provisioning_uri(name=user["email"], issuer_name="FX CALL")
    img = qrcode.make(uri, border=2)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return {"secret": secret, "otpauth_uri": uri, "qr_png_base64": base64.b64encode(buf.getvalue()).decode()}


@router.post("/2fa/confirm")
async def totp_confirm(body: TotpIn, user=Depends(current_user)):
    await rate_limit(f"totp:{user['id']}", 10, 600)
    secret = user.get("totp_pending")
    if not secret or not pyotp.TOTP(secret).verify(body.code, valid_window=1):
        raise HTTPException(400, "Invalid code.")
    await db.users.update_one({"id": user["id"]}, {"$set": {"totp_secret": secret}, "$unset": {"totp_pending": ""}})
    return ok(enabled=True)


@router.post("/2fa/disable")
async def totp_disable(body: TotpDisableIn, user=Depends(current_user)):
    await rate_limit(f"totp:{user['id']}", 10, 600)
    if not user.get("totp_secret") or not passwords.verify(body.password, user["password_hash"]) \
            or not pyotp.TOTP(user["totp_secret"]).verify(body.code, valid_window=1):
        raise HTTPException(400, "Password or code is incorrect.")
    await db.users.update_one({"id": user["id"]}, {"$set": {"totp_secret": None}})
    return ok(enabled=False)


@router.get("/sessions")
async def list_sessions(user=Depends(current_user)):
    docs = await db.sessions.find({"user_id": user["id"], "revoked_at": None, "expires_at": {"$gt": now()}}, {"_id": 0}).sort("created_at", -1).to_list(50)
    return [{**clean(d, drop=("ip",)), "current": d["id"] == user["_sid"]} for d in docs]


@router.delete("/sessions/{sid}")
async def revoke_session(sid: str, user=Depends(current_user)):
    res = await db.sessions.update_one({"id": sid, "user_id": user["id"], "revoked_at": None}, {"$set": {"revoked_at": now()}})
    if not res.matched_count:
        raise HTTPException(404, "Session not found")
    return ok()


@router.post("/logout")
async def logout(user=Depends(current_user)):
    await db.sessions.update_one({"id": user["_sid"]}, {"$set": {"revoked_at": now()}})
    return ok()


@router.post("/logout-all")
async def logout_all(user=Depends(current_user)):
    await revoke_all(user["id"])
    return ok()


# Opt-in, short-lived availability. No video, audio, email or private_info is returned.
class OnLiveIn(BaseModel):
    active: bool

@router.post("/onlive")
async def set_onlive(body: OnLiveIn, user=Depends(current_user)):
    await rate_limit(f"onlive:{user['id']}", 30, 60)
    if body.active:
        await db.users.update_one({"id": user["id"]}, {"$set": {
            "onlive_until": now() + timedelta(seconds=45), "onlive_sid": user["_sid"]
        }})
    else:
        await db.users.update_one({"id": user["id"], "onlive_sid": user["_sid"]},
                                  {"$unset": {"onlive_until": "", "onlive_sid": ""}})
    return ok()

@router.get("/onlive")
async def list_onlive(user=Depends(current_user)):
    await rate_limit(f"onlive-list:{user['id']}", 30, 60)
    # Query deliberately projects public display fields only, and caps payload size.
    rows = await db.users.find(
        {"id": {"$ne": user["id"]}, "onlive_until": {"$gt": now()}},
        {"_id": 0, "id": 1, "display_name": 1, "username": 1, "profile_photo": 1}
    ).sort("onlive_until", -1).limit(36).to_list(length=36)
    return rows
