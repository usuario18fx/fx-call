// Source-level DOM event simulation, not an end-to-end browser test.
// Run: node tests/attention-monitor.cjs (or set TS_MODULE to an external TS install).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require(process.env.TS_MODULE || 'typescript');
const source = fs.readFileSync(path.join(__dirname, '../src/privacy/useAttentionMonitor.web.ts'), 'utf8');
const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
function environment(enabled = true, suspended = false) {
  const events = [];
  const listeners = {};
  let cleanup;
  let focused = true;
  const document = {
    hidden: false,
    hasFocus: () => focused,
    querySelector: () => ({ getBoundingClientRect: () => ({ left: 0, top: 0, right: 800, bottom: 600 }) }),
    addEventListener: (name, fn) => { listeners[name] = fn; },
    removeEventListener: name => { delete listeners[name]; },
  };
  const window = {
    addEventListener: (name, fn) => { listeners[name] = fn; },
    removeEventListener: name => { delete listeners[name]; },
  };
  const module = { exports: {} };
  vm.runInNewContext(code, {
    document, window, module, exports: module.exports,
    require: id => {
      assert.equal(id, 'react');
      return { useRef: value => ({ current: value }), useEffect: fn => { cleanup = fn(); } };
    },
  });
  module.exports.useAttentionMonitor(enabled, suspended, async action => { events.push(action); });
  return {
    events, listeners, document,
    emit: (name, data = {}) => listeners[name]?.(data),
    focus: value => { focused = value; },
    cleanup: () => cleanup?.(),
  };
}
const env = environment();
const mouseIn = { pointerType: 'mouse', clientX: 300, clientY: 200 };
env.emit('pointermove', mouseIn);
assert.deepEqual(env.events, ['return'], 'First pointer movement reconciles stale server outside state');
env.events.length = 0;
env.emit('pointerout', { pointerType: 'mouse', relatedTarget: null });
env.focus(false);
env.emit('blur');
env.document.hidden = true;
env.emit('visibilitychange');
assert.deepEqual(env.events, ['exit'], 'One excursion, not three strikes');
env.emit('pointermove', mouseIn);
assert.deepEqual(env.events, ['exit'], 'No return while hidden/unfocused');
env.document.hidden = false;
env.focus(true);
env.emit('pointermove', mouseIn);
env.emit('pointermove', mouseIn);
assert.deepEqual(env.events, ['exit', 'return']);
env.emit('pointermove', { pointerType: 'mouse', clientX: 900, clientY: 200 });
assert.deepEqual(env.events, ['exit', 'return', 'exit']);
env.cleanup();
assert.equal(Object.keys(env.listeners).length, 0, 'Listeners are removed on unmount');
for (const candidate of [environment(false, false), environment(true, true)]) {
  assert.equal(Object.keys(candidate.listeners).length, 0, 'Consent dialog and inactive monitoring must not count exits');
}
const touch = environment();
touch.emit('pointerout', { pointerType: 'touch', relatedTarget: null });
touch.emit('pointermove', { pointerType: 'touch', clientX: 900, clientY: 200 });
assert.equal(touch.events.length, 0);
console.log('PASS: cursor/blur/visibility deduplication, return, consent suspension, touch exclusion and cleanup.');
