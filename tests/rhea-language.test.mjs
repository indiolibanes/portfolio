import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('public RHEA HTML is English-first and has a Portuguese fallback button', () => {
  const page = readFileSync(new URL('../src/pages/olympus/index.astro', import.meta.url), 'utf8');
  assert.match(page, /<html lang="en"/);
  assert.match(page, /class="rhea-lang" lang="pt-BR"/);
  assert.match(page, /data-pt=/);
});

test('language gestures distinguish double taps from scrolling and controls', async () => {
  const root = { lang: 'en', dataset: { motion: 'off' } };
  let handlers = new Map();
  let saved = null;
  const mocks = {
    document: { documentElement: root, querySelectorAll: () => [] },
    addEventListener: (name, callback) => handlers.set(name, callback),
    getSelection: () => ({ removeAllRanges() {} }),
    localStorage: { getItem: () => saved, setItem: (_, value) => { saved = value; } },
  };
  const original = new Map(Object.keys(mocks).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  for (const [key, value] of Object.entries(mocks)) {
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
  }
  try {
    const { initRheaLang } = await import('../src/scripts/rhea-lang.mjs');
    const background = { closest: () => null };
    const control = { closest: () => ({}) };
    const emit = (type, options = {}) => handlers.get(type)?.({
      target: background, pointerType: 'touch', pointerId: 1, isPrimary: true,
      clientX: 50, clientY: 50, timeStamp: 10, ...options,
    });
    const tap = (at, options = {}) => {
      emit('pointerdown', { timeStamp: at, ...options });
      emit('pointerup', { timeStamp: at + 30, ...options });
    };
    const flush = async () => { await Promise.resolve(); await Promise.resolve(); };
    const fresh = () => {
      handlers = new Map(); saved = null;
      const api = initRheaLang();
      assert.equal(root.lang, 'en');
      return api;
    };
    let api = fresh();
    tap(10);
    assert.equal(api.lang, 'en');
    tap(150);
    assert.equal(root.lang, 'pt-BR');
    await flush();
    assert.equal(saved, 'pt');
    emit('dblclick', { sourceCapabilities: { firesTouchEvents: true } });
    assert.equal(api.lang, 'pt');
    await api.set('en', { animate: false });
    assert.equal(root.lang, 'en');
    api = fresh();
    emit('pointerdown', { timeStamp: 10 });
    emit('pointerup', { timeStamp: 40, clientY: 110 });
    tap(150);
    assert.equal(api.lang, 'en');
    api = fresh();
    tap(10, { target: control });
    tap(150, { target: control });
    assert.equal(api.lang, 'en');
    emit('dblclick', { target: control, pointerType: 'mouse' });
    assert.equal(api.lang, 'en');
    emit('dblclick', { pointerType: 'mouse' });
    assert.equal(root.lang, 'pt-BR');
    await flush();
    api = fresh();
    tap(10);
    emit('pointercancel');
    tap(150);
    assert.equal(api.lang, 'en');
    saved = 'pt';
    handlers = new Map();
    api = initRheaLang();
    assert.equal(root.lang, 'pt-BR');
    await flush();
  } finally {
    for (const [key, descriptor] of original) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});
