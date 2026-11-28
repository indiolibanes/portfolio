import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/styles/volume-3d.css', import.meta.url), 'utf8');
const layout = readFileSync(new URL('../src/layouts/BaseLayout.astro', import.meta.url), 'utf8');

test('Volume uses the existing mode key and loads after the flat reset', () => {
  assert.ok(layout.indexOf("import '../styles/mono-modes.css'") < layout.indexOf("import '../styles/volume-3d.css'"));
  for (const match of css.matchAll(/^\s*(html[^\n]+?)\s*\{/gm)) {
    assert.ok(match[1].startsWith("html[data-serious-mode='true']"), match[1]);
  }
  assert.match(css, /var\(--e-paper\)/);
  assert.match(css, /var\(--radius-lg\)/);
});

test('Volume has no permanent promotion or continuous motion', () => {
  assert.doesNotMatch(css, /\b(?:will-change\s*:|infinite|background-attachment\s*:\s*fixed|backdrop-filter\s*:(?!\s*none))/);
  const animatedProperties = [...css.matchAll(/@keyframes\s+[\w-]+\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g)]
    .flatMap(([, body]) => [...body.matchAll(/([\w-]+)\s*:/g)].map(([, property]) => property));
  assert.ok(animatedProperties.length > 0);
  assert.ok(animatedProperties.every(property => ['transform', 'opacity'].includes(property)));
});

test('Volume entries enhance a static base only on an eligible desktop', () => {
  const motion = css.match(/@media \((min-width:[\s\S]*?)\{/g)
    ?.find(query => query.includes('prefers-reduced-motion'));
  for (const condition of ['pointer: fine', 'hover: hover', 'prefers-reduced-motion: no-preference',
    'prefers-contrast: no-preference', 'forced-colors: none']) {
    assert.ok(motion?.includes(condition), condition);
  }
  assert.match(css, /animation: volume-appear var\(--duration-slower\) var\(--ease-emphasized\)/);
  assert.match(css, /@supports \(animation-timeline: view\(\)\)[\s\S]*?animation: volume-rise auto var\(--ease-emphasized\)[\s\S]*?animation-range: entry 12% entry 88%/);
  assert.equal([...css.matchAll(/\banimation\s*:/g)].length, 2);
});
