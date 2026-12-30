import test from 'node:test';
import assert from 'node:assert/strict';
import { scribeFrame, scatter, COPY, RELEASE, LAND, CYCLE, FLOOR_SHEETS, LINES } from '../scenes/writing-scribe/timeline.mjs';
test('the manuscript fills in order and is immediately swept, thrown, and replaced', () => {
  assert.equal(scribeFrame(0).ink,0);
  assert.equal(scribeFrame(COPY-.001).phase,'copy');
  assert.equal(scribeFrame(COPY).ink,LINES);
  assert.equal(scribeFrame(COPY).phase,'sweep');
  assert.equal(scribeFrame(RELEASE+.001).phase,'throw');
  assert.equal(scribeFrame(LAND+.001).phase,'replace');
  assert.equal(scribeFrame(LAND+.001).landed,1);
  assert.equal(scribeFrame(CYCLE+.001).phase,'copy');
  assert.equal(scribeFrame(CYCLE+.001).loop,1);
  let old=0;
  for(let t=0;t<COPY;t+=.013) {
    const value=scribeFrame(t).ink;assert.ok(value>=old-1e-8);old=value;
  }
});
test('floor scatter is deterministic and bounded, including after thousands of pages', () => {
  assert.equal(FLOOR_SHEETS,42);
  for(let i=0;i<2000;i++) {
    const slot=i%FLOOR_SHEETS,s=scatter(slot,i);
    assert.deepEqual(s,scatter(slot,i));assert.ok(s.x>=.125&&s.x<=.525);
    assert.ok(s.z>=.02&&s.z<=.56);
    assert.equal(scribeFrame(i*CYCLE+.1).landed,i);
  }
});
