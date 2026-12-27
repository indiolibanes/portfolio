import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { onRequest } from '../functions/_middleware.js';

const call = url => onRequest({
  request: new Request(url),
  next: () => 'next',
  env: { ASSETS: { fetch: async asset => new Response('asset ' + new URL(asset).pathname) } },
});

test('the old home page serves the parked page', async () => {
  const response = await call('https://essays.indiolibanes.dev/');
  assert.equal(await response.text(), 'asset /parked/');
  assert.equal(response.headers.get('x-robots-tag'), 'noindex');
  const html = await readFile(new URL('../src/parked/index.html', import.meta.url), 'utf8');
  assert.match(html, /vender por uma fortuna/);
  assert.match(html, /href="https:\/\/parallaxis\.indiolibanes\.dev\/"/);
});

test('old links keep their path and query on the new host', async () => {
  const response = await call('https://essays.indiolibanes.dev/3-6-review/?a=1');
  assert.equal(response.status, 301);
  assert.equal(response.headers.get('location'), 'https://parallaxis.indiolibanes.dev/3-6-review/?a=1');
});

test('the parked files and other hosts are served as usual', async () => {
  assert.equal(await call('https://essays.indiolibanes.dev/parked/parked.js'), 'next');
  assert.equal(await call('https://parallaxis.indiolibanes.dev/'), 'next');
});
