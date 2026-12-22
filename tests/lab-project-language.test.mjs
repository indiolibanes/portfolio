// The RHEA and Praxis lab cards must read fully in English after the double-click / EN switch.
// A string without an entry in src/data/portfolio-en.json is silently left in Portuguese.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const lab = readFileSync(join(root, 'src/components/PortfolioLab.astro'), 'utf8');
const english = JSON.parse(readFileSync(join(root, 'src/data/portfolio-en.json'), 'utf8'));
const norm = (s) => s.trim().replace(/\s+/g, ' ').normalize('NFC');

// Names, acronyms and licences that read the same in both languages.
const same = new Set(['RHEA', 'Olympus', 'Íris', 'Scrinium', 'MEGA', 'PRAXIS', 'MCP', 'OAuth', 'Google Drive', 'Gemini', 'Claude', 'ChatGPT']);

function card(id) {
  const start = lab.indexOf(`id="${id}"`);
  assert.ok(start > 0, `card #${id} not found`);
  const open = lab.lastIndexOf('<article', start);
  return lab.slice(open, lab.indexOf('</article>', start));
}

function strings(html) {
  const out = new Set();
  for (const [, text] of html.matchAll(/>([^<>{}]+)</g)) {
    const t = norm(text);
    if (t) out.add(t);
  }
  for (const [, label] of html.matchAll(/\b(?:aria-label|alt|title)="([^"{}]+)"/g)) out.add(norm(label));
  return [...out];
}

for (const id of ['rhea', 'praxis']) {
  test(`#${id} card has an English entry for every translatable string`, () => {
    const missing = strings(card(id)).filter((t) => /\p{Ll}{3,}/u.test(t) && !same.has(t) && !Object.hasOwn(english, t));
    assert.deepEqual(missing, [], `Add these to src/data/portfolio-en.json:\n  ${missing.join('\n  ')}`);
  });
}

test('the Praxis card translations are not copies of the Portuguese', () => {
  for (const t of strings(card('praxis'))) {
    if (Object.hasOwn(english, t)) assert.notEqual(english[t], t, `untranslated entry: ${t}`);
  }
});
