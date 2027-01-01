import assert from 'node:assert/strict';
import test from 'node:test';
import { onRequest } from '../functions/_middleware.js';

const call = url => onRequest({ request: new Request(url), next: () => 'next' });

test('the old home permanently redirects to the new home, including query parameters', async () => {
  for (const query of ['', '?lang=en']) {
    const response = await call('https://essays.indiolibanes.dev/' + query);
    assert.equal(response.status, 301);
    assert.equal(response.headers.get('location'), 'https://parallaxis.indiolibanes.dev/' + query);
  }
});
test('old article links keep their path and query on the new host', async () => {
  const response = await call('https://essays.indiolibanes.dev/3-6-review/?a=1');
  assert.equal(response.status, 301);
  assert.equal(response.headers.get('location'), 'https://parallaxis.indiolibanes.dev/3-6-review/?a=1');
});
test('the canonical host is served as usual and cannot loop', async () => {
  assert.equal(await call('https://parallaxis.indiolibanes.dev/'), 'next');
});
