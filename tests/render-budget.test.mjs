// Render budget of the Criativo page: it keeps its animated backgrounds, so these guard how they are
// drawn. Source-level regressions (no browser), the same style as performance-route-isolation.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const scenes = read('public/scripts/scenes.js');
const header = read('src/components/PortfolioHeader.astro');
const drawer = read('public/scripts/authorial-glass-drawer.js');
const emblems = read('src/components/SeriousModeToggle.astro');

// The body of `name = { ... }` scene objects, to look for layout reads inside draw().
const sceneBodies = () => [...scenes.matchAll(/\n  const (\w+) = \{\n([\s\S]*?)\n  \};\n/g)].map((m) => ({ name: m[1], body: m[2] }));

test('no scene reads layout inside draw() on every frame', () => {
  const offenders = sceneBodies()
    .filter(({ body }) => /draw\([\s\S]*getBoundingClientRect/.test(body))
    .filter(({ body }) => !/c\.st\.stage|measuredAt|c\.top/.test(body))
    .map(({ name }) => name);
  assert.deepEqual(offenders, [], 'scenes that read layout per frame: ' + offenders.join(', '));
  // collider and zoom follow the viewport through the cached position
  assert.match(scenes, /typeof c\.top === 'number'/);
  // the flipbook stage is measured at most every 1.5 s
  assert.match(scenes, /t - c\.st\.stage\.t > 1\.5/);
});

test('tall hosts paint a window around the viewport, not the whole section', () => {
  assert.match(scenes, /const tall = !c\.scene\.persistent && h > viewH\(\) \* 1\.7;/);
  assert.match(scenes, /c\.win = tall \? Math\.min\(h, Math\.ceil\(viewH\(\) \* 1\.5\)\) : 0;/);
  assert.match(scenes, /translate3d\(0,\$\{off\}px,0\)/);
  assert.match(scenes, /ctx\.setTransform\(c\.dpr, 0, 0, c\.dpr, 0, -c\.off \* c\.dpr\);/);
  assert.match(scenes, /tall \? 1 :/, 'tall hosts do not need retina resolution');
});

test('scene frame rate steps down under load or while the menu drawer is open, then recovers', () => {
  assert.match(scenes, /const navOpen = \(\) => root\.dataset\.navOpen === 'true';/);
  assert.match(scenes, /halfRate = navOpen\(\) \|\| \(halfRate \? rafGap > 0\.0215 : rafGap > 0\.029\);/);
  assert.match(scenes, /skip = halfRate && !skip;/);
  // scene clocks advance by elapsed time, so half rate never slows the animation down
  assert.match(scenes, /const dt = last \? Math\.min\(0\.1, \(now - last\) \/ 1000\) : 0\.016;/);
  assert.match(header, /document\.documentElement\.dataset\.navOpen = String\(open\);/);
});

test('mode emblem strings measure their width when resized, never inside the frame loop', () => {
  assert.doesNotMatch(emblems, /loopD\(s, s\.link\.getBoundingClientRect\(\)\.width\)/);
  assert.match(emblems, /loopD\(s, s\.width\)/);
  assert.match(emblems, /new ResizeObserver\(measureStrings\)/);
});

test('creative drawer opens quickly and animates nothing with a filter', () => {
  const total = (() => {
    const hops = Number(/const HOPS = (\d+);/.exec(drawer)[1]);
    const period = Number(/const HOP_PERIOD = (\d+);/.exec(drawer)[1]);
    const settle = Number(/const SETTLE_MS = (\d+);/.exec(drawer)[1]);
    return hops * period + 2 * settle;
  })();
  assert.ok(total <= 1300, `hop choreography is ${total} ms; it was 2500 ms and must stay at or under 1300 ms`);
  assert.doesNotMatch(header, /560ms cubic-bezier/, 'tile entrances stay at 300 ms');
  const frames = [...header.matchAll(/@keyframes el-[a-z]+ \{[^\n]*\}/g)].map((m) => m[0]);
  assert.ok(frames.length >= 6);
  assert.ok(frames.every((f) => !/filter:/.test(f)), 'no filter keyframes on the periodic-table tiles');
  assert.match(header, /Math\.random\(\) \* 180/, 'tile entrance stagger is at most 180 ms');
});

test('scroll position is cached for the per-frame path and layout is read only when measuring', () => {
  assert.match(scenes, /window\.addEventListener\('scroll', \(\) => \{ scrollNow = window\.scrollY; \}, \{ passive: true \}\);/);
  const place = /const place = \(c\) => \{[\s\S]*?\n  \};/.exec(scenes)[0];
  assert.doesNotMatch(place, /window\.scrollY|getBoundingClientRect/);
  const lamps = read('src/scripts/rhea-lamps.mjs');
  assert.match(lamps, /now - boxAt > 250/, 'rhea lamps re-read their rect at most 4 times a second');
});
