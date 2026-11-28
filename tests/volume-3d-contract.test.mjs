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
  for (const condition of ['pointer: fine', 'hover: hover', 'not (any-pointer: coarse)', 'prefers-reduced-motion: no-preference',
    'prefers-contrast: no-preference', 'forced-colors: none']) {
    assert.ok(motion?.includes(condition), condition);
  }
  assert.match(css, /\.hero > :is\(\.hero-intro, \.hero-statement\) \{/);
  assert.match(css, /animation: volume-appear var\(--duration-slower\) var\(--ease-emphasized\)/);
  assert.match(css, /@supports \(animation-timeline: view\(\)\)[\s\S]*?animation: volume-rise auto var\(--ease-emphasized\)[\s\S]*?animation-range: entry 12% entry 88%/);
  assert.equal([...css.matchAll(/\banimation\s*:/g)].length, 2);
});

test('Volume diagrams have a flat base and a contrast-safe deploy face', () => {
  const geometry = css.match(/@supports \(transform-style: preserve-3d\) \{([\s\S]*?)\/\* 7\./)?.[1];
  assert.match(geometry ?? '', /transform-style: preserve-3d/);
  assert.match(geometry ?? '', /translateZ\(var\(--space-3\)\)/);
  assert.match(css, /\.documentation-step-deploy :is\(strong, small\) \{ color: var\(--e-on-mint\)/);
  assert.match(css, /\.lab-project-cover-frame \{ content-visibility: auto/);
});

test('Volume uses shared target and focus tokens and lets forced colors draw controls', () => {
  assert.match(css, /min-inline-size: var\(--target-min\);\s*min-block-size: var\(--target-min\)/);
  assert.match(css, /:focus-visible \{\s*outline: var\(--focus-ring-width\) solid var\(--e-focus\)/);
  assert.match(css, /@media \(forced-colors: active\)[\s\S]*?ButtonText/);
});

test('Selecting Volume quiets the shared header loops even after a mode switch', () => {
  const header = readFileSync(new URL('../src/components/PortfolioHeader.astro', import.meta.url), 'utf8');
  const mode = readFileSync(new URL('../src/components/SeriousModeToggle.astro', import.meta.url), 'utf8');
  assert.match(header, /if \(document\.documentElement\.dataset\.seriousMode === 'true'\) \{\s*video\.pause\(\)/);
  assert.match(header, /if \(isVolume\(\)\) animation\.pause\(\)/);
  assert.match(mode, /if \(mode === 'editorial' \|\| loops\.has/);
  assert.match(mode, /if \(current === 'editorial' \|\| reducedMotion\.matches\) \{\s*stopStrings\(\)/);
});

test('Volume keeps all mode targets in the narrow header and uses a static footer', () => {
  const footer = readFileSync(new URL('../src/components/PortfolioFooter.astro', import.meta.url), 'utf8');
  assert.match(css, /@media \(max-width: 380px\)[\s\S]*?\.serious-control \{\s*grid-column: 1 \/ -1/);
  assert.match(css, /@media \(forced-colors: active\)[\s\S]*?background-color: Canvas !important/);
  assert.match(footer, /editorial: \['rgba\([^']+\)'\]/);
  assert.match(footer, /const still = \(\) => reduce\.matches \|\| document\.documentElement\.dataset\.seriousMode === 'true'/);
});
