import assert from 'node:assert/strict';
import {access, readFile} from 'node:fs/promises';

const root = await readFile('src/pages/experiments/index.astro','utf8');
const music = await readFile('src/components/MusicShelf.astro','utf8');
const redirects = await readFile('public/_redirects','utf8');

assert.match(root,/data-hsin-stage/);
assert.match(root,/mountHsinStage/);
assert.match(root,/The Moon Fox · V2\.0\.1/);
assert.match(root,/href=\{creativeAnchorHref\('musica'\)\}/);
assert.doesNotMatch(music,/href="\/experiments\//);
assert.doesNotMatch(music,/\/experiments\/hsin\//);

for (const removed of [
  'src/pages/experiments/hsin/index.astro',
  'src/pages/experiments/hsin-lab/index.astro',
  'src/scripts/experimental-stage.ts',
  'src/styles/experimental-stage.css',
  'src/scripts/hsin-local-lab.ts',
  'src/styles/hsin-local-lab.css',
  'src/layouts/HsinPresentationLayout.astro',
  'src/scripts/hsin-presentation-mode.mjs',
  'tests/hsin-clean-presentation.test.mjs',
  'tests/hsin-palette.test.mjs',
]) {
  await assert.rejects(access(removed), undefined, removed + ' must stay removed');
}

assert.match(redirects,/\/experiments\/hsin\/\*\s+\/experiments\/\s+301/);
assert.match(redirects,/\/experiments\/hsin-lab\/\*\s+\/experiments\/\s+301/);

console.log('Experimentos canonical route: Hsin V2.0.1 at /experiments/, legacy stage/lab removed PASS');
