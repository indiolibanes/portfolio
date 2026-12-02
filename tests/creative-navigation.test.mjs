import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CREATIVE_SECTIONS, creativeAnchorHref, creativeNeighbours } from '../src/creative-navigation.mjs';

test('creative journey has one distinct route per existing section', () => {
  assert.deepEqual(CREATIVE_SECTIONS.map(({ id }) => id), ['sobre', 'lab', 'percurso', 'metodo', 'bastidores', 'musica', 'contato']);
  assert.equal(new Set(CREATIVE_SECTIONS.map(({ path }) => path)).size, CREATIVE_SECTIONS.length);
});

test('published section and project anchors retain their target', () => {
  assert.equal(creativeAnchorHref('#voo-prismatico'), '/criativo/lab/#voo-prismatico');
  assert.equal(creativeAnchorHref('#rhea'), '/criativo/lab/#rhea');
  assert.equal(creativeAnchorHref('#astrofisica'), '/criativo/percurso/#astrofisica');
  assert.equal(creativeAnchorHref('#projetos'), '/criativo/bastidores/#projetos');
  assert.equal(creativeAnchorHref('#unknown'), undefined);
});

test('previous and next follow the editorial order without wrapping', () => {
  assert.equal(creativeNeighbours('sobre').previous, undefined);
  assert.equal(creativeNeighbours('sobre').next.id, 'lab');
  assert.equal(creativeNeighbours('metodo').previous.id, 'percurso');
  assert.equal(creativeNeighbours('metodo').next.id, 'bastidores');
  assert.equal(creativeNeighbours('contato').next, undefined);
  assert.equal(creativeNeighbours('unknown'), undefined);
});
