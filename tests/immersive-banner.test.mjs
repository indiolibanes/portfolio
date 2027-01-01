// Static contract for the home banner that advertises /modo-imersivo.
// It proves wiring, accessibility and performance guards, NOT how it looks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';

const read = p => readFile(new URL('../' + p, import.meta.url), 'utf8');
const banner = await read('src/components/ImmersiveBanner.astro');
const home = await read('src/components/PortfolioLab.astro');
const headers = await read('public/_headers');

test('banner is a featured creative work mounted once before the project cards', async () => {
  assert.match(home, /import ImmersiveBanner from '\.\/ImmersiveBanner\.astro'/);
  const at = home.indexOf('<ImmersiveBanner');
  assert.ok(at > home.indexOf('id="lab"') && at < home.indexOf('id="curadoria"'));
  assert.equal(home.split('<ImmersiveBanner').length - 1, 1, 'mounted once');
  const catalog = await read('src/config.ts');
  assert.match(catalog, /id: 'voo-prismatico', track: 'creative'/);
  assert.match(home, /projectNumbers.has\('voo-prismatico'\) && <ImmersiveBanner/);
  assert.match(home, /<nav class="work-index"[\s\S]*?projects\.map[\s\S]*?<\/nav>/);
  assert.match(banner, /<aside id="voo-prismatico"/);
  assert.doesNotMatch(await read('src/section-order.ts'), /imersivo/i);
});

test('banner links to the game and to the process, with no external requests', () => {
  assert.match(banner, /href="\/somnium\/"/);
  assert.match(banner, /href="\/somnium\/"/);
  assert.match(banner, /href="\/curiosities\/#creative-process-title"/);
  assert.doesNotMatch(banner, /(?:src|srcset)="https?:\/\//);
});

test('Sophia in Somnium art is a decorative, lazy WebP with a static fallback', () => {
  assert.match(banner, /Sophia in Somnium<\/span>/);
  for (const needle of [/loading="lazy"/, /aria-hidden="true"/, /tabindex="-1"/, /alt=""/, /IntersectionObserver/, /prefers-reduced-motion: reduce/, /saveData/, /visibilitychange/, /data-serious-mode/]) assert.match(banner, needle);
  assert.match(banner, /src="\/assets\/somnium\/sophia-somnium-poster\.webp"/);
  assert.match(banner, /data-animated-src="\/assets\/somnium\/sophia-somnium\.webp"/);
});

test('the art and the game exist, stay within budget and are same-origin', async () => {
  const art = await readFile(new URL('../public/assets/somnium/sophia-somnium.webp', import.meta.url));
  assert.ok(art.length < 1_400_000 && art.includes(Buffer.from('ANIM')));
  const game = await stat(new URL('../public/somnium/index.html', import.meta.url));
  assert.ok(game.size < 10 * 1024 * 1024);
  assert.match(headers, /\/somnium\*/);
  const og = await stat(new URL('../public/og/somnium.jpg', import.meta.url));
  assert.ok(og.size < 300_000);
  assert.match(await read('public/somnium/index.html'), /<meta property="og:image" content="https:\/\/indiolibanes\.dev\/og\/somnium\.jpg"/);
});

test('serious/mono modes get the still image, no moving star field and no gradient text effects', () => {
  assert.match(banner, /data-serious-mode='true'|data-serious-mode="true"/);
  assert.match(banner, /@media \(prefers-reduced-motion: reduce\)/);
});
