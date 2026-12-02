// Portfolio R1: source-level regression of the 2D scene runtime's route boundary.
// This is NOT a browser/network performance benchmark.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const head = read('src/components/BaseHead.astro');
const home = read('src/components/PortfolioHero.astro');
const lab = read('src/components/PortfolioLab.astro');

assert.match(head, /\{landing\.hasScenes && <script is:inline src="\/scripts\/scenes\.js\?v=project-scenes" defer><\/script>\}/);
assert.equal((head.match(/src="\/scripts\/scenes\.js\?v=project-scenes"/g) || []).length, 1);
assert.doesNotMatch(home, /data-scene="/);
assert.match(lab, /data-scene="/);

for (const path of ['src/pages/curiosidades.astro', 'src/pages/sophia.astro', 'src/pages/404.astro']) {
  assert.doesNotMatch(read(path), /data-scene="/, `${path} now needs a scene runtime audit`);
}

console.log('PASS: landing-only Canvas 2D runtime, no scene markers on other known public routes.');
