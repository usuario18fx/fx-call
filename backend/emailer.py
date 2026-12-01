"""Emergent managed email (Resend) with fixed server-side templates only."""
import ipaddress
import logging
import os
import re
from html import escape
from html.parser import HTMLParser
from urllib.parse import urlparse

import httpx
from fastapi import HTTPException

from core import db, new_id, now

logger = logging.getLogger("fxcall.email")

EMAIL_BASE_URL = "https://integrations.emergentagent.com"
EMAIL_KEY = os.environ["EMERGENT_EMAIL_KEY"]
EMAIL_FROM_NAME = os.environ["EMAIL_FROM_NAME"]
EMAIL_REPLY_TO = os.environ.get("EMAIL_REPLY_TO")
# Preview-only test outbox: codes for reserved test domains are written to Mongo instead of being sent.
DEV_OUTBOX = os.environ.get("EMAIL_DEV_OUTBOX", "false").lower() == "true"
TEST_DOMAINS = ("example.com", "test.fxcall")

_SHORTENERS = ("bit.ly", "tinyurl.com", "t.co", "is.gd", "cutt.ly", "goo.gl", "rebrand.ly")
_CRED_ASK = ("reply with your password", "reply with the code", "send your password", "cvv",
             "send us your password", "enter your password below", "confirm your card number",
             "your full card number", "seed phrase", "recovery phrase", "verify your card",
             "social security number", "confirm your bank details")
_HOSTISH = re.compile(r"\b(?:https?://)?((?:[a-z0-9-]+\.)+[a-z]{2,})", re.I)


def _host_ok(host: str) -> bool:
    if not host or "xn--" in host:
        return False
    try:
        ipaddress.ip_address(host)
        return False
    except ValueError:
        pass
    return not any(host == s or host.endswith("." + s) for s in _SHORTENERS)


def _same_site(shown: str, real: str) -> bool:
    return shown == real or real.endswith("." + shown) or shown.endswith("." + real)


class _EmailScan(HTMLParser):
    def __init__(self):
        super().__init__()
        self.tags, self.urls, self.anchors = set(), [], []
        self._href, self._text = None, []

    def handle_starttag(self, tag, attrs):
        self.tags.add(tag.lower())
        self.urls += [v for k, v in attrs if k.lower() in ("href", "src") and v]
        if tag.lower() == "a":
            self._href = dict((k.lower(), v) for k, v in attrs).get("href")
            self._text = []

    def handle_data(self, data):
        if self._href is not None:
            self._text.append(data)

    def handle_endtag(self, tag):
        if tag.lower() == "a" and self._href is not None:
            self.anchors.append((self._href, "".join(self._text)))
            self._href, self._text = None, []


def _assert_safe_email(subject: str, html: str) -> None:
    scan = _EmailScan()
    scan.feed(html)
    if scan.tags & {"form", "input", "textarea", "select"}:
        raise ValueError("No forms or input fields in email (G2)")
    body = f"{subject}\n{html}".lower()
    for p in _CRED_ASK:
        if p in body:
            raise ValueError(f"Email asks the recipient for credentials: {p!r} (G2)")
    for url in scan.urls:
        low = url.strip().lower()
        if low.startswith(("mailto:", "tel:", "cid:", "#")):
            continue
        if not low.startswith("https://"):
            raise ValueError(f"Email links/assets must be absolute https: {url!r} (G3)")
        host = urlparse(low).hostname or ""
        if not _host_ok(host) or urlparse(low).username is not None:
            raise ValueError(f"Shortened, numeric-host or credential-bearing URL: {url!r} (G3)")
    for href, text in scan.anchors:
        real = urlparse(href.strip().lower()).hostname or ""
        if not real:
            continue
        for m in _HOSTISH.finditer(text):
            if not _same_site(m.group(1).lower(), real):
                raise ValueError(f"Anchor text {m.group(1)!r} != real link host {real!r} (G3)")


async def send_email(*, to: str, subject: str, html: str) -> str | None:
    _assert_safe_email(subject, html)
    payload = {"to": [to], "subject": subject, "html": html, "from_name": EMAIL_FROM_NAME}
    if EMAIL_REPLY_TO:
        payload["contact_email"] = EMAIL_REPLY_TO
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(f"{EMAIL_BASE_URL}/api/v1/email/send", headers={"X-Email-Key": EMAIL_KEY}, json=payload)
        resp.raise_for_status()
        return resp.json().get("id")
    except httpx.HTTPStatusError as e:
        try:
            code = e.response.json().get("code", "")
        except ValueError:
            code = ""
        if code in ("insufficient_credits", "integration_disabled", "daily_limit_reached"):
            logger.warning("Email paused: %s (%s)", code, e.response.status_code)
            raise HTTPException(503, "Email is temporarily unavailable")
        logger.error("Email send failed: %s", e.response.status_code)
        raise HTTPException(502, "Failed to send email")
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Email send error: %s", type(e).__name__)
        raise HTTPException(500, "Failed to send email")


