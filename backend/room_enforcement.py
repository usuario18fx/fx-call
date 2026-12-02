"""Server-side media/room enforcement; independent of browser timers and presence events."""
import asyncio
import logging
import os
from datetime import timedelta

from fastapi import HTTPException
from livekit import api as lk

from core import aware, db, hub, now
from room_policy import MAX_PARTICIPANTS, CAMERA_JOIN_SECONDS, camera_action, camera_required, pause_deadline

log = logging.getLogger("fxcall.policy")


def configured():
    return all(os.environ.get(key) for key in ("LIVEKIT_URL", "LIVEKIT_API_KEY", "LIVEKIT_API_SECRET"))


async def media_call(operation):
    if not configured():
        raise HTTPException(503, "Video service is not configured")
    url = os.environ["LIVEKIT_URL"].replace("wss://", "https://").replace("ws://", "http://")
    client = lk.LiveKitAPI(url=url, api_key=os.environ["LIVEKIT_API_KEY"], api_secret=os.environ["LIVEKIT_API_SECRET"])
    try:
        return await operation(client)
    finally:
        await client.aclose()


async def release_seat(room_id, pid):
    await db.rooms.update_one({"id": room_id}, {"$pull": {"active_seats": pid}})


async def reserve_seat(room_id, pid):
    # One atomic document operation enforces 2 seats for direct calls, 25 otherwise.
    result = await db.rooms.update_one(
        {"id": room_id, "status": "active", "$or": [
            {"active_seats": pid},
            {"$expr": {"$lt": [{"$size": {"$ifNull": ["$active_seats", []]}}, {"$cond": [{"$eq": ["$max_participants", 2]}, 2, MAX_PARTICIPANTS]}]}},
        ]}, {"$addToSet": {"active_seats": pid}})
    if not result.matched_count:
        raise HTTPException(409, "La sala alcanzó su límite de participantes, incluido el anfitrión. Intenta de nuevo cuando haya espacio.")


async def quarantine(room_id, pid):
    # Deny both publishing and subscribing, then terminate the connection.
    try:
        await media_call(lambda c: c.room.update_participant(lk.UpdateParticipantRequest(
            room=room_id, identity=pid,
            permission=lk.ParticipantPermission(can_subscribe=False, can_publish=False, can_publish_data=False))))
    except Exception:
        log.warning("Could not revoke media permissions for a waiting participant")
    try:
        await media_call(lambda c: c.room.remove_participant(lk.RoomParticipantIdentity(room=room_id, identity=pid)))
    except Exception:
        log.warning("Could not remove media participant; the policy sweep will retry")


async def send_to_waiting(room_id, p, reason):
    result = await db.participants.update_one({"id": p["id"], "status": "approved"}, {"$set": {
        "status": "pending", "in_call": False, "waiting_reason": reason, "awaiting_camera": False,
        "camera_on": False, "camera_pause_deadline": None,
    }})
    if result.modified_count:
        await release_seat(room_id, p["id"])
        await hub.send(room_id, {"type": "participant_update"})
        await hub.send(room_id, {"type": "you_update", "actions": ["camera_waiting"]}, to_pid=p["id"])
    await quarantine(room_id, p["id"])


def has_camera(info):
    return any(track.source == lk.TrackSource.CAMERA and not track.muted for track in info.tracks)


def normalized(p):
    return {**p, **{key: aware(p[key]) for key in ("camera_pause_deadline", "camera_join_deadline") if p.get(key)}}


