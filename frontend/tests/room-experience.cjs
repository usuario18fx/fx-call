// Isolated component-tree/source regression tests, not a browser/device rendering test.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require(process.env.TS_MODULE || 'typescript');
const root = path.join(__dirname, '..');
const writes = [];
const cleanups = [];
const react = {
  createElement: (type, props, ...children) => ({ type, props: { ...props, children } }),
  useState: initial => [typeof initial === 'function' ? initial() : initial, value => writes.push(value)],
  useEffect() {}, useCallback: callback => callback, useRef: current => ({ current }),
};
const colors = new Proxy({}, { get: (_obj, name) => name });
const common = {
  react,
  'react-native': { View: 'View', Pressable: 'Pressable', StyleSheet: { create: value => value, absoluteFill: {} } },
  'expo-linear-gradient': { LinearGradient: 'LinearGradient' },
  '@/src/theme': { colors, fonts: {}, spacing: {}, radius: {}, interaction: { enabled: 1, inactive: 0.6, disabled: 0.4 } },
  './ui': Object.fromEntries(['Badge', 'Body', 'Button', 'Heading', 'Icon', 'Label', 'Logo', 'Switch'].map(name => [name, name])),
};
function load(relative, mocks = {}) {
  const code = ts.transpileModule(fs.readFileSync(path.join(root, relative), 'utf8'), {
    fileName: relative, compilerOptions: { jsx: ts.JsxEmit.React, module: ts.ModuleKind.CommonJS, esModuleInterop: true },
  }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(code, { module, exports: module.exports, require(id) {
    if (id in mocks) return mocks[id];
    if (id in common) return common[id];
    throw new Error(`Unexpected dependency ${id}`);
  } });
  return module.exports;
}
function nodes(tree) {
  if (Array.isArray(tree)) return tree.flatMap(nodes);
  if (!tree || typeof tree !== 'object') return [];
  return [tree, ...nodes(tree.props?.children)];
}
function byId(tree, id) { return nodes(tree).find(node => node.props?.testID === id); }
const experience = load('src/components/RoomExperience.tsx');
const studio = load('src/components/PublicStudio.tsx', {
  './RoomExperience': experience,
  'expo-camera': { CameraView: 'CameraView', useCameraPermissions: () => [{ granted: false }, async () => ({ granted: false })] },
  'expo-router': { useFocusEffect: callback => cleanups.push(callback()) },
});
let start;
const base = { title: 'Public test', configured: true, canEnter: true, onEnter: value => { start = value; } };
const publicTree = studio.PublicStudio(base);
assert(byId(publicTree, 'public-studio'));
assert.equal(nodes(publicTree).some(node => node.type === 'CameraView'), false, 'No automatic camera capture on opening the studio');
assert.equal(byId(publicTree, 'studio-enter').props.disabled, false);
byId(publicTree, 'studio-enter').props.onPress();
assert.equal(start.camera, false);
assert.equal(start.microphone, false);
assert.equal(byId(studio.PublicStudio({ ...base, configured: false }), 'studio-enter').props.disabled, true, 'Cannot fake a live session when LiveKit is unconfigured');
assert.equal(byId(studio.PublicStudio({ ...base, creating: true, configured: false }), 'studio-enter').props.disabled, false, 'Creating a room does not require a media connection');
assert.equal(byId(studio.PublicStudio({ ...base, active: false }), 'studio-enter').props.disabled, true);
const directPreview = studio.PublicStudio({ ...base, mode: 'direct', creating: true, configured: false });
assert.equal(byId(directPreview, 'studio-enter').props.label, 'Crear sala 1 a 1 e invitar');
const directBrand = nodes(directPreview).find(node => node.type === experience.ExperienceBrand);
assert.equal(directBrand.props.kind, 'private');
assert.equal(directBrand.props.capacity, 2);
assert(!nodes(directPreview).some(node => node.type === 'CameraView'), '1:1 preview still requires explicit camera activation');
const before = writes.length;
cleanups[0]();
assert.equal(writes.length - before, 2, 'Blur releases camera preview and ready state');
let destination;
const privateTree = experience.PrivateRoomOverview({ title: 'Private test', waitingCount: 3, inviteCount: 1,
  active: true, canEnter: true, startCameraOff: true, setStartCameraOff() {},
  onEnter() {}, onWaiting: () => { destination = 'waiting'; }, onInvites: () => { destination = 'invites'; },
});
assert(byId(privateTree, 'private-room-overview'));
byId(privateTree, 'private-review-waiting').props.onPress();
assert.equal(destination, 'waiting');
byId(privateTree, 'private-open-invitations').props.onPress();
assert.equal(destination, 'invites');
assert.equal(nodes(privateTree).find(node => node.type === experience.WaitingRoomPreview).props.count, 3);
const host = fs.readFileSync(path.join(root, 'app/host/[id].tsx'), 'utf8');
assert(host.includes('d.room.kind === "public" ? ('));
assert(host.includes('<PublicStudio'));
assert(host.includes('<PrivateRoomOverview'));
assert(host.includes('<Modal visible={managementOpen}'));
assert(!host.includes('{wide ? ('), 'The generic admin grid must not remain the primary view');
const call = fs.readFileSync(path.join(root, 'src/video/useCall.ts'), 'utf8');
assert(call.includes('cameraRequired || startCamera'), 'Start-camera-off preferences must not bypass guest policy');
assert(call.includes('setMicrophoneEnabled(startMicrophone)'));
console.log('PASS: distinct host experiences, local preview defaults/cleanup, disabled media launch, real counts, management access and safe startup preferences.');
