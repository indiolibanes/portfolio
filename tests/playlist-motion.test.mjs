import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const source = readFileSync(new URL('../public/scripts/playlist-motion.js', import.meta.url), 'utf8');
function setup(motion) {
  const classes = new Set();
  const handlers = {};
  const card = { classList: { add: v => classes.add(v), remove: v => classes.delete(v) }, querySelector: () => ({ addEventListener: (name, fn) => { handlers[name] = fn; } }), offsetWidth: 1 };
  let callback;
  let unobserved = false;
  class IntersectionObserver { constructor(fn) { callback = fn; } observe() {} unobserve() { unobserved = true; } }
  runInNewContext(source, { document: { querySelectorAll: () => [card] }, window: { matchMedia: () => ({ matches: motion }), IntersectionObserver }, IntersectionObserver });
  return { card, classes, handlers, enter: () => callback([{ target: card, isIntersecting: true }]), wasUnobserved: () => unobserved };
}
test('animates a card once when visible and accents iframe load', () => {
  const t = setup(true); t.enter(); assert.ok(t.classes.has('is-entered')); assert.ok(t.wasUnobserved());
  t.handlers.load(); assert.ok(t.classes.has('is-loaded'));
});
test('does not schedule motion when reduced motion is preferred', () => {
  const t = setup(false); assert.equal(t.handlers.load, undefined); assert.equal(t.classes.size, 0);
});
