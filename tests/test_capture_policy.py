"""Isolated policy contract tests. No database, credentials or LiveKit service needed.
Run: python -m unittest discover -s tests -p 'test_capture_policy.py'
"""
import ast
from pathlib import Path
from typing import Literal
import unittest

from pydantic import BaseModel, ValidationError

ROOT = Path(__file__).resolve().parents[1]


class CapturePolicyTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.source = (ROOT / "backend/room_routes.py").read_text()
        tree = ast.parse(cls.source)
        settings = next(n for n in tree.body if isinstance(n, ast.ClassDef) and n.name == "RoomSettings")
        namespace = {"BaseModel": BaseModel, "Literal": Literal}
        exec(compile(ast.Module(body=[settings], type_ignores=[]), "RoomSettings", "exec"), namespace)
        cls.Settings = namespace["RoomSettings"]
        allowed = next(n for n in tree.body if isinstance(n, ast.Assign) and any(isinstance(t, ast.Name) and t.id == "ALLOWED_SOURCES" for t in n.targets))
        cls.allowed = ast.literal_eval(allowed.value)

    def test_protection_required_by_default(self):
        self.assertIs(self.Settings().capture_protection, True)
        self.assertIs(self.Settings(capture_protection=True).capture_protection, True)

    def test_disable_protection_is_rejected(self):
        with self.assertRaises(ValidationError):
            self.Settings(capture_protection=False)

    def test_screen_share_not_granted(self):
        self.assertEqual(self.allowed, ["camera", "microphone"])
        self.assertIn("can_publish_sources=ALLOWED_SOURCES", self.source)

    def test_app_owns_protection_not_call_route(self):
        layout = (ROOT / "frontend/app/_layout.tsx").read_text()
        call = (ROOT / "frontend/app/call/[id].tsx").read_text()
        self.assertIn("setCaptureProtection(true)", layout)
        self.assertNotIn("setCaptureProtection(false)", call)
        self.assertNotIn("room.settings.capture_protection", call)


if __name__ == "__main__":
    unittest.main()
