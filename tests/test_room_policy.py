"""Pure policy + real enforcement functions with fake Mongo/LiveKit, no live services.
Run: python -m unittest discover -s tests -p 'test_*policy.py'
"""
import ast
import asyncio
import copy
import importlib.util
import logging
import os
from pathlib import Path
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace as NS
import unittest

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("room_policy", ROOT / "backend/room_policy.py")
policy = importlib.util.module_from_spec(spec)
spec.loader.exec_module(policy)
AT = datetime(2026, 11, 27, tzinfo=timezone.utc)


class PolicyTest(unittest.TestCase):
    def test_host_exempt_private_guest_required_public_guest_exempt(self):
        self.assertFalse(policy.camera_required({"kind": "private"}, {"role": "host"}))
        self.assertTrue(policy.camera_required({"kind": "private"}, {"role": "participant"}))
        self.assertFalse(policy.camera_required({"kind": "public"}, {"role": "participant"}))
        self.assertTrue(policy.camera_required({}, {"role": "participant"}))

    def test_capacity_defaults_and_direct_limit(self):
        self.assertEqual(policy.room_capacity({}), 25)
        self.assertEqual(policy.room_capacity({"max_participants": 25}), 25)
        self.assertEqual(policy.room_capacity({"max_participants": 2}), 2)
        self.assertEqual(policy.room_capacity({"max_participants": 999}), 25)

    def test_pause_is_exactly_180_seconds_and_idempotent(self):
        end = policy.pause_deadline({}, AT)
        self.assertEqual((end - AT).total_seconds(), 180)
        self.assertEqual(policy.pause_deadline({"camera_pause_deadline": end}, AT + timedelta(seconds=50)), end)

    def test_pause_expiration_cannot_be_cancelled_by_late_camera(self):
        p = {"role": "participant", "camera_pause_deadline": AT + timedelta(seconds=180)}
        self.assertEqual(policy.camera_action({}, p, True, AT + timedelta(seconds=179)), "resume")
        self.assertEqual(policy.camera_action({}, p, True, AT + timedelta(seconds=180)), "waiting")

    def test_next_pause_gets_new_budget_after_verified_resume(self):
        later = AT + timedelta(minutes=10)
        self.assertEqual(policy.pause_deadline({"camera_pause_deadline": None}, later), later + timedelta(seconds=180))

    def test_initial_camera_is_required_not_a_free_three_minute_pause(self):
        p = {"role": "participant", "awaiting_camera": True, "camera_join_deadline": AT + timedelta(seconds=20)}
        self.assertEqual(policy.camera_action({}, p, False, AT), "joining")
        self.assertEqual(policy.camera_action({}, p, True, AT), "ready")
        self.assertEqual(policy.camera_action({}, p, False, AT + timedelta(seconds=20)), "waiting")


class HTTPError(Exception):
    def __init__(self, status_code, detail):
        self.status_code = status_code
        super().__init__(detail)


class Records:
    def __init__(self, docs, rooms=False):
        self.docs = docs
        self.rooms = rooms

    def matches(self, doc, query):
        if doc.get("id") != query.get("id", doc.get("id")):
            return False
        if "status" in query and doc.get("status") != query["status"]:
            return False
        if "camera_pause_deadline" in query and doc.get("camera_pause_deadline") != query["camera_pause_deadline"]:
            return False
        if "$or" in query:
            seats = doc.get("active_seats", [])
            pid = query["$or"][0]["active_seats"]
            limit_expression = query["$or"][1]["$expr"]["$lt"][1]
            # Evaluate the actual capacity expression used by reserve_seat.
            if isinstance(limit_expression, dict):
                condition, direct_limit, group_limit = limit_expression["$cond"]
                field, expected = condition["$eq"]
                limit = direct_limit if doc.get(field.lstrip("$")) == expected else group_limit
            else:
                limit = limit_expression
            if pid not in seats and len(seats) >= limit:
                return False
        return True

    async def update_one(self, query, update):
        for doc in self.docs:
            if self.matches(doc, query):
                old = copy.deepcopy(doc)
                doc.update(update.get("$set", {}))
                for key, value in update.get("$addToSet", {}).items():
                    if value not in doc.setdefault(key, []):
                        doc[key].append(value)
                for key, value in update.get("$pull", {}).items():
                    doc[key] = [item for item in doc.get(key, []) if item != value]
                return NS(matched_count=1, modified_count=int(doc != old))
        return NS(matched_count=0, modified_count=0)

    async def find_one(self, query, *_):
        return next((copy.deepcopy(doc) for doc in self.docs if self.matches(doc, query)), None)

    def find(self, *_):
        docs = self.docs
        class Cursor:
            async def to_list(self, _):
                return copy.deepcopy(docs)
        return Cursor()


