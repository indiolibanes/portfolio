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

test('Volume planes share one neutral mineral base and carry section hue on edges', () => {
  assert.match(css, /--e-mineral:\s*linear-gradient\(var\(--e-light-angle\)/);
  assert.match(css, /--tone-edge:\s*color-mix\(in srgb, var\(--hue\)/);
  const level1 = css.match(/\.lab-project-card, \.github-feature\) \{([\s\S]*?)\n\}/)?.[1] ?? '';
  assert.match(level1, /background: var\(--e-mineral\) !important/);
  assert.match(level1, /var\(--tone-edge\)/);
  assert.doesNotMatch(level1, /var\(--tone-bg/);
  // One light for the whole page: no per-section light angle.
  assert.equal([...css.matchAll(/--e-light-angle\s*:/g)].length, 1);
});

test('Method sheets lap in reading order and cast onto the next sheet', () => {
  const z = [1, 2, 3, 4].map(n => css.match(new RegExp(`\\.method-steps li:nth-child\\(${n}\\) \\{ z-index: (\\d+); \\}`))?.[1]);
  assert.deepEqual(z, ['4', '3', '2', '1']);
  assert.match(css, /\.method-steps li \{\s*--lap: var\(--space-3\);/);
  assert.match(css, /li:nth-child\(even\) \{\s*margin-inline-start: calc\(-1 \* var\(--lap\)\);/);
  assert.match(css, /li:nth-child\(n\+3\) \{\s*margin-block-start: calc\(-1 \* var\(--lap\)\);/);
  // Narrow screens stack the sheets in one column and keep the lap vertical.
  assert.match(css, /@media \(max-width: 640px\) \{[\s\S]*?li:nth-child\(n\+2\) \{\s*margin-block-start: calc\(-1 \* var\(--lap\)\)/);
  // Text stays out of the lap.
  assert.match(css, /padding-inline-start: calc\(var\(--space-5\) \+ var\(--lap\)\) !important/);
  assert.doesNotMatch(css.match(/\.method-steps li \{[\s\S]*?\n\}/)?.[0] ?? '', /transform/);
});

test('The NIR measurement step stands proud in every profile, and motion only adds depth', () => {
  const staticRule = css.match(/\.cf-step\.is-measure \{([\s\S]*?)\n\}/)?.[1] ?? '';
  assert.match(staticRule, /var\(--space-2\) var\(--space-2\) 0/);
  assert.doesNotMatch(staticRule, /transform/);
  const gated = css.match(/@supports \(transform-style: preserve-3d\) \{([\s\S]*?)\/\* 7\./)?.[1] ?? '';
  assert.match(gated, /\.cf-step\.is-measure \{ transform: translateZ\(var\(--space-3\)\); \}/);
});

test('Sobre columns share a start line and the prism sits in a lit-lip well', () => {
  assert.match(css, /\.hero > \.hero-intro \{[^}]*padding: 0 !important;[^}]*justify-content: flex-start !important;/);
  assert.match(css, /\.hero > \.hero-statement \{ align-self: start; padding-block-start: 0 !important; \}/);
  assert.match(css, /\.hero-cover-art \{\s*position: relative;\s*box-shadow: 1px 1px 0 var\(--tone-rim\)/);
  assert.match(css, /\.hero-cover-art::after \{[\s\S]*?inset -1px -1px 0 var\(--e-rim\)/);
});

test('Planes keep a real border where shadows are not drawn or are not enough', () => {
  const contrast = css.match(/@media \(prefers-contrast: more\) \{\s*html\[data-serious-mode='true'\] body \.portfolio-main :is\([^{]*\{([^}]*)\}/)?.[1] ?? '';
  assert.match(contrast, /border: 1px solid var\(--e-line\) !important/);
  const forced = css.match(/@media \(forced-colors: active\) \{\s*html\[data-serious-mode='true'\] body \.portfolio-main :is\([\s\S]*?\n\}\n/)?.[0] ?? '';
  assert.match(forced, /border: 1px solid CanvasText !important/);
  assert.match(forced, /\.cf-step\.is-measure \{ border: 3px solid Highlight !important; \}/);
  assert.match(forced, /\.method-steps li \{ --lap: 0px; \}/);
});

test('The status chip keeps its dot apart from the label', () => {
  assert.match(css, /\.lab-project-status \{\s*display: inline-flex;\s*align-items: center;\s*gap: var\(--space-2\);/);
});
