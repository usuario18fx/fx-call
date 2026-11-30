"""The helper is read-only, uses no credentials and never prints HTML/secret fields."""
import contextlib
import importlib.util
import io
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('fxcall_diagnostic', ROOT / 'diagnosticar_fxcall.py')
diag = importlib.util.module_from_spec(spec)
spec.loader.exec_module(diag)


class DiagnosticTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        (self.root / 'frontend').mkdir()
        self.env = patch.dict(os.environ, {}, clear=True)
        self.env.start()
        self.addCleanup(self.env.stop)

    def write(self, name, text):
        file = self.root / 'frontend' / name
        file.write_text(text)
        return file

    def test_reads_only_backend_and_normalizes_trailing_api(self):
        self.write('.env', 'PRIVATE_KEY=never-print-this\nEXPO_PUBLIC_BACKEND_URL="https://backend.example.com/api/"\n')
        base, source = diag.configured_backend(self.root)
        self.assertEqual(base, 'https://backend.example.com/api')
        self.assertEqual(source, 'frontend/.env')

    def test_local_override_then_terminal_override(self):
        self.write('.env', 'EXPO_PUBLIC_BACKEND_URL=https://old.example.com\n')
        self.write('.env.local', 'EXPO_PUBLIC_BACKEND_URL=https://local.example.com # comment\n')
        self.assertEqual(diag.configured_backend(self.root)[0], 'https://local.example.com/api')
        os.environ['EXPO_PUBLIC_BACKEND_URL'] = 'https://terminal.example.com'
        self.assertEqual(diag.configured_backend(self.root)[0], 'https://terminal.example.com/api')

    def test_missing_config_or_credentials_are_not_used(self):
        with self.assertRaises(ValueError):
            diag.configured_backend(self.root)
        self.write('.env', 'EXPO_PUBLIC_BACKEND_URL=https://user:password@example.com\n')
        with self.assertRaises(ValueError) as ctx:
            diag.configured_backend(self.root)
        self.assertNotIn('password', str(ctx.exception))

    def test_html_response_explains_routing_without_printing_body_or_secret(self):
        file = self.write('.env', 'PRIVATE_KEY=never-print-this\nEXPO_PUBLIC_BACKEND_URL=https://frontend.example.com\n')
        before = file.read_bytes()
        calls = []
        def inspect(url):
            calls.append(url)
            return {'kind': 'html', 'status': 200}
        output = io.StringIO()
        with contextlib.redirect_stdout(output):
            self.assertFalse(diag.diagnose(self.root, inspect))
        self.assertEqual(len(calls), 2)
        self.assertIn('CONEXIÓN PENDIENTE', output.getvalue())
        self.assertNotIn('never-print-this', output.getvalue())
        self.assertEqual(file.read_bytes(), before)

    def test_old_backend_is_not_certified_as_updated(self):
        self.write('.env', 'EXPO_PUBLIC_BACKEND_URL=https://backend.example.com\n')
        def inspect(url):
            return {'kind': 'json', 'status': 401 if url.endswith('/auth/me') else 200, 'data': {'service': 'FX CALL'}}
        output = io.StringIO()
        with contextlib.redirect_stdout(output):
            self.assertFalse(diag.diagnose(self.root, inspect))
        self.assertIn('BACKEND ANTERIOR', output.getvalue())

    def test_updated_api_does_not_claim_browser_cors_certification(self):
        self.write('.env', 'EXPO_PUBLIC_BACKEND_URL=https://backend.example.com\n')
        def inspect(url):
            return {'kind': 'json', 'status': 401 if url.endswith('/auth/me') else 200, 'data': {'service': 'FX CALL', 'account_contract': 2}}
        output = io.StringIO()
        with contextlib.redirect_stdout(output):
            self.assertTrue(diag.diagnose(self.root, inspect))
        self.assertIn('no comprueba aún CORS', output.getvalue())


if __name__ == '__main__':
    unittest.main()
