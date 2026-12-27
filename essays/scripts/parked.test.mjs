import assert from 'node:assert/strict';
import test from 'node:test';
import { onRequest } from '../functions/_middleware.js';

const call = url => onRequest({ request: new Request(url), next: () => 'next' });

test('the old home page shows the joke and links to Parallaxis', async () => {
  const response = call('https://essays.indiolibanes.dev/');
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /vender por uma fortuna/);
  assert.match(html, /href="https:\/\/parallaxis\.indiolibanes\.dev\/"/);
});

test('old links keep their path and query on the new host', () => {
  const response = call('https://essays.indiolibanes.dev/3-6-review/?a=1');
  assert.equal(response.status, 301);
  assert.equal(response.headers.get('location'), 'https://parallaxis.indiolibanes.dev/3-6-review/?a=1');
});

test('other hosts are served as usual', () => {
  assert.equal(call('https://parallaxis.indiolibanes.dev/'), 'next');
});
