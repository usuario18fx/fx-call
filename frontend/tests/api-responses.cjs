// Isolated actual API client: no external fetches or credentials.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require(process.env.TS_MODULE || 'typescript');
function fixture(base, handler) {
  const calls = [];
  const module = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(path.join(__dirname, '../src/api.ts'), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  vm.runInNewContext(code, { module, exports: module.exports, process: { env: { EXPO_PUBLIC_BACKEND_URL: base } }, setTimeout,
    fetch: async (...args) => { calls.push(args); return handler(...args); },
    require(id) { assert.equal(id, '@/src/utils/storage'); return { storage: { secureGet: async () => null, secureSet: async () => {}, secureRemove: async () => {} } }; },
  });
  return { ...module.exports, calls };
}
function response(status, body, type = 'application/json') {
  return { status, ok: status >= 200 && status < 300, text: async () => body, headers: { get: () => type } };
}
async function main() {
  let f = fixture('https://backend.example.com/api/', () => response(200, '{"ok":true}'));
  assert.equal(f.API_BASE, 'https://backend.example.com/api');
  assert.equal((await f.publicApi('/auth/login', { body: { email: 'sample@example.com', password: 'test-not-real' } })).ok, true);
  assert.equal(f.calls[0][0], 'https://backend.example.com/api/auth/login');
  assert.equal(f.calls[0][1].headers.Accept, 'application/json');
  assert.equal(f.calls[0][1].headers.Authorization, undefined);
  for (const status of [200, 404, 502]) {
    f = fixture('https://frontend.example.com/', () => response(status, '<!doctype html><title>frontend page</title>', 'text/html'));
    await assert.rejects(f.publicApi('/auth/login'), error => error instanceof f.ApiError && error.status === 502 && error.message.includes('página web') && !error.message.includes('<!doctype'));
    assert.equal(f.calls.length, 1, 'Never retry credentials against another host');
  }
  f = fixture(undefined, () => { throw Error('must not fetch'); });
  await assert.rejects(f.publicApi('/auth/login'), /EXPO_PUBLIC_BACKEND_URL/);
  assert.equal(f.calls.length, 0, 'Missing config must not request frontend-relative undefined/api');
  f = fixture('https://backend.example.com', () => response(400, '{"detail":"Credenciales incorrectas"}'));
  await assert.rejects(f.publicApi('/auth/login'), /Credenciales incorrectas/);
  f = fixture('https://backend.example.com', () => response(200, 'not-json'));
  await assert.rejects(f.publicApi('/auth/login'), /respuesta no válida/);
  f = fixture('https://backend.example.com', () => response(200, ''));
  await assert.rejects(f.publicApi('/auth/login'), /respuesta vacía/);
  f = fixture('https://backend.example.com', () => response(204, ''));
  assert.equal(await f.publicApi('/resource'), null);
  f = fixture('https://backend.example.com', () => { throw Error('offline'); });
  await assert.rejects(f.publicApi('/auth/login'), error => error.status === 0);
  console.log('PASS: valid API JSON, normalized base/no double api, missing config, HTML 200/404/502, malformed/empty responses, server errors and no credential-host fallback.');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
