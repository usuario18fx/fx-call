"""Isolated attention-policy tests; no MongoDB or LiveKit required."""
import ast
import asyncio
import importlib.util
from pathlib import Path
from types import SimpleNamespace
from typing import Literal
import unittest

from pydantic import BaseModel, Field

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("attention_policy", ROOT / "backend/attention_policy.py")
policy = importlib.util.module_from_spec(spec)
spec.loader.exec_module(policy)


class AttentionPolicyTest(unittest.TestCase):
    def setUp(self):
        self.state = policy.attention_snapshot({})

    def step(self, action):
        self.state = policy.transition_attention(self.state, action)
        return self.state

    def test_introduction_is_not_first_strike(self):
        self.step("exit")
        self.assertTrue(self.state["introduced"])
        self.assertEqual(self.state["strikes"], 0)
        self.assertIsNone(self.state["choice"])

    def test_no_automatic_consent_or_punishment_before_choice(self):
        for _ in range(8):
            self.step("exit")
            self.step("return")
        self.assertFalse(self.state["waiting"])
        self.assertEqual(self.state["strikes"], 0)

    def test_three_additional_excursions_go_to_waiting(self):
        self.step("exit")
        self.step("lock")
        for count in range(1, 4):
            self.step("return")
            self.step("exit")
            self.assertEqual(self.state["strikes"], count)
            self.assertEqual(self.state["waiting"], count == 3)

    def test_duplicate_exit_signals_are_one_strike(self):
        self.step("lock")
        self.step("exit")
        revision = self.state["revision"]
        for _ in range(20):
            self.step("exit")
        self.assertEqual(self.state["strikes"], 1)
        self.assertEqual(self.state["revision"], revision)

    def test_unlock_disables_notices_and_strikes_without_affecting_others(self):
        other = policy.attention_snapshot({})
        self.step("lock")
        self.step("exit")
        self.step("unlock")
        for _ in range(5):
            self.step("return")
            self.step("exit")
        self.assertFalse(self.state["outside"])
        self.assertFalse(self.state["waiting"])
        self.assertEqual(self.state["strikes"], 1)
        self.assertIsNone(other["choice"])
        self.step("lock")
        self.step("exit")
        self.assertEqual(self.state["strikes"], 2, "Relocking does not erase earlier warnings")

    def test_no_more_than_three_strikes(self):
        self.step("lock")
        for _ in range(10):
            self.step("return")
            self.step("exit")
        self.assertEqual(self.state["strikes"], 3)
        self.assertTrue(self.state["waiting"])


class AttentionEndpointTest(unittest.IsolatedAsyncioTestCase):
    """Execute the real route function against a fake atomic participant store."""
    async def asyncSetUp(self):
        tree = ast.parse((ROOT / "backend/room_routes.py").read_text())
        model = next(n for n in tree.body if isinstance(n, ast.ClassDef) and n.name == "AttentionIn")
        route = next(n for n in tree.body if isinstance(n, ast.AsyncFunctionDef) and n.name == "update_attention")
        route.decorator_list = []
        self.participant = {"id": "test-participant", "status": "approved", "platform": "web"}
        self.calls = []

        class HTTPError(Exception):
            def __init__(self, status, message):
                self.status_code = status
                super().__init__(message)
        self.HTTPError = HTTPError
        async def find_room(*_):
            return {"status": "active"}
        async def update_one(query, update):
            current = policy.attention_snapshot(self.participant)
            matches = self.participant["status"] == query["status"]
            if "attention.revision" in query:
                matches = matches and current["revision"] == query["attention.revision"]
            if "attention" in query:
                matches = matches and "attention" not in self.participant
            if matches:
                self.participant.update(update["$set"])
            return SimpleNamespace(modified_count=int(matches))
        async def notify(*args, **kwargs):
            self.calls.append(("notify", args, kwargs))
        async def revoke(*args):
            self.calls.append(("revoke", args))
        async def remove(*args):
            self.calls.append(("remove", args))
        async def release(*args):
            self.calls.append(("release", args))
        async def quarantine(*args):
            await revoke(*args)
            await remove(*args)
        namespace = {
            "BaseModel": BaseModel, "Literal": Literal, "Field": Field,
            "Depends": lambda dependency: None, "participant_auth": None,
            "HTTPException": HTTPError,
            "attention_snapshot": policy.attention_snapshot,
            "transition_attention": policy.transition_attention,
            "db": SimpleNamespace(rooms=SimpleNamespace(find_one=find_room), participants=SimpleNamespace(update_one=update_one)),
            "notify": notify, "lk_set_subscribe": revoke, "lk_remove": remove, "release_seat": release, "quarantine": quarantine,
            "hub": SimpleNamespace(send=notify),
        }
        exec(compile(ast.Module(body=[model, route], type_ignores=[]), "attention_route", "exec"), namespace)
        self.route = namespace["update_attention"]
        self.Model = namespace["AttentionIn"]

    async def send(self, action, revision=None):
        snapshot = dict(self.participant)
        state = policy.attention_snapshot(snapshot)
        return await self.route("test-room", self.Model(action=action, revision=state["revision"] if revision is None else revision), snapshot)

    async def test_real_route_moves_pending_and_revokes_media(self):
        await self.send("exit")
        await self.send("lock")
        for _ in range(3):
            await self.send("return")
            await self.send("exit")
        self.assertEqual(self.participant["status"], "pending")
        self.assertFalse(self.participant["in_call"])
        self.assertTrue(any(call[0] == "revoke" for call in self.calls))
        self.assertTrue(any(call[0] == "remove" for call in self.calls))
        with self.assertRaises(self.HTTPError) as caught:
            await self.send("unlock")
        self.assertEqual(caught.exception.status_code, 403)

    async def test_stale_revision_is_rejected(self):
        await self.send("lock")
        with self.assertRaises(self.HTTPError) as caught:
            await self.send("exit", revision=0)
        self.assertEqual(caught.exception.status_code, 409)
        self.assertEqual(policy.attention_snapshot(self.participant)["strikes"], 0)

    async def test_native_cannot_report_cursor_exits(self):
        self.participant["platform"] = "ios"
        with self.assertRaises(self.HTTPError) as caught:
            await self.send("exit")
        self.assertEqual(caught.exception.status_code, 422)


if __name__ == "__main__":
    unittest.main()
