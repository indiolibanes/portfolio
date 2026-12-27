import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { parseSource } from '../src/content.js';
import { articlePath } from '../src/config.js';
import { renderMarkdown } from '../src/markdown.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const base = `---
title: Research & notes
slug: research-notes
description: A test fixture for published output.
author: Fixture
published: 2026-12-13
tags: [test]
draft: false
language: en
---
`;

test('front matter requires explicit types, a stable slug and a valid date', () => {
  const parse = (text: string) => parseSource('research-notes.md', text + '\nContent');
  assert.equal(parse(base).category, undefined);
  for (const [from, to] of [
    ['2026-12-13', '2026-02-30'], ['false', '"false"'], ['research-notes', 'Research Notes'],
    ['language: en', 'language: fr'], ['language: en', 'language: en\nunknown: true'],
    ['language: en', 'language: en\nupdated: 2026-12-12'],
    ['language: en', 'language: en\ncanonical: http://example.org/'],
    ['language: en', 'language: en\ncanonical: https://example.org/?x=1'],
    ['language: en', 'language: en\ncover: {src: "/media/notes.png", alt: "", width: 2, height: 1}'],
  ]) assert.throws(() => parse(base.replace(from, to)), /research-notes\.md/);
});

test('Markdown retains structures and footnote links while dropping unsupported embedded markup', async () => {
  const raw = base + [
    '## Étude', '## Étude', '## Étude-2', '', '> Quotation[^n]', '',
    '| A | B |', '| - | - |', '| 1 | 2 |', '', '```js', 'const visible = 1;', '```', '',
    '$x=1$', '', '![Diagram](/media/diagram.png)', '',
    '<script>ignored()</script>', '', '[Invalid](javascript:ignored)', '', '[^n]: Footnote.',
  ].join('\n');
  const result = await renderMarkdown(parseSource('research-notes.md', raw));
  assert.deepEqual(result.headings.map(heading => heading.id), ['sec-etude', 'sec-etude-2', 'sec-etude-2-2']);
  for (const item of ['<blockquote>', '<table>', '<pre>', '<math', 'id="note-fn-n"', 'href="#note-fn-n"', 'href="#note-fnref-n"']) {
    assert.ok(result.html.includes(item), item);
  }
  assert.doesNotMatch(result.html, /<script|javascript:|ignored\(\)/i);
  assert.deepEqual([...result.assets], ['diagram.png']);
  await assert.rejects(renderMarkdown(parseSource('research-notes.md', base + '![](https://example.org/image.png)')), /Images require/);
  await assert.rejects(renderMarkdown(parseSource('research-notes.md', base + '![External](https://example.org/image.png)')), /Images must point/);
});

test('production, review and draft builds have distinct publication boundaries', async () => {
  const temp = await mkdtemp(join(tmpdir(), 'essays-test-'));
  const content = join(temp, 'content');
  const read = (output: string, path: string) => readFile(join(temp, output, path), 'utf8');
  const run = (mode: string) => execFileSync(process.execPath, ['--import', 'tsx', 'src/build.ts', mode], {
    cwd: temp, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
  });
  try {
    await mkdir(content);
    await cp(join(root, 'src'), join(temp, 'src'), { recursive: true });
    await cp(join(root, 'fixtures'), join(temp, 'fixtures'), { recursive: true });
    await cp(join(root, 'package.json'), join(temp, 'package.json'));
    await cp(join(root, 'tsconfig.json'), join(temp, 'tsconfig.json'));
    await symlink(join(root, 'node_modules'), join(temp, 'node_modules'), 'dir');
    await writeFile(join(content, 'research-notes.md'), base.replace('language: en', 'language: en\ntranslation: nota') + 'Published.');
    await writeFile(join(content, 'nota.md'), base.replace('research-notes', 'nota')
      .replace('language: en', 'language: pt-BR\ntranslation: research-notes') + 'Publicado.');
    await writeFile(join(content, 'reference.md'), base.replace('research-notes', 'reference')
      .replace('language: en', 'language: en\ncanonical: https://example.org/original/') + 'Reference.');
    await writeFile(join(content, 'private-draft.md'), base.replace('research-notes', 'private-draft')
      .replace('draft: false', 'draft: true') + 'Hidden marker.');

    run('production');
    assert.match(await read('dist', '_redirects'), /\/textos\/entre-a-sombra-e-a-formula-wuthering-waves-3-6\/ \/3-6-review\/ 301/);
    const index = await read('dist', 'index.html');
    const article = await read('dist', 'textos/research-notes/index.html');
    const feed = await read('dist', 'rss.xml');
    const map = await read('dist', 'sitemap.xml');
    for (const output of [index, article, feed, map]) assert.doesNotMatch(output, /private-draft|Hidden marker|demo-nota/);
    assert.match(article, /<html lang="en">/);
    assert.match(article, /hrefLang="pt-BR" href="https:\/\/parallaxis\.indiolibanes\.dev\/textos\/nota\/"/i);
    assert.match(article, /"@type":"BlogPosting"/);
    assert.match(feed, /Research &amp; notes/);
    assert.match(map, /textos\/research-notes\//);
    // Both indexes exist, point at each other and lead with their own language.
    assert.match(index, /data-translation="true" href="\/en\/"/);
    const english = await read('dist', 'en/index.html');
    assert.match(english, /<html lang="en">/);
    assert.match(english, /data-translation="true" href="\/"/);
    assert.match(english, /<h3><a href="\/textos\/research-notes\/">/);
    assert.match(article, /class="masthead-name" href="\/en\/"/);
    assert.match(map, /parallaxis\.indiolibanes\.dev\/en\/</);
    assert.doesNotMatch(map, /textos\/reference\//);
    assert.match(await read('dist', 'textos/reference/index.html'), /rel="canonical" href="https:\/\/example\.org\/original\/"/);
    assert.deepEqual((await readdir(join(temp, 'dist/textos'))).sort(), ['nota', 'reference', 'research-notes']);

    await writeFile(join(content, 'research-notes.md'), base.replace('Research & notes', 'Edited title')
      .replace('language: en', 'language: en\ntranslation: nota\nupdated: 2026-12-16') + 'Edited content.');
    run('production');
    assert.match(await read('dist', 'textos/research-notes/index.html'), /Edited title.*updated/i);
    assert.match(await read('dist', 'sitemap.xml'), /textos\/research-notes\/<\/loc><lastmod>2026-12-16/);

    run('preview');
    assert.match(await read('preview-dist', 'index.html'), /demo-nota-de-leitura/);
    assert.match(await read('preview-dist', 'robots.txt'), /Disallow: \//);
    assert.match(await read('preview-dist', '_headers'), /Cache-Control: no-store/);
    assert.doesNotMatch(await read('preview-dist', 'index.html'), /private-draft|demo-rascunho/);
    await assert.rejects(read('preview-dist', 'rss.xml'), { code: 'ENOENT' });
    await assert.rejects(read('preview-dist', 'sitemap.xml'), { code: 'ENOENT' });

    run('drafts');
    assert.match(await read('draft-dist', 'textos/private-draft/index.html'), /Hidden marker/);
    assert.match(await read('draft-dist', 'index.html'), /demo-rascunho/);
    assert.doesNotMatch(await read('dist', 'index.html'), /private-draft|demo-rascunho/);
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
});

test('the bilingual review uses short public URLs', () => {
  assert.equal(articlePath('entre-a-sombra-e-a-formula-wuthering-waves-3-6'), '/3-6-review/');
  assert.equal(articlePath('review-3-6-en'), '/3-6-review-en/');
  assert.equal(articlePath('another-article'), '/textos/another-article/');
});

test('an italic opening line becomes a notice and the next paragraph the lede', async () => {
  const render = async (body: string) => (await renderMarkdown(parseSource('research-notes.md', base + body))).html;
  const withNotice = await render('*Spoiler warning: details follow.*\n\nThe essay begins.\n\nSecond paragraph.');
  assert.match(withNotice, /<p class="notice"><em>Spoiler warning/);
  assert.match(withNotice, /<p class="lede">The essay begins\./);
  assert.equal((withNotice.match(/class="lede"/g) ?? []).length, 1);
  const plain = await render('It begins *here* with emphasis.\n\nSecond.');
  assert.match(plain, /<p class="lede">It begins/);
  assert.doesNotMatch(plain, /notice/);
  const heading = await render('## Start\n\nBody.');
  assert.doesNotMatch(heading, /lede|notice/);
});

test('a translation is not offered as the newer or older article', async () => {
  const temp = await mkdtemp(join(tmpdir(), 'essays-neighbours-'));
  const run = () => execFileSync(process.execPath, ['--import', 'tsx', 'src/build.ts', 'production'], {
    cwd: temp, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
  });
  try {
    await mkdir(join(temp, 'content'));
    await cp(join(root, 'src'), join(temp, 'src'), { recursive: true });
    await cp(join(root, 'fixtures'), join(temp, 'fixtures'), { recursive: true });
    await cp(join(root, 'package.json'), join(temp, 'package.json'));
    await cp(join(root, 'tsconfig.json'), join(temp, 'tsconfig.json'));
    await symlink(join(root, 'node_modules'), join(temp, 'node_modules'), 'dir');
    const file = (slug: string, language: string, published: string, extra = '') => base
      .replace('research-notes', slug).replace('language: en', `language: ${language}${extra}`)
      .replace('2026-12-13', published) + 'Text.';
    await writeFile(join(temp, 'content', 'pair-en.md'), file('pair-en', 'en', '2026-12-20', '\ntranslation: pair-pt'));
    await writeFile(join(temp, 'content', 'pair-pt.md'), file('pair-pt', 'pt-BR', '2026-12-20', '\ntranslation: pair-en'));
    await writeFile(join(temp, 'content', 'solo.md'), file('solo', 'en', '2026-12-10'));
    run();
    const page = await readFile(join(temp, 'dist/textos/pair-pt/index.html'), 'utf8');
    const nav = /<nav class="article-nav"[\s\S]*?<\/nav>/.exec(page)?.[0] ?? '';
    assert.match(nav, /href="\/textos\/solo\/"/);
    assert.doesNotMatch(nav, /pair-en/);
    assert.match(page, /data-translation="true" href="\/textos\/pair-en\/"/);
    assert.match(page, /rel="icon" href="\/favicon\.svg"/);
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
});
