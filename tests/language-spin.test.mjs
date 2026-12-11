// The language switch spins letters only inside the RHEA and Praxis lab cards.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'src/scripts/portfolio-language-particles.mjs'), 'utf8');

test('spin is limited to the RHEA and Praxis lab cards', () => {
  assert.match(src, /const SPIN_CARDS = new Set\(\['rhea', 'praxis'\]\);/);
  assert.match(src, /host\.closest\('\.lab-project-card'\)\?\.id/);
});

test('spinning letters rotate about their own centre and the rest are drawn as before', () => {
  assert.match(src, /context\.rotate\(point\.spin \* amount\)/);
  assert.match(src, /context\.translate\(cx \+ point\.half, cy\)/);
  assert.match(src, /context\.fillText\(point\.glyph, cx, cy\);/, 'non-spinning letters keep their original draw call');
});
