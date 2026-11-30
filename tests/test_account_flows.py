"""Isolated actual account route functions with fake DB/mail/hash, no live services.
Pydantic model shapes are exercised; EmailStr uses str here (production retains
Pydantic EmailStr + email-validator from the existing backend requirements).
"""
import ast
import copy
import hashlib
import importlib.util
from pathlib import Path
import secrets
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace as NS
from typing import Literal, Optional
import unittest

from pydantic import BaseModel, Field, ValidationError, field_validator, model_validator

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('account_identity', ROOT / 'backend/account_identity.py')
identity = importlib.util.module_from_spec(spec)
spec.loader.exec_module(identity)
AT = datetime(2026, 11, 27, tzinfo=timezone.utc)


class HTTPError(Exception):
    def __init__(self, status_code, detail):
        self.status_code = status_code
        super().__init__(detail)


class Duplicate(Exception):
    pass


class Records:
    def __init__(self, docs=()):
        self.docs = copy.deepcopy(list(docs))

    @staticmethod
    def matches(doc, query):
        for key, value in query.items():
            actual = doc.get(key)
            if isinstance(value, dict):
                if '$gt' in value and not (actual is not None and actual > value['$gt']):
                    return False
                if '$ne' in value and actual == value['$ne']:
                    return False
            elif actual != value:
                return False
        return True

    async def find_one(self, query):
        return next((copy.deepcopy(doc) for doc in self.docs if self.matches(doc, query)), None)

    async def insert_one(self, doc):
        if 'username' in doc and any(d.get('username') == doc['username'] for d in self.docs):
            raise Duplicate()
        self.docs.append(copy.deepcopy(doc))

    async def update_one(self, query, update):
        for doc in self.docs:
            if self.matches(doc, query):
                for k, v in update.get('$set', {}).items():
                    if k == 'username' and any(d is not doc and d.get(k) == v for d in self.docs):
                        raise Duplicate()
                doc.update(update.get('$set', {}))
                for k in update.get('$unset', {}):
                    doc.pop(k, None)
                for k, v in update.get('$inc', {}).items():
                    doc[k] = doc.get(k, 0) + v
                return NS(matched_count=1)
        return NS(matched_count=0)

    async def delete_one(self, query):
        for i, doc in enumerate(self.docs):
            if self.matches(doc, query):
                self.docs.pop(i)
                return

    async def delete_many(self, query):
        self.docs[:] = [doc for doc in self.docs if not self.matches(doc, query)]

    async def find_one_and_delete(self, query):
        doc = await self.find_one(query)
        if doc:
            await self.delete_one(query)
        return doc

    async def find_one_and_update(self, query, update, **_):
        doc = await self.find_one(query)
        if not doc:
            return None
        await self.update_one(query, update)
        return await self.find_one(query)

    async def update_many(self, query, update):
        for doc in self.docs:
            if self.matches(doc, query):
                doc.update(update.get('$set', {}))


