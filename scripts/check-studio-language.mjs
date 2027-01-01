#!/usr/bin/env node
// Every visible Portuguese string on the built Studio page must switch to English.
// The language button translates a text node either through its parent's
// data-locale-en (when the text is the parent's only child) or through
// src/data/portfolio-en.json. Anything else silently stays in Portuguese.
//
//   node scripts/check-studio-language.mjs   (after astro build)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const root = new URL('..', import.meta.url);
const html = readFileSync(new URL('dist/studio/index.html', root), 'utf8');
const english = JSON.parse(readFileSync(new URL('src/data/portfolio-en.json', root), 'utf8'));
const norm = (s) =>
  s
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .trim()
    .replace(/\s+/g, ' ')
    .normalize('NFC');
// Names, handles and words that read the same in both languages.
const same = new Set([
  'Kauê Alencar',
  'RHEA',
  'Olympus',
  'ChatGPT',
  'Claude',
  'Gemini',
  'Praxis',
  'PDF',
  'Sophia',
  'WhatsApp',
  'LinkedIn',
  'Three.js',
  'Astro',
  'Git',
  'Cloudflare Pages',
  'Obsidian',
  'MCP',
  'The Big Picture',
  'Astrophysics Application',
  'Sophia in Somnium',
  'Tecnologia NIR',
  'Currículo.pdf',
  'Projeto.pdf',
  'Awari',
  'SENAI',
  'MPF/RO',
  'Volume',
  'EN — Read in English',
]);
const untranslatable = (copy) => same.has(copy) || /^\S+@\S+$/.test(copy);

const body = html.slice(html.indexOf('<body'), html.lastIndexOf('</body>')).replace(/<!--[^]*?-->/g, '');
// Minimal tokenizer: track open elements so we know a text node's parent and context.
const stack = [];
const missing = new Set();
const skipTags = new Set(['script', 'style', 'svg', 'noscript', 'code']);
const voidTags = new Set(['img', 'br', 'hr', 'input', 'meta', 'link', 'source', 'wbr', 'use', 'path']);
const attr = (tag, name) => tag.match(new RegExp('\\s' + name + '="([^"]*)"'))?.[1];
let index = 0;
for (const match of body.matchAll(/<(\/?)([a-zA-Z][\w-]*)([^>]*?)(\/?)>|([^<]+)/g)) {
  const [, closing, rawName, attrs, selfClosing, text] = match;
  index++;
  if (text !== undefined) {
    const parent = stack.at(-1);
    if (!parent || parent.skip) continue;
    const copy = norm(text);
    if (!copy || !/\p{Ll}{3,}/u.test(copy) || untranslatable(copy)) continue;
    parent.children++;
    parent.texts.push(copy);
    continue;
  }
  const name = rawName.toLowerCase();
  if (closing) {
    while (stack.length) {
      const element = stack.pop();
      // An override only applies when the text is the element's only child node.
      for (const copy of element.texts) {
        const override = element.override && element.children === 1 && element.elements === 0;
        if (!element.skip && !override && !Object.hasOwn(english, copy)) missing.add(copy);
      }
      if (element.name === name) break;
    }
    continue;
  }
  const parent = stack.at(-1);
  if (parent) parent.elements++;
  if (voidTags.has(name) || selfClosing) continue;
  const lang = attr(attrs, 'lang');
  stack.push({
    name,
    skip:
      Boolean(parent?.skip) ||
      skipTags.has(name) ||
      (lang !== undefined && !/^pt/i.test(lang)) ||
      / data-locale-static/.test(attrs),
    override: attr(attrs, 'data-locale-en') !== undefined,
    children: 0,
    elements: 0,
    texts: [],
  });
}
for (const [, value] of body.matchAll(/\s(?:aria-label|alt|title)="([^"]+)"/g)) {
  const copy = norm(value);
  if (/\p{Ll}{3,}/u.test(copy) && !untranslatable(copy) && !Object.hasOwn(english, copy)) missing.add(copy);
}
assert.deepEqual(
  [...missing],
  [],
  'Studio strings without an English version (add data-locale-en or an entry in src/data/portfolio-en.json)',
);
console.log('Studio language: every visible string has an English version.');
