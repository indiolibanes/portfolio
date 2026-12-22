import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..', 'public', 'olympus');
const routes = ['about', 'privacy', 'terms'];
const read = route => readFileSync(resolve(root, route, 'index.html'), 'utf8');
for (const route of routes) {
  test(`Olympus ${route}: public standalone page, correct brand and legal navigation`, () => {
    const html = read(route);
    assert.match(html, /<html lang="pt-BR">/);
    assert.equal((html.match(/<h1\b/g) ?? []).length, 1);
    assert.ok(html.includes(`rel="canonical" href="https://indiolibanes.dev/olympus/${route}/"`));
    assert.ok(html.includes('Olympus by Horologiarius'));
    assert.ok(html.includes('href="/olympus/information.css"'));
    assert.ok(existsSync(resolve(root, 'information.css')));
    for (const page of routes) assert.ok(html.includes(`href="/olympus/${page}/"`));
    assert.ok(html.includes('href="mailto:contact@indiolibanes.dev"'));
    assert.doesNotMatch(html, /<(?:script|iframe|form)\b|\s(?:src|action)="https?:/i);
    assert.doesNotMatch(html, /private\.horologiarius\.com|horologiarius-private\.pages\.dev/i);
  });
}
test('Existing rehearsal root remains distinct; Google disclosure covers scope and controls', () => {
  assert.ok(!existsSync(resolve(root, 'index.html')));
  const home = read('about');
  const privacy = read('privacy');
  const terms = read('terms');
  assert.match(home, /drive\.file/);
  assert.match(home, /acesso protegido/i);
  assert.match(privacy, /https:\/\/www\.googleapis\.com\/auth\/drive\.file/);
  assert.match(privacy, /Limited Use/);
  assert.match(privacy, /https:\/\/myaccount\.google\.com\/connections/);
  assert.match(privacy, /refresh tokens do Scrinium/);
  assert.match(privacy, /eliminação/);
  assert.match(terms, /homologação/);
});