class AccountFlowTest(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.user = {'id': 'user', 'email': 'user123@hotmail.com', 'username': 'my_user', 'display_name': 'User',
                     'password_hash': 'hash:test-password', 'verified': True, 'profile_completed': False, 'created_at': AT}
        self.db = NS(users=Records([self.user]), challenges=Records(), sessions=Records([{'id': 'session', 'user_id': 'user', 'revoked_at': None}]))
        self.mail, self.rates = [], []
        async def send(email, kind, code):
            self.mail.append((email, kind, code))
        async def rate(*args):
            self.rates.append(args)
        async def session(user, *_):
            return {'user': user['id'], 'email': user['email']}
        self.ns = {
            '__name__': 'account_test', 'BaseModel': BaseModel, 'EmailStr': str, 'Field': Field,
            'field_validator': field_validator, 'model_validator': model_validator,
            'Literal': Literal, 'Optional': Optional, 'Request': object, 'Depends': lambda x: None,
            'current_user': lambda: None, 'HTTPException': HTTPError, 'DuplicateKeyError': Duplicate,
            'timedelta': timedelta, 'secrets': secrets, 'db': self.db, 'now': lambda: AT,
            'aware': lambda x: x, 'client_ip': lambda r: 'test-ip', 'rate_limit': rate,
            'normalize_identifier': identity.normalize_identifier, 'normalize_username': identity.normalize_username,
            'identity_query': identity.identity_query, 'mask_email': identity.mask_email,
            'sha256': lambda x: hashlib.sha256(x.encode()).hexdigest(),
            'code_hash': lambda code, salt: hashlib.sha256(f'{code}:{salt}'.encode()).hexdigest(),
            'new_id': lambda: secrets.token_hex(8), 'gen_code': lambda: '123456', 'send_code_email': send,
            'passwords': NS(hash=lambda x: 'hash:' + x, verify=lambda raw, hashed: hashed == 'hash:' + raw),
            'DUMMY_HASH': 'hash:dummy', 'MAX_FAILED': 5, 'LOCK_MINUTES': 15, 'CODE_MINUTES': 15,
            'public_user': lambda u: {k: v for k, v in u.items() if not k.endswith('password') and not k.endswith('_hash')},
            'ok': lambda **kw: {'ok': True, **kw},
        }
        tree = ast.parse((ROOT / 'backend/auth_routes.py').read_text())
        body = []
        for node in tree.body:
            if isinstance(node, (ast.ClassDef, ast.FunctionDef, ast.AsyncFunctionDef)):
                node.decorator_list = []
                body.append(node)
        exec(compile(ast.Module(body=body, type_ignores=[]), 'account_routes', 'exec'), self.ns)
        self.ns['issue_session'] = session

    def model(self, name, **fields):
        return self.ns[name](**fields)

    async def test_username_and_email_login_are_equivalent(self):
        for value in ('my_user', ' MY_USER ', 'USER123@hotmail.com'):
            result = await self.ns['login'](self.model('LoginIn', email=value, password='test-password'), object())
            self.assertEqual(result['user'], 'user')
        self.assertTrue(any(rate[0] == 'login-account:user' for rate in self.rates))

    async def test_bad_password_and_unknown_identifier_have_same_error(self):
        errors = []
        for value in ('my_user', 'missing_user'):
            with self.assertRaises(HTTPError) as ctx:
                await self.ns['login'](self.model('LoginIn', email=value, password='wrong'), object())
            errors.append((ctx.exception.status_code, str(ctx.exception)))
        self.assertEqual(errors[0], errors[1])

    async def test_register_username_optional_and_email_password_required(self):
        body = self.model('RegisterIn', email='new@example.com', password='long-password')
        await self.ns['register'](body, object())
        user = await self.db.users.find_one({'email': 'new@example.com'})
        self.assertNotIn('username', user)
        self.assertFalse(user['profile_completed'])
        self.assertNotIn('password', user)
        self.assertEqual(self.mail[-1][0], 'new@example.com')
        for data in ({'password': 'long-password'}, {'email': 'x@example.com'}):
            with self.assertRaises(ValidationError):
                self.model('RegisterIn', **data)

    async def test_register_normalizes_and_rejects_duplicate_username(self):
        body = self.model('RegisterIn', email='new@example.com', password='long-password', username=' MY_USER ')
        self.assertEqual(body.username, 'my_user')
        with self.assertRaises(HTTPError) as ctx:
            await self.ns['register'](body, object())
        self.assertEqual(ctx.exception.status_code, 409)
        with self.assertRaises(ValidationError):
            self.model('RegisterIn', email='new@example.com', password='long-password', username='bad name')

    async def test_non_text_username_is_a_validation_error(self):
        for value in ({"$ne": None}, ["username"], 123, False):
            with self.assertRaises(ValidationError):
                self.model("RegisterIn", email="new@example.com", password="long-password", username=value)

    async def test_forgot_username_sends_to_real_email_but_response_is_generic(self):
        found = await self.ns['forgot'](self.model('IdentityIn', email='MY_USER'), object())
        missing = await self.ns['forgot'](self.model('IdentityIn', email='unknown_user'), object())
        self.assertEqual(found, missing)
        self.assertNotIn('masked_email', found)
        self.assertEqual(self.mail, [('user123@hotmail.com', 'reset', '123456')])

    async def recovery(self):
        await self.ns['forgot'](self.model('IdentityIn', email='my_user'), object())
        return await self.ns['verify_recovery'](self.model('RecoveryCodeIn', email='my_user', code='123456'), object())

    async def test_mask_only_after_valid_code_and_token_is_hashed(self):
        await self.ns['forgot'](self.model('IdentityIn', email='my_user'), object())
        with self.assertRaises(HTTPError):
            await self.ns['verify_recovery'](self.model('RecoveryCodeIn', email='my_user', code='000000'), object())
        result = await self.ns['verify_recovery'](self.model('RecoveryCodeIn', email='my_user', code='123456'), object())
        self.assertEqual(result['masked_email'], 'use*******@hotmail.com')
        grant = await self.db.challenges.find_one({'kind': 'reset_grant'})
        self.assertNotEqual(grant['token_hash'], result['reset_token'])
        self.assertNotIn(result['reset_token'], str(self.db.challenges.docs))
        self.assertEqual(grant['expires_at'], AT + timedelta(minutes=5))

    async def test_reset_token_single_use_revokes_sessions(self):
        result = await self.recovery()
        body = self.model('ResetIn', reset_token=result['reset_token'], password='new-password-long')
        await self.ns['reset'](body, object())
        with self.assertRaises(HTTPError):
            await self.ns['reset'](body, object())
        user = await self.db.users.find_one({'id': 'user'})
        self.assertEqual(user['password_hash'], 'hash:new-password-long')
        self.assertIsNotNone(self.db.sessions.docs[0]['revoked_at'])

    async def test_expired_reset_token_does_not_change_password(self):
        result = await self.recovery()
        self.ns['now'] = lambda: AT + timedelta(minutes=6)
        with self.assertRaises(HTTPError):
            await self.ns['reset'](self.model('ResetIn', reset_token=result['reset_token'], password='new-password-long'), object())
        self.assertEqual(self.db.users.docs[0]['password_hash'], self.user['password_hash'])

    async def test_profile_requires_password_and_only_saves_after_confirmation(self):
        with self.assertRaises(ValidationError):
            self.model('ProfileIn', display_name='New')
        with self.assertRaises(HTTPError):
            await self.ns['update_me'](self.model('ProfileIn', display_name='New', current_password='wrong'), self.user)
        self.assertEqual(self.db.users.docs[0]['display_name'], 'User')
        result = await self.ns['update_me'](self.model('ProfileIn', display_name='New', username='new_name', bio='Hello', current_password='test-password'), self.user)
        self.assertTrue(result['profile_completed'])
        self.assertEqual(self.db.users.docs[0]['username'], 'new_name')
        self.assertNotIn('current_password', self.db.users.docs[0])
        self.assertNotIn('password_hash', result)

    async def test_legacy_reset_email_code_still_works(self):
        await self.ns['forgot'](self.model('IdentityIn', email=self.user['email']), object())
        await self.ns['reset'](self.model('ResetIn', email=self.user['email'], code='123456', password='new-password-long'), object())
        self.assertEqual(self.db.users.docs[0]['password_hash'], 'hash:new-password-long')


if __name__ == '__main__':
    unittest.main()
