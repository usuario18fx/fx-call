// Isolated stateful UI regression tests; does not start Expo or call a real API.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require(process.env.TS_MODULE || 'typescript');
const source = fs.readFileSync(path.join(__dirname, '../app/(tabs)/meetings.tsx'), 'utf8');
function nodes(tree) {
  if (Array.isArray(tree)) return tree.flatMap(nodes);
  if (!tree || typeof tree !== 'object') return [];
  return [tree, ...nodes(tree.props?.children), ...nodes(tree.props?.right), ...nodes(tree.props?.headerBottom)];
}
function text(tree) {
  if (Array.isArray(tree)) return tree.map(text).join(' ');
  if (tree == null || typeof tree === 'boolean') return '';
  return typeof tree === 'object' ? text(tree.props?.children) : String(tree);
}
function fixture(query = {}) {
  const state = [];
  let index = 0;
  let tree;
  const routes = [], requests = [];
  let refetches = 0;
  const rooms = { data: [], isLoading: false, isError: false, isRefetching: false, refetch: () => { refetches++; }, ...query };
  const react = {
    createElement: (type, props, ...children) => ({ type, props: { ...props, children } }),
    Fragment: 'Fragment',
    useState(initial) { const i = index++; if (!(i in state)) state[i] = initial; return [state[i], value => { state[i] = typeof value === 'function' ? value(state[i]) : value; }]; },
  };
  const mocks = {
    '@/src/fxLanguage': { fxT: (value) => value, useFxLanguage: () => 'es' },
    react,
    'react-native': { Pressable: 'Pressable', RefreshControl: 'RefreshControl', View: 'View', StyleSheet: { create: value => value } },
    '@tanstack/react-query': { useQuery: () => rooms },
    'expo-router': { useRouter: () => ({ push: route => routes.push(route) }) },
    '@/src/api': { api: async (url, options) => { requests.push({ url, options }); return { id: 'new-room' }; } },
    '@/src/auth': { useAuth: () => ({ user: { display_name: 'Test' } }) },
    '@/src/components/host-panels': { ChipRow: 'ChipRow' },
    '@/src/components/PublicStudio': { PublicStudio: 'PublicStudio' },
    '@/src/components/RoomExperience': { ExperienceRow: 'ExperienceRow', WaitingRoomPreview: 'WaitingRoomPreview', experienceStyles: {} },
    '@/src/components/Screen': { Screen: 'Screen', FxHeaderAction: 'FxHeaderAction' },
    '@/src/components/CrownAuthShell': { MetalPanel: 'MetalPanel', CrownField: 'Field' },
    '@/src/components/ui': { ...Object.fromEntries(['Badge', 'Body', 'Button', 'Card', 'ErrorText', 'Field', 'Heading', 'Icon', 'Label', 'Logo'].map(name => [name, name])), useToast: () => () => {} },
    '@/src/privacy/labels': { timeAgo: () => 'now' },
    '@/src/theme': { colors: {}, radius: {}, spacing: {} },
  };
  const module = { exports: {} };
  const code = ts.transpileModule(source, { fileName: 'meetings.tsx', compilerOptions: { jsx: ts.JsxEmit.React, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } }).outputText;
  vm.runInNewContext(code, { module, exports: module.exports, require(id) { if (id in mocks) return mocks[id]; throw Error(id); } });
  const render = () => { index = 0; tree = module.exports.default(); };
  const byId = id => nodes(tree).find(node => node.props?.testID === id);
  const press = id => { assert(byId(id), id); byId(id).props.onPress(); render(); };
  render();
  return { byId, press, render, routes, requests, rooms, get tree() { return tree; }, get refetches() { return refetches; } };
}
async function main() {
  const row = (id, kind, status, pending_count) => ({ id, kind, status, pending_count, title: id, created_at: '', active_count: 0, alert_count: 0 });
  const f = fixture({ data: [row('private', 'private', 'active', 2), row('legacy', undefined, 'active', 1), row('public', 'public', 'active', 3), row('closed', 'private', 'ended', 99)] });
  const summaryCards = nodes(f.byId('meeting-summary-cards')).filter(node => node.props?.testID?.startsWith('meeting-summary-') && node.props.testID !== 'meeting-summary-cards');
  assert.equal(summaryCards.length, 3);
  assert.equal(summaryCards.map(card => card.props.tone).join(','), 'violet,teal,amber');
  assert(summaryCards.every(card => card.type === 'MetalPanel' && card.props.compact));
  for (const card of summaryCards) {
    assert.equal(nodes(card).filter(node => node.type === 'Body').length, 2, 'Only title and one relevant datum');
    assert(!nodes(card).some(node => ['Pressable', 'Button', 'Field'].includes(node.type)), 'No controls on summary cards');
  }
  assert(text(f.byId('meeting-summary-private')).includes('2 abiertas'));
  assert(text(f.byId('meeting-summary-public')).includes('1 abierta'));
  assert(text(f.byId('meeting-summary-waiting')).includes('6 pendientes'));
  assert(!f.byId('start-call-card'));
  assert(!f.byId('join-call-card'));
  assert(!f.byId('meeting-rooms-panel'));
  assert(!nodes(f.tree).some(node => node.type === 'PublicStudio'), 'Camera preview is not mounted on dashboard');

  f.press('meeting-menu-button');
  assert.equal(f.byId('meeting-menu-button').props.expanded, true);
  f.press('meeting-open-create');
  assert(f.byId('start-call-card'));
  assert(!f.byId('meeting-panel-menu'));
  assert(!f.byId('join-call-card'));
  f.byId('new-room-title-input').props.onChangeText('Retained title'); f.render();
  f.press('meeting-close-panel');
  f.press('meeting-menu-button'); f.press('meeting-open-create');
  assert.equal(f.byId('new-room-title-input').props.value, 'Retained title', 'Switching panels preserves draft settings');
  f.byId('start-call-button').props.onPress();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(f.requests[0].url, '/rooms');
  assert.equal(f.requests[0].options.body.kind, 'private');
  assert.equal(f.requests[0].options.body.invite_defaults.expires, '1h');
  assert.equal(f.routes[0].params.startCam, 'off');
  assert.equal(f.routes[0].pathname, '/host/[id]');

  f.press('meeting-menu-button'); f.press('meeting-open-join');
  f.byId('join-link-input').props.onChangeText('https://example.com/room/1234567890abcdef'); f.render();
  f.press('join-call-button');
  assert.equal(f.routes[1], '/room/1234567890abcdef');
  f.press('meeting-menu-button'); f.press('meeting-open-rooms');
  f.press('room-row-public');
  assert.equal(f.routes[2], '/host/public');
  f.press('meeting-close-panel');
  assert(!f.byId('meeting-active-panel'));

  const failed = fixture({ isError: true, data: [row('stale', 'private', 'active', 50)] });
  assert(text(failed.byId('meeting-summary-waiting')).includes('Sin conexión'), 'Do not present stale counts as live');
  failed.press('meeting-menu-button'); failed.press('meeting-open-rooms'); failed.press('rooms-retry-button');
  assert.equal(failed.refetches, 1);
  const loading = fixture({ isLoading: true, data: undefined });
  assert(text(loading.byId('meeting-summary-private')).includes('Sincronizando'));
  const empty = fixture();
  assert(text(empty.byId('meeting-summary-waiting')).includes('0 pendientes'));
  const navigation = fixture({
    data: [
      row('private', 'private', 'active', 2),
      row('public', 'public', 'active', 0),
      row('closed', 'private', 'ended', 0)
    ]
  });

  navigation.press('meeting-go-private');
  assert(navigation.byId('room-row-private'));
  assert(!navigation.byId('room-row-public'));
  assert(!navigation.byId('room-row-closed'));

  navigation.press('meeting-go-public');
  assert(navigation.byId('room-row-public'));
  assert(!navigation.byId('room-row-private'));

  navigation.press('meeting-go-waiting');
  assert(navigation.byId('room-row-private'));
  assert(!navigation.byId('room-row-public'));

  navigation.press('room-row-private');
  assert.equal(navigation.routes.at(-1).pathname, '/host/[id]');
  assert.equal(navigation.routes.at(-1).params.panel, 'waiting');

  console.log('PASS: private, public and waiting navigation');

  console.log('PASS: three minimal horizontal summaries, real counts/error states, menu-only panels, closing, retained draft, create/join/host routes.');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
