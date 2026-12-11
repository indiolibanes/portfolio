// The RHEA and Praxis lab scenes carry two layers: the cosmic microwave background (CMB) and words that
// condense from sub-particles into solid letters and dissolve again. Guard how they are wired and drawn.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const scenes = readFileSync(join(root, 'public/scripts/scenes.js'), 'utf8');
const layers = scenes.slice(scenes.indexOf('// Camadas de RHEA e Praxis'), scenes.indexOf('// RHEA — três fontes'));
const sceneBody = (name) => new RegExp(`const ${name} = \\{[\\s\\S]*?\\n  \\};`).exec(scenes)[0];
const num = (re, src = scenes) => Number(re.exec(src)[1]);

test('both scenes draw the CMB and the word layer', () => {
  assert.ok(layers.length > 1000, 'layer block not found');
  for (const [name, key] of [['rhea', 'rhea'], ['praxis', 'praxis']]) {
    const body = sceneBody(name);
    assert.match(body, /cmbInit\(c, \d+,/, `${name}: CMB is initialised in init()`);
    assert.match(body, new RegExp(`cmbDraw\\(c, '${key}', t\\)`), `${name}: CMB is drawn`);
    assert.match(body, new RegExp(`wordsDraw\\(c, '${key}', t, -?[\\d.]+\\)`), `${name}: words are drawn`);
  }
});

test('the layers are closed functions of time: no randomness, layout reads or per-pixel allocation', () => {
  assert.doesNotMatch(layers, /Math\.random|getBoundingClientRect|performance\.now/);
  const cmb = /const cmbDraw = [\s\S]*?\n  \};/.exec(layers)[0];
  const pixels = cmb.slice(cmb.indexOf('for (let p = 0; p < m.n; p++)'), cmb.indexOf('m.octx.putImageData'));
  assert.ok(pixels.length > 200, 'per-pixel loop not found');
  assert.doesNotMatch(pixels, /const \[|\.map\(|=\s*\[/, 'no array allocated per pixel');
  assert.match(cmb, /Math\.abs\(t - m\.at\) > 0\.09/, 'the field is recomputed at about 11 Hz, not every frame');
});

test('words exist in Portuguese and English with the same count', () => {
  for (const key of ['rhea', 'praxis']) {
    const set = new RegExp(`${key}: \\{ 'pt-BR': \\[([^\\]]+)\\], en: \\[([^\\]]+)\\] \\}`).exec(layers);
    assert.ok(set, `${key} word set`);
    const [pt, en] = [set[1], set[2]].map((s) => s.split(',').length);
    assert.equal(pt, en);
    assert.ok(pt >= 3);
  }
  assert.match(layers, /\/\^en\/i\.test\(root\.lang\)/, 'the word follows the page language');
});

test('the reduced-motion frame of each scene lands on a solid word', () => {
  const period = num(/const WORD_PERIOD = ([\d.]+);/, layers);
  const cond = num(/const W_COND = ([\d.]+);/, layers);
  const solid = num(/const W_SOLID = ([\d.]+);/, layers);
  for (const key of ['rhea', 'praxis']) {
    const still = num(/still: ([\d.]+),/, sceneBody(key));
    const shift = num(new RegExp(`wordsDraw\\(c, '${key}', t, (-?[\\d.]+)\\)`), sceneBody(key));
    const ph = (((still + shift) % period) + period) % period;
    assert.ok(ph > cond + 0.3 && ph < cond + solid - 0.3, `${key}: still frame at phase ${ph.toFixed(2)} s is not in the solid window`);
  }
});

test('both palettes and word inks are defined for each scene', () => {
  for (const key of ['rhea', 'praxis']) {
    assert.match(layers, new RegExp(`${key}: \\{ cold: \\[`));
    assert.match(layers, new RegExp(`${key}: \\{ dust: '`));
  }
});

test('default letter animation grows from an atomic cluster to macroscopic letters', () => {
  assert.match(layers, /const ATOM_SPREAD = 0\.1;/);
  assert.match(layers, /s\[k\] \* ATOM_SPREAD/);
  assert.match(layers, /size = 0\.8 \+ 1\.2 \* ui;/);
  assert.match(layers, /ctx\.fillRect\(x - size \/ 2, y - size \/ 2, size, size\);/);
});

test('the CMB background is still drawn in both cards', () => {
  assert.match(sceneBody('rhea'), /cmbDraw\(c, 'rhea', t\)/);
  assert.match(sceneBody('praxis'), /cmbDraw\(c, 'praxis', t\)/);
});

