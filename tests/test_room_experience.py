"""Room experience API contracts without importing the service or database."""
import ast
from datetime import datetime, timedelta
from pathlib import Path
from typing import Literal, Optional
import unittest

from pydantic import BaseModel, Field, ValidationError

ROOT = Path(__file__).resolve().parents[1]


class RoomExperienceContractTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.source = (ROOT / "backend/room_routes.py").read_text()
        tree = ast.parse(cls.source)
        names = {"RoomSettings", "InviteDefaults", "RoomIn", "InviteIn"}
        models = [node for node in tree.body if isinstance(node, ast.ClassDef) and node.name in names]
        namespace = {"BaseModel": BaseModel, "Field": Field, "Literal": Literal, "Optional": Optional, "datetime": datetime}
        exec(compile(ast.Module(body=models, type_ignores=[]), "experience_models", "exec"), namespace)
        cls.Room = namespace["RoomIn"]
        cls.Invite = namespace["InviteIn"]

    def test_legacy_rooms_default_to_private(self):
        room = self.Room(title="Legacy")
        self.assertEqual(room.kind, "private")
        self.assertTrue(room.settings.capture_protection)

    def test_public_kind_and_real_invitation_defaults(self):
        room = self.Room(title="Public", kind="public", invite_defaults={"expires": "15m", "require_approval": False})
        self.assertEqual(room.kind, "public")
        self.assertEqual(room.invite_defaults.expires, "15m")
        self.assertFalse(room.invite_defaults.require_approval)
        self.assertIn('"invite_defaults": body.invite_defaults.model_dump()', self.source)

    def test_creation_presets_are_all_accepted_by_invitation_api(self):
        for expires in ("15m", "1h", "1d", "1w"):
            invite = self.Invite(name="Test", expires=expires)
            self.assertEqual(invite.expires, expires)
        self.assertIn('"15m": timedelta(minutes=15)', self.source)

    def test_direct_capacity_is_explicit_and_persisted(self):
        self.assertEqual(self.Room(title="Group").capacity, 25)
        self.assertEqual(self.Room(title="Direct", capacity=2).capacity, 2)
        with self.assertRaises(ValidationError):
            self.Room(title="Invalid", capacity=999)
        self.assertIn('"max_participants": body.capacity', self.source)
        self.assertIn("max_participants=room_capacity(room)", self.source)

    def test_invalid_expiry_and_kind_are_rejected(self):
        with self.assertRaises(ValidationError):
            self.Room(title="Test", kind="broadcast")
        with self.assertRaises(ValidationError):
            self.Room(title="Test", invite_defaults={"expires": "100years"})

    def test_guest_page_receives_real_room_kind(self):
        self.assertIn('"room_kind": room.get("kind", "private")', self.source)


if __name__ == "__main__":
    unittest.main()
