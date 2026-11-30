// Stateful actual route-component tests with isolated UI/API services.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require(process.env.TS_MODULE || 'typescript');
const root = path.join(__dirname, '..');
function load(file, mocks = {}) {
  const module = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(path.join(root, file), 'utf8'), { fileName: file,
    compilerOptions: { jsx: ts.JsxEmit.React, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
  }).outputText;
  vm.runInNewContext(code, { module, exports: module.exports, require(id) { if (id in mocks) return mocks[id]; throw Error('Unexpected dependency: ' + id); } });
  return module.exports;
}
const identity = load('src/authIdentity.ts');
function nodes(tree, visible = false) {
  if (Array.isArray(tree)) return tree.flatMap(value => nodes(value, visible));
  if (!tree || typeof tree !== 'object' || (visible && tree.type === 'Modal' && !tree.props.visible)) return [];
  return [tree, ...nodes(tree.props?.children, visible)];
}
function fixture(file, params = {}, handler = async () => ({})) {
  const state = []; let cursor = 0; let tree; const requests = [], routes = [], users = [], notifications = [];
  let user = { id: 'user', email: 'person@example.com', display_name: 'Person', profile_completed: false, username: 'person' };
  const react = {
    createElement: (type, props, ...children) => ({ type, props: { ...props, children } }), Fragment: 'Fragment',
    useState(initial) { const i = cursor++; if (!(i in state)) state[i] = initial; return [state[i], value => { state[i] = typeof value === 'function' ? value(state[i]) : value; }]; },
    useRef(initial) { const i = cursor++; if (!(i in state)) state[i] = { current: initial }; return state[i]; },
  };
  const api = async (url, options) => { requests.push({ url, options }); return handler(url, options); };
  const component = load(file, {
    react,
    'react-native': { Text: 'Text', Pressable: 'Pressable', View: 'View', Modal: 'Modal', Platform: { OS: 'web' }, StyleSheet: { create: value => value } },
    'expo-router': { Link: 'Link', useLocalSearchParams: () => params, useRouter: () => ({ replace: target => routes.push(target), push: target => routes.push(target), navigate: target => routes.push(target) }) },
    'expo-image': { Image: 'Image' },
    'react-native-keyboard-controller': { KeyboardAwareScrollView: 'KeyboardAwareScrollView' },
    '@tanstack/react-query': { useQuery: () => ({ data: [], refetch() {} }) },
    '@/src/api': { api, publicApi: api },
    '@/src/auth': { useAuth: () => ({ user, register: async (...args) => { requests.push({ register: args }); return handler('register', args); }, verifyEmail: async (...args) => { requests.push({ verify: args }); return handler('verify', args); }, setUser: value => { user = value; users.push(value); }, refreshUser: async () => {}, logout: async () => {} }) },
    '@/src/authIdentity': identity,
    '@/src/authNavigation': load('src/authNavigation.ts'),
    '@/src/components/CrownAuthShell': { CrownAuthShell: 'Shell', CrownField: 'Field', CrownSubmit: 'Submit', MetalPanel: 'MetalPanel', crownAuthStyles: {} },
    '@/src/components/host-panels': { ChipRow: 'ChipRow' },
    '@/src/components/RoomNavigation': { useRoomNavigation: () => ({ setMode() {} }) },
    '@/src/components/Screen': { Screen: 'Screen' },
    '@/src/components/ui': { ...Object.fromEntries(['Badge', 'Body', 'Button', 'Divider', 'ErrorText', 'Field', 'Heading', 'Icon', 'Label', 'Switch'].map(name => [name, name])), useToast: () => message => notifications.push(message) },
    '@/src/feedback': { feedback() {}, useFeedbackPrefs: () => ({ prefs: { sound: false, haptic: false }, ready: true, save: async () => {} }) },
    '@/src/device': { deviceInfo: () => ({}) },
    '@/src/privacy/labels': { platformLabel: () => '', timeAgo: () => '' },
    '@/src/privacy/shield': { getCaptureCapabilities: () => ({}) },
    '@/src/theme': { colors: {}, spacing: {} },
  }).default;
  const render = () => { cursor = 0; tree = component(); };
  const byId = (id, visible = false) => nodes(tree, visible).find(node => node.props?.testID === id);
  render();
  return { requests, routes, users, notifications, render, byId, get tree() { return tree; },
    change(id, value) { assert(byId(id), id); byId(id).props.onChangeText(value); render(); },
    async press(id) { assert(byId(id), id); await byId(id).props.onPress(); render(); },
    begin(id) { return byId(id).props.onPress(); },
  };
}
async function main() {
  assert.equal(identity.emailForRegistration('a_username'), '');
  assert.equal(identity.emailForRegistration(' person@example.com '), 'person@example.com');
  assert.equal(identity.emailCharge('username'), 0);
  assert(identity.emailCharge('person@hot') > 0);
  assert.equal(identity.emailCharge('person@hotmail.com'), 1);
  assert.equal(identity.emailCharge('person@example.org'), 1);
  let f = fixture('app/auth/register.tsx', { email: 'person@example.com' });
  assert.equal(f.byId('register-email-input').props.value, 'person@example.com');
  assert.equal(f.byId('register-password-input').props.value, '', 'Login password must not carry to registration');
  assert(!f.byId('register-confirm-input'), 'Registration has exactly one password field');
  await f.press('register-submit-button'); assert.equal(f.requests.length, 0);
  f.change('register-password-input', 'long-password-not-real');
  await f.press('register-submit-button');
  assert.equal(f.requests[0].register[3], '', 'Username remains optional');
  assert.equal(f.routes[0].pathname, '/auth/verify');
  assert.equal(f.byId('register-password-input').props.value, '');
  assert(!JSON.stringify(f.routes).includes('long-password-not-real'));

  f = fixture('app/auth/forgot.tsx', { identity: 'my_username' }, async (url, options) => {
    if (url === '/auth/recovery/verify') return { reset_token: 'opaque-token-kept-only-in-memory', masked_email: 'use*******@hotmail.com' };
    return {};
  });
  await f.press('forgot-send-button');
  assert.equal(f.requests[0].options.body.email, 'my_username');
  f.change('reset-code-input', '12a3456');
  await f.press('recovery-verify-button');
  assert(!f.byId('reset-code-input'));
  assert(f.byId('reset-password-input'));
  assert(nodes(f.tree).find(node => node.type === 'Shell').props.subtitle.includes('use*******@hotmail.com'));
  f.change('reset-password-input', 'new-password-not-real');
  await f.press('reset-submit-button');
  assert.equal(f.requests[2].options.body.reset_token, 'opaque-token-kept-only-in-memory');
  assert(!JSON.stringify(f.routes).includes('opaque-token'));
  assert.equal(f.byId('reset-password-input').props.value, '');

  f = fixture('app/auth/verify.tsx', { email: 'person@example.com', next: '/room/invitation' });
  f.change('verify-code-input', '123456'); await f.press('verify-submit-button');
  assert.equal(f.routes[0].pathname, '/(tabs)/account');
  assert.equal(f.routes[0].params.welcome, '1');
  assert.equal(f.routes[0].params.next, '/room/invitation');

  f = fixture('app/(tabs)/account.tsx', { welcome: '1' }, async (url, options) => ({ id: 'user', display_name: options.body.display_name, username: 'person', bio: 'Hello', profile_completed: true }));
  assert(f.byId('welcome-panel', true));
  await f.press('welcome-complete-profile');
  assert(!f.byId('welcome-panel', true));
  assert(f.byId('profile-panel', true));
  f.change('profile-name-input', 'New display name');
  await f.press('profile-save-button');
  assert(f.byId('profile-confirm-modal', true));
  assert.equal(f.requests.length, 0, 'No save before password confirmation');
  await f.press('profile-confirm-save'); assert.equal(f.requests.length, 0);
  f.change('profile-confirm-password', 'test-password-not-real');
  await f.press('profile-confirm-save');
  assert.equal(f.requests[0].url, '/auth/me');
  assert.equal(f.requests[0].options.body.current_password, 'test-password-not-real');
  assert.equal(f.users[0].profile_completed, true);
  assert(!f.byId('profile-confirm-modal', true));
  assert.equal(f.byId('profile-confirm-password').props.value, '');
  console.log('PASS: syntax-only crown charge, email-only registration carry-over, one password, username recovery/masking after code, memory-only reset grant, welcome/profile routing and password-confirmed profile saving.');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