PURPOSES = {
    "verify": ("Verify your FX CALL email", "Use this code to verify your email address and activate your FX CALL account."),
    "reset": ("Your FX CALL password reset code", "Use this code to reset your FX CALL password. If you did not request a reset, you can ignore this email."),
    "guest": ("Your FX CALL meeting verification code", "Use this code to confirm your email before requesting to join a private FX CALL meeting."),
}


async def send_code_email(to: str, purpose: str, code: str) -> None:
    subject, line = PURPOSES[purpose]
    if DEV_OUTBOX and to.lower().endswith(TEST_DOMAINS):
        await db.dev_outbox.insert_one({"id": new_id(), "to": to.lower(), "purpose": purpose, "code": code, "created_at": now()})
        return
    heading = {
        "verify": "ᴠᴇʀɪꜰʏ ʏᴏᴜʀ ᴇᴍᴀɪʟ",
        "reset": "ʀᴇꜱᴇᴛ ʏᴏᴜʀ ᴘᴀꜱꜱᴡᴏʀᴅ",
        "guest": "ᴘʀɪᴠᴀᴛᴇ ᴀᴄᴄᴇꜱꜱ",
    }[purpose]
    intro = {
        "verify": "You're almost in. Enter this code in FX CALL to verify your email.",
        "reset": "Need a fresh start? Enter this code in FX CALL to reset your password.",
        "guest": "One quick check. Enter this code in FX CALL to confirm your email.",
    }[purpose]
    html = (
        '<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width,initial-scale=1">'
        '<meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"></head>'
        '<body bgcolor="#080E14" style="margin:0;background-color:#080E14;color:#E7E6E0;">'
        '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#080E14" style="background-color:#080E14;"><tr>'
        '<td align="center" style="padding:24px 12px;">'
        '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#10222F" style="max-width:460px;background-color:#10222F;border:1px solid #426579;border-radius:6px;">'
        '<tr><td align="center" style="padding:26px 20px 18px;border-bottom:1px solid #365363;">'
        '<p style="margin:0 0 6px;color:#B6D0DF;font-size:30px;line-height:36px;font-family:Georgia,serif;">&#9813;</p>'
        '<p style="margin:0;color:#E7E6E0;font-family:Georgia,serif;font-size:26px;letter-spacing:5px;">FX CALL</p>'
        '<p style="margin:8px 0 0;color:#9DB5C1;font-family:Arial,sans-serif;font-size:10px;letter-spacing:2px;">ᴘʀɪᴠᴀᴄʏ ꜰɪʀꜱᴛ</p></td></tr>'
        '<tr><td style="padding:26px 24px 12px;font-family:Arial,sans-serif;">'
        f'<h1 style="margin:0 0 12px;font-size:21px;line-height:28px;color:#E7E6E0;font-family:Georgia,serif;font-weight:normal;">{escape(heading)}</h1>'
        f'<p style="margin:0 0 22px;font-size:15px;line-height:23px;color:#C0D0DA;">{escape(intro)}</p>'
        '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#081722" style="background-color:#081722;border:1px solid #527E95;border-radius:6px;">'
        '<tr><td align="center" style="padding:16px 8px 8px;color:#9DB5C1;font-size:10px;letter-spacing:2px;">ʏᴏᴜʀ ꜱᴇᴄᴜʀᴇ ᴄᴏᴅᴇ</td></tr>'
        f'<tr><td align="center" style="padding:0 8px 17px;color:#E7E6E0;font-family:Consolas,monospace;font-size:32px;line-height:44px;letter-spacing:6px;font-weight:bold;">{escape(code)}</td></tr></table>'
        '<p style="margin:16px 0 0;color:#B4C7D2;font-size:12px;line-height:19px;text-align:center;">Valid for 15 minutes. Keep it to yourself.</p>'
        '</td></tr><tr><td style="padding:16px 24px 24px;font-family:Arial,sans-serif;color:#9DB5C1;font-size:12px;line-height:19px;">'
        'If you didn’t request this, you can ignore this email. Never share your code or password.'
        '</td></tr><tr><td align="center" style="border-top:1px solid #365363;padding:16px;color:#91A7B5;font-family:Arial,sans-serif;font-size:10px;letter-spacing:1px;">'
        'FX CALL &nbsp; · &nbsp; ꜱᴛᴀʏ ᴘʀɪᴠᴀᴛᴇ</td></tr></table></td></tr></table></body></html>'
    )
    await send_email(to=to, subject=subject, html=html)
