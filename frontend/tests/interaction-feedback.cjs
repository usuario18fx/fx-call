// Run after installing frontend dev dependencies: node tests/interaction-feedback.cjs
// TS_MODULE can point to an external TypeScript install for isolated source checks.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require(process.env.TS_MODULE || 'typescript');
const root = path.resolve(__dirname, '..');
function load(file, mocks = {}) {
  const source = fs.readFileSync(path.join(root, file), 'utf8');
  const result = ts.transpileModule(source, {
    fileName: file,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.React, esModuleInterop: true },
    reportDiagnostics: true,
  });
  assert.equal(result.diagnostics?.filter(d => d.category === ts.DiagnosticCategory.Error).length || 0, 0, file);
  const module = { exports: {} };
  vm.runInNewContext(result.outputText, {
    module, exports: module.exports, console, setTimeout, clearTimeout,
    require(id) {
      if (id in mocks) return mocks[id];
      if (id.endsWith('.png')) return id;
      throw new Error(`Unexpected import: ${id} in ${file}`);
    },
  }, { filename: file });
  return module.exports;
}
function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    if (['node_modules', '.expo'].includes(entry.name)) return [];
    const file = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(file) : [file];
  });
}
async function main() {
  let count = 0;
  for (const file of [...walk(path.join(root, 'src')), ...walk(path.join(root, 'app'))]) {
    if (!/\.tsx?$/.test(file) || /\.d\.ts$/.test(file)) continue;
    const result = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      fileName: file, compilerOptions: { jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2020 }, reportDiagnostics: true,
    });
    assert.equal(result.diagnostics?.filter(d => d.category === ts.DiagnosticCategory.Error).length || 0, 0, file);
    count++;
  }
  const react = {
    createContext: () => ({}), useCallback: f => f, useContext: () => ({}), useRef: v => ({ current: v }),
    useState: v => [v, () => {}], useEffect: () => {}, useSyncExternalStore: (_sub, get) => get(),
    createElement: (type, props, ...children) => ({ type, props: { ...props, children } }),
  };
  const interaction = { enabled: 1, inactive: 0.6, disabled: 0.4 };
  const colors = new Proxy({}, { get: (_obj, key) => key });
  const ui = load('src/components/ui.tsx', {
    react,
    'expo-image': { Image: 'Image' },
    '@react-native-vector-icons/lucide': { Lucide: 'Icon' },
    'react-native': { Pressable: 'Pressable', Switch: 'Switch', StyleSheet: { create: v => v } },
    'react-native-reanimated': { View: 'AnimatedView', useSharedValue: v => ({ value: v }), useAnimatedStyle: f => f(), withTiming: v => v },
    'react-native-safe-area-context': { useSafeAreaInsets: () => ({ bottom: 0 }) },
    '@/src/theme': { colors, fonts: {}, spacing: {}, radius: {}, interaction },
  });
  const iconProps = { icon: 'mic', onPress() {}, testID: 'test', label: 'Mic' };
  const iconOpacity = props => ui.IconButton({ ...iconProps, ...props }).props.style({ pressed: false })[0].opacity;
  assert.equal(iconOpacity({ active: false }), 0.6);
  assert.equal(iconOpacity({ active: true }), 1);
  assert.equal(iconOpacity({}), 1);
  assert.equal(iconOpacity({ active: true, disabled: true }), 0.4);
  assert.equal(iconOpacity({ tone: 'danger', active: false }), 1);
  assert.equal(ui.IconButton({ ...iconProps, disabled: true }).props.disabled, true);
  assert.equal(ui.Switch({ value: false }).props.style[0].opacity, 0.6);
  assert.equal(ui.Switch({ value: true }).props.style[0].opacity, 1);
  assert.equal(ui.Switch({ value: true, disabled: true }).props.style[0].opacity, 0.4);
  const disabledButton = ui.Button({ label: 'Save', onPress() {}, testID: 'save', disabled: true });
  assert.equal(disabledButton.props.children[0].props.style[2].opacity, 0.4);

  const events = [];
  let stored;
  let fail = false;
  const feedback = load('src/feedback/index.ts', {
    react,
    './sound': { playSound: name => events.push(`sound:${name}`) },
    './haptics': { vibrate: async name => events.push(`haptic:${name}`) },
    './prefs': {
      loadPrefs: async () => ({ sound: false, haptic: true }),
      savePrefs: async prefs => { if (fail) throw new Error('storage failed'); stored = prefs; },
    },
  });
  feedback.feedback('tap');
  assert.equal(events.length, 0, 'No feedback before preferences are loaded');
  await feedback.loadFeedbackPrefs();
  feedback.feedback('tap');
  assert.deepEqual(events, ['haptic:tap']);
  await feedback.saveFeedbackPrefs({ sound: true, haptic: false });
  assert.equal(stored.sound, true);
  assert.equal(feedback.useFeedbackPrefs().prefs.sound, true);
  assert.equal(feedback.useFeedbackPrefs().ready, true);
  feedback.feedback('join');
  assert.deepEqual(events, ['haptic:tap', 'sound:join']);
  fail = true;
  await assert.rejects(feedback.saveFeedbackPrefs({ sound: false, haptic: false }));
  assert.equal(feedback.useFeedbackPrefs().prefs.sound, true, 'Failed persistence does not change the shared snapshot');

  const prefs = load('src/feedback/prefs.ts', {
    '@/src/utils/storage': { storage: { getItem: async () => ({ sound: 'invalid', haptic: false }), setItem: async () => false } },
  });
  assert.equal((await prefs.loadPrefs()).sound, true);
  assert.equal((await prefs.loadPrefs()).haptic, false);
  await assert.rejects(prefs.savePrefs({ sound: false, haptic: false }));
  console.log(`PASS: ${count} TS/TSX files parsed; opacity, feedback and persistence regression checks passed.`);
  console.log('These are isolated source tests, not a full TypeScript type-check or device build.');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
