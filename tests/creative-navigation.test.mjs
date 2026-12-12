import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  CREATIVE_HOME, CREATIVE_SECTIONS, creativeAnchorHref, creativeNeighbours, creativePageForPath,
  CREATIVE_PROJECT_ANCHORS, DOCUMENTATION_PROJECT_ANCHORS, DOCUMENTATION_SECTIONS, documentationModeAnchors,
} from '../src/creative-navigation.mjs';
const portfolioConfig = readFileSync(new URL('../src/config.ts', import.meta.url), 'utf8');

test('each editorial section has a distinct static route and the welcome stays at the root', () => {
  assert.deepEqual(CREATIVE_SECTIONS.map(({ id }) => id), ['sobre', 'lab', 'percurso', 'metodo', 'bastidores', 'musica', 'contato']);
  assert.equal(creativePageForPath('/'), CREATIVE_HOME);
  assert.equal(new Set(CREATIVE_SECTIONS.map(({ path }) => path)).size, CREATIVE_SECTIONS.length);
  for (const section of CREATIVE_SECTIONS) {
    assert.equal(creativePageForPath(section.path), section);
    assert.equal(creativePageForPath(section.path.slice(0, -1)), section);
    assert.ok(existsSync(new URL(`../src/pages${section.path.slice(0, -1)}.astro`, import.meta.url)));
  }
  assert.equal(creativePageForPath('/criativo/unknown/'), undefined);
});

test('section aliases and project anchors retain their target, including the cross-section project', () => {
  for (const [, id, track] of portfolioConfig.matchAll(/id: '([^']+)', track: '([^']+)'/g)) {
    const anchors = track === 'creative' ? CREATIVE_PROJECT_ANCHORS : DOCUMENTATION_PROJECT_ANCHORS;
    assert.ok(anchors[id]?.includes(id), id);
  }
  for (const anchor of ['voo-prismatico', 'rhea', 'praxis', 'praxis-title', 'reflexao', 'essay-title']) {
    assert.equal(creativeAnchorHref('#' + anchor), '/criativo/lab/#' + anchor);
  }
  // The documentation card has its own anchors, so the creative router never claims them.
  assert.equal(creativeAnchorHref('#praxis-fluxo'), undefined);
  assert.equal(creativeAnchorHref('#astrofisica'), '/criativo/percurso/#astrofisica');
  assert.equal(creativeAnchorHref('#projetos'), '/criativo/bastidores/#projetos');
  assert.equal(creativeAnchorHref('#curiosities-teaser-title'), '/criativo/bastidores/#curiosities-teaser-title');
  assert.equal(creativeAnchorHref('#unknown'), undefined);
});

test('previous and next include the welcome and follow editorial order without wrapping', () => {
  const sequence = [CREATIVE_HOME, ...CREATIVE_SECTIONS];
  sequence.forEach((section, i) => {
    const { previous, next } = creativeNeighbours(section.id);
    assert.equal(previous, sequence[i - 1]);
    assert.equal(next, sequence[i + 1]);
  });
  assert.equal(creativeNeighbours('unknown'), undefined);
});

test('music preserves the section and title in both profiles', () => {
  assert.deepEqual(DOCUMENTATION_SECTIONS.map(({ id }) => id), ['sobre', 'lab', 'percurso', 'metodo', 'bastidores', 'musica', 'contato']);
  assert.equal(creativeAnchorHref('#musica'), '/criativo/musica/#musica');
  assert.equal(creativeAnchorHref('#music-title'), '/criativo/musica/#music-title');
  assert.equal(documentationModeAnchors.musica, 'musica');
  assert.equal(documentationModeAnchors['music-title'], 'music-title');
  for (const { id } of DOCUMENTATION_SECTIONS) assert.equal(documentationModeAnchors[id], id);
});