class EnforcementTest(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.room = {"id": "room", "kind": "private", "status": "active", "active_seats": ["host", "guest"]}
        self.host = {"id": "host", "room_id": "room", "role": "host", "status": "approved", "in_call": True, "media_issued_at": AT}
        self.guest = {"id": "guest", "room_id": "room", "role": "participant", "status": "approved", "in_call": True, "media_issued_at": AT}
        self.documents = [self.host, self.guest]
        self.media = {"host": NS(identity="host", tracks=[]), "guest": NS(identity="guest", tracks=[NS(source=1, muted=True)])}
        self.permissions = []
        self.signals = []
        async def get_participant(request):
            return self.media[request.identity]
        async def list_participants(_):
            return NS(participants=list(self.media.values()))
        async def update_participant(request):
            self.permissions.append(request)
        async def remove_participant(request):
            self.media.pop(request.identity, None)
        async def send(*args, **kwargs):
            self.signals.append((args, kwargs))
        service = NS(room=NS(get_participant=get_participant, list_participants=list_participants,
                             update_participant=update_participant, remove_participant=remove_participant))
        async def media_call(operation):
            return await operation(service)
        lk = NS(TrackSource=NS(CAMERA=1, MICROPHONE=2), UpdateParticipantRequest=NS,
                RoomParticipantIdentity=NS, ParticipantPermission=NS, ListParticipantsRequest=NS)
        self.namespace = {
            "asyncio": asyncio, "logging": logging, "os": os, "timedelta": timedelta,
            "HTTPException": HTTPError, "lk": lk,
            "aware": lambda date: date, "now": lambda: AT,
            "db": NS(rooms=Records([self.room], rooms=True), participants=Records(self.documents)),
            "hub": NS(send=send), "MAX_PARTICIPANTS": 25, "CAMERA_JOIN_SECONDS": 20,
            "camera_action": policy.camera_action, "camera_required": policy.camera_required,
            "pause_deadline": policy.pause_deadline,
        }
        tree = ast.parse((ROOT / "backend/room_enforcement.py").read_text())
        tree.body = [node for node in tree.body if not isinstance(node, (ast.Import, ast.ImportFrom))]
        exec(compile(tree, "room_enforcement", "exec"), self.namespace)
        self.namespace["media_call"] = media_call

    async def call(self, name, *args):
        return await self.namespace[name](*args)

    async def test_atomic_capacity_25_including_host_and_repeat_reservation(self):
        self.room["active_seats"] = []
        results = await asyncio.gather(*(self.call("reserve_seat", "room", str(i)) for i in range(30)), return_exceptions=True)
        self.assertEqual(len(self.room["active_seats"]), 25)
        self.assertEqual(sum(isinstance(result, HTTPError) for result in results), 5)
        await self.call("reserve_seat", "room", "0")
        await self.call("release_seat", "room", "0")
        await self.call("reserve_seat", "room", "new")
        self.assertEqual(len(self.room["active_seats"]), 25)

    async def test_direct_capacity_two_including_host_and_repeat_reservation(self):
        self.room["max_participants"] = 2
        self.room["active_seats"] = []
        results = await asyncio.gather(*(self.call("reserve_seat", "room", str(i)) for i in range(5)), return_exceptions=True)
        self.assertEqual(len(self.room["active_seats"]), 2)
        self.assertEqual(sum(isinstance(result, HTTPError) for result in results), 3)
        await self.call("reserve_seat", "room", "0")
        await self.call("release_seat", "room", "0")
        await self.call("reserve_seat", "room", "replacement")
        self.assertEqual(len(self.room["active_seats"]), 2)

    async def test_duplicate_pause_requests_do_not_extend_deadline(self):
        first = await self.call("begin_pause", self.room, copy.deepcopy(self.guest))
        self.namespace["now"] = lambda: AT + timedelta(seconds=60)
        second = await self.call("begin_pause", self.room, copy.deepcopy(self.guest))
        self.assertEqual(first["camera_pause_deadline"], second["camera_pause_deadline"])

    async def test_expired_guest_is_pending_and_disconnected_without_client_timer(self):
        self.guest["camera_pause_deadline"] = AT
        await self.call("sweep_room", self.room)
        self.assertEqual(self.guest["status"], "pending")
        self.assertNotIn("guest", self.room["active_seats"])
        self.assertNotIn("guest", self.media)
        self.assertFalse(self.permissions[-1].permission.can_subscribe)
        self.assertFalse(self.permissions[-1].permission.can_publish)
        self.assertEqual(self.host["status"], "approved")

    async def test_unexpected_camera_loss_starts_server_timer(self):
        await self.call("sweep_room", self.room)
        self.assertEqual(self.guest["camera_pause_deadline"], AT + timedelta(seconds=180))
        self.assertNotIn("camera_pause_deadline", self.host)

    async def test_public_guest_can_keep_camera_off(self):
        self.room["kind"] = "public"
        await self.call("sweep_room", self.room)
        self.assertNotIn("camera_pause_deadline", self.guest)

    async def test_no_camera_at_join_goes_back_to_waiting(self):
        self.guest.update(awaiting_camera=True, camera_join_deadline=AT)
        await self.call("sweep_room", self.room)
        self.assertEqual(self.guest["status"], "pending")
        self.assertEqual(self.guest["waiting_reason"], "camera_required")

    async def test_resume_requires_real_unmuted_camera_and_preserves_moderation(self):
        self.guest.update(camera_pause_deadline=AT + timedelta(seconds=60), video_restricted=True)
        with self.assertRaises(HTTPError):
            await self.call("confirm_camera", self.room, copy.deepcopy(self.guest))
        self.media["guest"].tracks[0].muted = False
        await self.call("confirm_camera", self.room, copy.deepcopy(self.guest))
        self.assertIsNone(self.guest["camera_pause_deadline"])
        self.assertFalse(self.permissions[-1].permission.can_subscribe)

    async def test_expired_pause_cannot_resume_even_if_camera_is_back_on(self):
        self.guest["camera_pause_deadline"] = AT
        self.media["guest"].tracks[0].muted = False
        with self.assertRaises(HTTPError):
            await self.call("confirm_camera", self.room, copy.deepcopy(self.guest))
        self.assertEqual(self.guest["status"], "pending")

    async def test_disconnect_releases_seat_after_connection_grace(self):
        self.media.pop("guest")
        self.namespace["now"] = lambda: AT + timedelta(seconds=36)
        await self.call("sweep_room", self.room)
        self.assertNotIn("guest", self.room["active_seats"])
        self.assertFalse(self.guest["in_call"])


if __name__ == "__main__":
    unittest.main()
