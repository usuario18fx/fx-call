// Stateful isolated navigation/UI contracts. No actual camera, browser or server.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require(process.env.TS_MODULE || 'typescript');
const root = path.join(__dirname, '..');
function load(file, mocks) {
  const module = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(path.join(root, file), 'utf8'), {
    fileName: file, compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, esModuleInterop: true, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  vm.runInNewContext(code, { module, exports: module.exports, require(id) { if (id in mocks) return mocks[id]; throw Error('Unexpected import: ' + id); } });
  return module.exports;
}
function nodes(tree) {
  if (Array.isArray(tree)) return tree.flatMap(nodes);
  if (!tree || typeof tree !== 'object') return [];
  return [tree, ...nodes(tree.props?.children)];
}
function byId(tree, id) { return nodes(tree).find(node => node.props?.testID === id); }
function stateful() {
  const state = []; let cursor = 0;
  return {
    reset() { cursor = 0; },
    react: {
      createElement: (type, props, ...children) => ({ type, props: { ...props, children } }), Fragment: 'Fragment',
      useState(initial) { const i = cursor++; if (!(i in state)) state[i] = initial; return [state[i], value => { state[i] = typeof value === 'function' ? value(state[i]) : value; }]; },
      useRef(initial) { const i = cursor++; if (!(i in state)) state[i] = { current: initial }; return state[i]; },
    },
  };
}
const ui = Object.fromEntries(['Body', 'Button', 'Card', 'Heading', 'Icon', 'Label', 'Badge'].map(name => [name, name]));
const theme = { colors: {}, fonts: {}, interaction: {}, radius: {}, spacing: {} };
const native = { Platform: { OS: 'web' }, Modal: 'Modal', Pressable: 'Pressable', View: 'View', StyleSheet: { create: value => value, absoluteFill: {} } };
const nav = { mode: 'direct', menuOpen: false, setMode(value) { this.mode = value; }, setMenuOpen(value) { this.menuOpen = value; } };
// Bind setters because real context returns React state setters without a receiver.
nav.setMode = nav.setMode.bind(nav); nav.setMenuOpen = nav.setMenuOpen.bind(nav);
const destinations = [];
const react = stateful().react;
const Tabs = 'Tabs'; // String primitives can't carry Screen; use a no-op component.
function TabContainer() {} TabContainer.Screen = 'Tabs.Screen';
const layout = load('app/(tabs)/_layout.tsx', {
  react,
  'expo-router': { Tabs: TabContainer, useRouter: () => ({ navigate: route => destinations.push(route) }) },
  'react-native': native,
  'react-native-safe-area-context': { useSafeAreaInsets: () => ({ bottom: 0 }) },
  '@/src/components/RoomNavigation': { RoomNavigationProvider: 'Provider', useRoomNavigation: () => nav },
  '@/src/components/ui': ui,
  '@/src/theme': theme,
}).default;
function layoutTree() { const outer = layout(); return outer.props.children[0].type(); }
let tree = layoutTree();
let tabs = nodes(tree).filter(node => node.type === 'Tabs.Screen');
assert.equal(tabs.map(node => node.props.name).join(','), 'room,meetings,account');
assert.equal(nodes(tree).find(node => node.type === TabContainer).props.initialRouteName, 'room');
nav.mode = 'public'; tabs[0].props.listeners.tabPress(); assert.equal(nav.mode, 'direct');
tabs[0].props.listeners.tabLongPress(); assert.equal(nav.menuOpen, true);
tree = layoutTree();
assert.equal(nodes(tree).find(node => node.type === 'Modal').props.visible, true);
byId(tree, 'room-mode-public').props.onPress();
assert.equal(nav.mode, 'public'); assert.equal(nav.menuOpen, false); assert.equal(destinations.pop(), '/(tabs)/room');
byId(tree, 'room-mode-multimedia').props.onPress(); assert.equal(nav.mode, 'multimedia');
byId(tree, 'room-mode-direct').props.onPress(); assert.equal(nav.mode, 'direct');
byId(tree, 'close-room-menu').props.onPress(); assert.equal(nav.menuOpen, false);

async function main() {
  const hooks = stateful(); let resolve; const requests = [], routes = [], errors = [];
  let invalidations = 0;
  const Room = load('app/(tabs)/room.tsx', {
    react: hooks.react,
    'react-native': native,
    'react-native-keyboard-controller': { KeyboardAwareScrollView: 'KeyboardAwareScrollView' },
    '@/src/components/CrownAuthShell': { CrownField: 'CrownField', CrownSubmit: 'CrownSubmit', MetalPanel: 'MetalPanel' },
    '@tanstack/react-query': { useQueryClient: () => ({ invalidateQueries: () => { invalidations++; return Promise.resolve(); } }) },
    'expo-router': { useRouter: () => ({ push: route => routes.push(route) }) },
    '@/src/api': { api: (url, options) => { requests.push({ url, options }); return new Promise(done => { resolve = done; }); } },
    '@/src/auth': { useAuth: () => ({ user: { id: 'host' } }) },
    '@/src/components/MultimediaSection': { MultimediaSection: 'MultimediaSection' },
    '@/src/components/PublicStudio': { PublicStudio: 'Studio' },
    '@/src/components/PublicWaitingList': { PublicWaitingList: 'WaitingList' },
    '@/src/components/RoomNavigation': { useRoomNavigation: () => nav },
    '@/src/components/Screen': { Screen: 'Screen' },
    '@/src/components/ui': { ...ui, useToast: () => message => errors.push(message) },
    '@/src/theme': theme,
  }).default;
  const render = () => { hooks.reset(); return Room(); };
  const studio = value => nodes(value).find(node => node.type === 'Studio');
  nav.mode = 'direct'; tree = render();
  assert.equal(studio(tree).props.mode, 'direct');
  assert.equal(requests.length, 0, 'Opening preview must not create a room or connection');
  byId(tree, 'room-options-button').props.onPress(); assert.equal(nav.menuOpen, true);
  studio(tree).props.onEnter({ camera: true, microphone: false });
  tree = render();
  assert.equal(requests.length, 0, 'Naming a room is not itself creation');
  byId(tree, 'direct-room-title').props.onChangeText('My direct room');
  tree = render();
  byId(tree, 'direct-room-confirm').props.onPress();
  byId(tree, 'direct-room-confirm').props.onPress();
  assert.equal(requests.length, 1, 'Rapid presses must not create multiple rooms');
  assert.equal(requests[0].options.body.capacity, 2);
  assert.equal(requests[0].options.body.title, 'My direct room');
  assert.equal(requests[0].options.body.kind, 'private');
  assert.equal(requests[0].options.body.invite_defaults.require_approval, true);
  resolve({ id: 'direct-room', max_participants: 2 });
  await new Promise(done => setImmediate(done));
  assert.equal(routes[0].params.panel, 'invites');
  assert.equal(routes[0].params.startCam, 'on');
  assert.equal(routes[0].params.startMic, 'off');
  assert.equal(invalidations, 1);
  assert.equal(studio(render()).props.busy, false);
  studio(render()).props.onEnter({ camera: false, microphone: false });
  tree = render(); byId(tree, 'direct-room-confirm').props.onPress();
  resolve({ id: 'legacy-backend-room', max_participants: 25 });
  await new Promise(done => setImmediate(done));
  assert.equal(routes.length, 1, 'Never open a fake 1:1 call against an outdated backend');
  assert.equal(errors.length, 1);
  nav.mode = 'public'; tree = render();
  assert(nodes(tree).some(node => node.type === 'WaitingList'));
  assert(!studio(tree), 'Public waiting destination must unmount preview');
  nav.mode = 'multimedia'; tree = render();
  assert(nodes(tree).some(node => node.type === 'MultimediaSection'));
  assert(!studio(tree));

  const q = { data: [
    { id: 'public-open', kind: 'public', status: 'active', title: 'Public' },
    { id: 'private', kind: 'private', status: 'active' },
    { id: 'closed', kind: 'public', status: 'ended' },
  ], isLoading: false, isError: false, refetch() {} };
  const publicSection = load('src/components/PublicWaitingList.tsx', {
    react,
    'react-native': native,
    '@tanstack/react-query': { useQuery: () => q },
    'expo-router': { useRouter: () => ({ push: route => routes.push(route), navigate() {} }) },
    '@/src/api': {}, '@/src/auth': { useAuth: () => ({ user: { id: 'host' } }) },
    './host-panels': { ParticipantRow: 'ParticipantRow' }, './ui': ui, '@/src/theme': theme,
  });
  tree = publicSection.PublicWaitingList();
  const groups = nodes(tree).filter(node => node.type === publicSection.PublicWaitingRoom);
  assert.equal(groups.length, 1); assert.equal(groups[0].props.room.id, 'public-open');
  q.data = { room: { status: 'active', locked: false }, participants: [{ id: 'pending', status: 'pending' }, { id: 'approved', status: 'approved' }] };
  tree = publicSection.PublicWaitingRoom({ room: { id: 'public-open', title: 'Public' } });
  const participants = nodes(tree).filter(node => node.type === 'ParticipantRow');
  assert.equal(participants.length, 1); assert.equal(participants[0].props.p.id, 'pending'); assert.equal(participants[0].props.waiting, true);
  byId(tree, 'public-waiting-manage-public-open').props.onPress(); assert.equal(routes.at(-1).params.panel, 'waiting');
  q.isError = true; tree = publicSection.PublicWaitingRoom({ room: { id: 'public-open', title: 'Public' } });
  assert(byId(tree, 'public-waiting-retry-public-open'));
  assert(!nodes(tree).some(node => node.type === 'ParticipantRow'), 'Do not allow moderation of stale data during a sync error');

  const mmHooks = stateful();
  const Multimedia = load('src/components/MultimediaSection.tsx', {
    react: mmHooks.react, 'react-native': native,
    './host-panels': { ChipRow: 'ChipRow' }, './ui': ui, '@/src/theme': theme,
  }).MultimediaSection;
  assert.equal(byId(Multimedia(), 'multimedia-upload-unavailable').props.disabled, true);
  const hostSource = fs.readFileSync(path.join(root, 'app/host/[id].tsx'), 'utf8');
  assert(hostSource.includes('setTab(panel); setManagementOpen(true)'));
  const navModule = load('src/authNavigation.ts', {});
  assert.equal(navModule.loginDestination(), '/(tabs)/room');
  assert.equal(navModule.loginDestination('/room/invitation'), '/room/invitation');
  console.log('PASS: ROOM/MEETING/ACCOUNT order, tap/long-press modal, 1:1 preview/create lock/capacity/return flow, direct public waiting/moderation, honest Multimedia destination and ROOM login default.');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
