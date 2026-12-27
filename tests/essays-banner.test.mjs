import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { creativeAnchorHref } from '../src/creative-navigation.mjs';

const read = p => readFile(new URL('../' + p, import.meta.url), 'utf8');
const banner = await read('src/components/EssaysBanner.astro');
const lab = await read('src/components/PortfolioLab.astro');
const studio = await read('src/pages/studio.astro');
const helper = await read('src/essays-link.ts');

test('banner is mounted once, right after the Reflexão essay, and only for the creative track', () => {
  assert.match(lab, /import EssaysBanner from '\.\/EssaysBanner\.astro'/);
  assert.equal(lab.split('<EssaysBanner').length - 1, 1);
  assert.match(lab, /isCreativeLanding && projectNumbers\.has\('reflexao'\) && <EssaysBanner \/>/);
  assert.ok(lab.indexOf('<EssaysBanner') > lab.indexOf('id="reflexao"'));
  assert.doesNotMatch(studio, /EssaysBanner/);
});

test('the banner and the single Studio link use the Essays host and have English labels', () => {
  assert.match(banner, /import \{ essaysHref \} from '\.\.\/essays-link'/);
  assert.match(banner, /href=\{essaysHref\}/);
  assert.match(studio, /import \{ essaysHref \} from '\.\.\/essays-link'/);
  assert.match(helper, /PUBLIC_ESSAYS_URL \|\| 'https:\/\/parallaxis\.indiolibanes\.dev\/'/);
  assert.deepEqual(studio.match(/href=\{essaysHref\}/g), ['href={essaysHref}']);
  assert.doesNotMatch(studio, /https:\/\/horologiarius\.com/);
  const strings = banner.match(/data-locale-en="[^"]+"/g) ?? [];
  assert.equal(strings.length, 4);
});

test('banner is decorative-safe: no external requests, no scripts, sigils hidden from assistive tech', () => {
  assert.doesNotMatch(banner, /(?:src|href)="https?:\/\//);
  assert.doesNotMatch(banner, /<script/);
  assert.match(banner, /class="essays-banner__signs" aria-hidden="true"/);
  assert.match(banner, /data-serious-mode/);
  assert.match(banner, /prefers-reduced-motion: reduce/);
});

test('its anchors resolve to the creative Lab', () => {
  assert.equal(creativeAnchorHref('#ensaios'), '/creative/lab/#ensaios');
  assert.equal(creativeAnchorHref('#essays-banner-title'), '/creative/lab/#essays-banner-title');
});
