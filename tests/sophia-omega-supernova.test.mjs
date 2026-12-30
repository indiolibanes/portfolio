import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { R3, sampleImmersiveR3At } from '../src/scripts/sophia-immersive-r3-timeline.mjs';

test('countdown holds zero briefly while the release and lift take place', () => {
  assert.equal(sampleImmersiveR3At(R3.countdown - .001).countdownDigit, null);
  assert.equal(sampleImmersiveR3At(R3.countdown).countdownDigit, 5);
  assert.equal(sampleImmersiveR3At(R3.launch).countdownDigit, 0);
  const lifting = sampleImmersiveR3At(R3.launch + .319);
  assert.equal(lifting.countdownDigit, 0);
  assert.ok(lifting.release > 0 && lifting.height > 0);
  assert.equal(sampleImmersiveR3At(R3.launch + .32).countdownDigit, null);
});
test('Omega is a distinct navigational portal and keeps the other three reading modes', async () => {
  const component = await readFile('src/components/SeriousModeToggle.astro', 'utf8');
  assert.match(component, /const showOmega = landing\.documentation \|\| isCreativeLanding;/);
  assert.match(component, /const modes = \['documentation', 'editorial', 'authorial'\];/);
  assert.match(component, /data-omega-portal/);
  assert.match(component, /href="\/immersive\/"/);
  assert.doesNotMatch(component, /serious-omega-caption|\[EXPERIMENTAL\]/);
  assert.match(component, /aria-label="Ω — Modo Imersivo Experimental/);
  assert.match(component, /omega-core-supernova/);
  assert.match(component, /if \(reducedMotion\.matches \|\| !omegaTransition\) return/);
  const header = await readFile('src/components/PortfolioHeader.astro', 'utf8');
  assert.match(header, /<SeriousModeToggle \/>/);
});