async def confirm_camera(room, p):
    p = normalized(p)
    if p.get("camera_pause_deadline") and now() >= p["camera_pause_deadline"]:
        await send_to_waiting(room["id"], p, "camera_pause_expired")
        raise HTTPException(409, "La pausa terminó. Debes volver a la sala de espera.")
    try:
        info = await media_call(lambda c: c.room.get_participant(lk.RoomParticipantIdentity(room=room["id"], identity=p["id"])))
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(503, "No se pudo verificar la cámara. Intenta de nuevo.")
    if not has_camera(info):
        raise HTTPException(409, "Activa y publica tu cámara antes de entrar.")
    # A stale request must not re-admit someone whom a host removed while we checked LiveKit.
    latest = await db.participants.find_one({"id": p["id"], "status": "approved"}, {"_id": 0})
    if not latest:
        raise HTTPException(403, "Not admitted")
    latest = normalized(latest)
    if latest.get("camera_pause_deadline") and now() >= latest["camera_pause_deadline"]:
        await send_to_waiting(room["id"], latest, "camera_pause_expired")
        raise HTTPException(409, "La pausa terminó. Debes volver a la sala de espera.")
    await media_call(lambda c: c.room.update_participant(lk.UpdateParticipantRequest(
        room=room["id"], identity=p["id"], permission=lk.ParticipantPermission(
            can_subscribe=not latest.get("video_restricted", False), can_publish=True,
            can_publish_data=False, can_publish_sources=[lk.TrackSource.CAMERA, lk.TrackSource.MICROPHONE]))))
    await db.participants.update_one({"id": p["id"], "status": "approved"}, {"$set": {
        "camera_on": True, "awaiting_camera": False, "camera_pause_deadline": None,
    }})
    await hub.send(room["id"], {"type": "participant_update"})
    return {"camera_pause_deadline": None, "camera_on": True}


async def begin_pause(room, p):
    if not camera_required(room, p):
        raise HTTPException(422, "Esta sala no exige pausa de cámara")
    p = normalized(p)
    deadline = pause_deadline(p, now())
    if now() >= deadline:
        await send_to_waiting(room["id"], p, "camera_pause_expired")
        raise HTTPException(409, "La pausa terminó. Vuelve a la sala de espera.")
    # An absent deadline may only be initialized once across simultaneous requests.
    await db.participants.update_one({"id": p["id"], "status": "approved", "camera_pause_deadline": None},
                                     {"$set": {"camera_pause_deadline": deadline}})
    latest = await db.participants.find_one({"id": p["id"]}, {"_id": 0})
    return {"camera_pause_deadline": latest.get("camera_pause_deadline"), "camera_on": False}


async def sweep_room(room):
    try:
        response = await media_call(lambda c: c.room.list_participants(lk.ListParticipantsRequest(room=room["id"])))
        actual = {p.identity: p for p in response.participants}
    except Exception as exc:
        # LiveKit creates media rooms on demand. An absent media room is empty,
        # not an ended application room. Keep invitations and policy intact.
        if getattr(exc, "status", None) != 404 or str(getattr(exc, "code", "")) != "not_found":
            raise
        actual = {}
    participants = await db.participants.find({"room_id": room["id"]}, {"_id": 0}).to_list(1000)
    records = {p["id"]: normalized(p) for p in participants}
    at = now()
    for pid in actual:
        p = records.get(pid)
        if not p or p["status"] != "approved" or not p.get("in_call"):
            await quarantine(room["id"], pid)
            continue
        try:
            await reserve_seat(room["id"], pid)
        except HTTPException as exc:
            if exc.status_code != 409:
                raise
            await send_to_waiting(room["id"], p, "room_full")
            continue
        action = camera_action(room, p, has_camera(actual[pid]), at)
        if action == "waiting":
            await send_to_waiting(room["id"], p, "camera_pause_expired" if p.get("camera_pause_deadline") else "camera_required")
        elif action == "start_pause":
            await begin_pause(room, p)
            await hub.send(room["id"], {"type": "participant_update"})
        elif action in ("ready", "resume") and (p.get("awaiting_camera") or p.get("camera_pause_deadline")):
            # Give the explicit pause request time to mute the camera before cancelling it.
            deadline = p.get("camera_pause_deadline")
            if deadline and (deadline - at).total_seconds() > 175:
                continue
            try:
                await confirm_camera(room, p)
            except HTTPException:
                log.warning("Camera confirmation raced with removal or media interruption; will recheck")
    for pid in room.get("active_seats", []):
        p = records.get(pid)
        issued = p and p.get("media_issued_at")
        if pid not in actual and (not issued or (at - aware(issued)).total_seconds() > 35):
            await release_seat(room["id"], pid)
            if p:
                await db.participants.update_one({"id": pid}, {"$set": {"in_call": False}})


async def room_policy_loop():
    while True:
        try:
            if configured():
                async for room in db.rooms.find({"status": "active"}, {"_id": 0}):
                    try:
                        await sweep_room(room)
                    except asyncio.CancelledError:
                        raise
                    except Exception:
                        log.exception("Room policy sweep failed; will retry")
        except asyncio.CancelledError:
            raise
        except Exception:
            log.exception("Room policy worker failed; will retry")
        await asyncio.sleep(2)
