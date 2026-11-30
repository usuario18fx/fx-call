// Stateful isolated auth UI tests, no real credentials or auth server.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require(process.env.TS_MODULE || 'typescript');
const root = path.join(__dirname, '..');
function load(file, mocks) {
  const module = { exports: {} };
  const result = ts.transpileModule(fs.readFileSync(path.join(root, file), 'utf8'), {
    fileName: file, compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
  });
  vm.runInNewContext(result.outputText, { module, exports: module.exports, require(id) {
    if (id in mocks) return mocks[id];
    throw new Error(`Unexpected import ${id}`);
  } });
  return module.exports;
}
function nodes(tree) {
  if (Array.isArray(tree)) return tree.flatMap(nodes);
  if (!tree || typeof tree !== 'object') return [];
  return [tree, ...nodes(tree.props?.children)];
}
const navigation = load('src/authNavigation.ts', {});
for (const unsafe of [undefined, '', 'https://example.com', '//example.com', '/\\example.com', '/auth/login', '/auth/login?next=/foo', '/\nexample.com']) {
  assert.equal(navigation.loginDestination(unsafe), '/(tabs)/room');
}
assert.equal(navigation.loginDestination('/room/valid-invitation'), '/room/valid-invitation');
function fixture(handler, params = {}) {
  const values = [];
  let index = 0;
  const calls = [];
  const routes = [];
  const react = {
    createElement: (type, props, ...children) => ({ type, props: { ...props, children } }),
    useState(initial) { const i = index++; if (!(i in values)) values[i] = initial; return [values[i], value => { values[i] = typeof value === 'function' ? value(values[i]) : value; }]; },
    useRef(initial) { const i = index++; if (!(i in values)) values[i] = { current: initial }; return values[i]; },
  };
  const Login = load('app/auth/login.tsx', {
    react,
    'react-native': { Pressable: 'Pressable', Text: 'Text', View: 'View' },
    'expo-router': { Link: 'Link', useLocalSearchParams: () => params, useRouter: () => ({ replace: target => routes.push(['replace', target]), push: target => routes.push(['push', target]) }) },
    '@/src/auth': { useAuth: () => ({ login: async (...args) => { calls.push(args); return handler(...args); } }) },
    '@/src/authNavigation': navigation,
    '@/src/authIdentity': load('src/authIdentity.ts', {}),
    '@/src/components/CrownAuthShell': { CrownAuthShell: 'Shell', CrownField: 'Field', CrownSubmit: 'Submit', crownAuthStyles: {} },
  }).default;
  let tree;
  const render = () => { index = 0; tree = Login(); return tree; };
  const byId = id => nodes(tree).find(node => node.props?.testID === id);
  const submit = () => nodes(tree).find(node => node.type === 'Submit');
  render();
  return {
    calls, routes, render, byId,
    change(id, value) { byId(id).props.onChangeText(value); render(); },
    async enter() { await submit().props.onPress(); render(); },
    begin() { return submit().props.onPress(); },
    busy() { return submit().props.busy; },
    get tree() { return tree; },
  };
}
async function main() {
  let f = fixture(() => ({ ok: true }));
  await f.enter();
  assert.equal(f.calls.length, 0, 'Missing credentials must not call the API');
  assert(f.byId('login-error'));
  f.change('login-email-input', ' person@example.com ');
  f.change('login-password-input', 'test-password-not-real');
  await f.enter();
  assert.equal(f.calls[0][0], 'person@example.com');
  assert.equal(f.routes[0][1], '/(tabs)/room');
  assert.equal(f.busy(), false);

  let attempt = 0;
  f = fixture(() => ++attempt === 1 ? { ok: false, reason: 'totp_required', message: 'Required' } : { ok: true }, { next: '/room/secure-invitation' });
  f.change('login-email-input', 'person@example.com');
  f.change('login-password-input', 'test-password-not-real');
  await f.enter();
  assert(f.byId('login-totp-input'), 'The ornamental form must expand for 2FA');
  await f.enter();
  assert.equal(f.calls.length, 1, 'Invalid/missing 2FA code must not be submitted');
  f.change('login-totp-input', '12a3456');
  assert.equal(f.byId('login-totp-input').props.value, '123456');
  await f.enter();
  assert.equal(f.calls[1][2], '123456');
  assert.equal(f.routes[0][1], '/room/secure-invitation');

  f = fixture(() => ({ ok: false, reason: 'email_not_verified', message: 'Verify' }));
  f.change('login-email-input', 'person@example.com'); f.change('login-password-input', 'test-password-not-real');
  await f.enter();
  assert.equal(f.routes[0][0], 'push');
  assert.equal(f.routes[0][1].pathname, '/auth/verify');

  f = fixture(() => { throw new Error('simulated network failure'); });
  f.change('login-email-input', 'person@example.com'); f.change('login-password-input', 'test-password-not-real');
  await f.enter();
  assert(f.byId('login-error'));
  assert.equal(f.busy(), false, 'Network failures must unlock the form');
  assert(nodes(f.tree).some(node => node.type === 'Link' && node.props.href.pathname === '/auth/forgot'));
  assert(nodes(f.tree).some(node => node.type === 'Link' && node.props.href.pathname === '/auth/register'));

  const registerLink = nodes(f.tree).find(node => node.type === 'Link' && node.props.href.pathname === '/auth/register');
  assert.equal(registerLink.props.href.params.email, 'person@example.com');
  assert(!('password' in registerLink.props.href.params));
  f.byId('go-register-link').props.onPress(); f.render();
  assert.equal(f.byId('login-password-input').props.value, '');
  f = fixture(() => ({ ok: true, needsOnboarding: true }));
  f.change('login-email-input', 'my_username'); f.change('login-password-input', 'test-password-not-real');
  await f.enter();
  assert.equal(f.calls[0][0], 'my_username');
  assert.equal(f.routes[0][1].pathname, '/(tabs)/account');
  assert.equal(f.routes[0][1].params.welcome, '1');

  let resolve;
  f = fixture(() => new Promise(done => { resolve = done; }));
  f.change('login-email-input', 'person@example.com'); f.change('login-password-input', 'test-password-not-real');
  const first = f.begin();
  const second = f.begin();
  assert.equal(f.calls.length, 1, 'Rapid double presses must not create duplicate login requests');
  resolve({ ok: false, reason: 'error', message: 'Denied' });
  await Promise.all([first, second]);
  f.render();
  assert.equal(f.busy(), false);
  const shell = fs.readFileSync(path.join(root, 'src/components/CrownAuthShell.tsx'), 'utf8');
  assert(shell.includes('KeyboardAwareScrollView'));
  assert(shell.includes('secureTextEntry={!!secureTextEntry && !revealed}'));
  assert(shell.includes('contentFit="fill"'));
  assert(shell.includes('auth-plaque.jpg'));
  console.log('PASS: real login wiring, 2FA expansion/code handling, verification and invitation routes, safe return paths, network errors, duplicate prevention and decorative shell.');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
