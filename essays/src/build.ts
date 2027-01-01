import { createHash } from 'node:crypto';
import { cp, lstat, mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build as bundle } from 'esbuild';
import { createElement } from 'react';
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { articlePath, categories, categoryLabels, copy, homePath, site } from './config.js';
import { loadSources, mediaName } from './content.js';
import type { Mode } from './content.js';
import { renderMarkdown } from './markdown.js';
import type { Article } from './markdown.js';
import { ArticlePage, IndexPage, MissingPage, Page, numbering } from './pages.js';
import type { Assets } from './pages.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const policy = "default-src 'none'; script-src 'self' https://static.cloudflareinsights.com; style-src 'self'; font-src 'self'; img-src 'self'; connect-src 'self' https://cloudflareinsights.com; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'";
const assetUrl = (path: string) => new URL(path, site.origin).href;

function xml(text: string) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

function canonical(article: Article) {
  return article.canonical || assetUrl(articlePath(article.slug));
}

const hasEnglish = (articles: Article[]) => articles.some(article => article.language === 'en');

function sitemap(articles: Article[]) {
  const urls = articles
    .filter(article => canonical(article) === assetUrl(articlePath(article.slug)))
    .map(article => `<url><loc>${xml(canonical(article))}</loc><lastmod>${article.updated || article.published}</lastmod></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<url><loc>${assetUrl('/')}</loc></url>
${hasEnglish(articles) ? `<url><loc>${assetUrl(homePath('en'))}</loc></url>\n` : ''}${urls.join('\n')}
</urlset>
`;
}

function rss(articles: Article[]) {
  const items = articles.map(article => {
    const url = xml(assetUrl(articlePath(article.slug)));
    const date = new Date(`${article.published}T00:00:00Z`).toUTCString();
    const category = article.category && xml(categoryLabels[article.language][article.category]);
    return `<item><title>${xml(article.title)}</title><link>${url}</link><guid isPermaLink="true">${url}</guid><description>${xml(article.description)}</description><dc:creator>${xml(article.author)}</dc:creator><dc:language>${article.language}</dc:language><pubDate>${date}</pubDate>${category ? `<category>${category}</category>` : ''}</item>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
<channel><title>${xml(site.name)}</title><link>${assetUrl('/')}</link><description>${xml(copy[site.locale].description)}</description><language>${site.locale}</language><atom:link href="${assetUrl('/rss.xml')}" rel="self" type="application/rss+xml" />
${items.join('\n')}
</channel></rss>
`;
}

function headers(mode: Mode) {
  return `/*
  Content-Security-Policy: ${policy}
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
  Cross-Origin-Opener-Policy: same-origin
  Cache-Control: ${mode === 'production' ? 'public, max-age=0, must-revalidate' : 'no-store'}
${mode === 'production' ? '' : '  X-Robots-Tag: noindex, nofollow, noarchive\n'}
${mode === 'production' ? `/rss.xml
  Content-Type: application/rss+xml; charset=utf-8
/sitemap.xml
  Content-Type: application/xml; charset=utf-8
/assets/*
  ! Cache-Control
  Cache-Control: public, max-age=31536000, immutable
` : ''}`;
}

async function emitAssets(directory: string): Promise<Assets> {
  const output = join(directory, 'assets');
  await mkdir(output);
  const css = await bundle({
    absWorkingDir: root, entryPoints: ['src/style.css'], outdir: output,
    entryNames: '[name]-[hash]', assetNames: '[name]-[hash]',
    loader: { '.woff2': 'file' }, bundle: true, minify: true, metafile: true,
  });
  const cssPath = Object.keys(css.metafile.outputs).find(path => path.endsWith('.css'));
  if (!cssPath) throw new Error('Stylesheet was not generated');

  const client = await bundle({
    absWorkingDir: root, entryPoints: ['src/client.ts'], bundle: true, minify: true, write: false, target: 'es2022',
  });
  const js = client.outputFiles[0].contents;
  const hash = createHash('sha256').update(js).digest('hex').slice(0, 16);
  const jsPath = `/assets/client-${hash}.js`;
  await writeFile(join(directory, jsPath), js);
  return { css: `/assets/${cssPath.split('/').at(-1)}`, js: jsPath };
}

async function generate(directory: string, mode: Mode) {
  const sources = await loadSources(root, mode);
  const articles = await Promise.all(
    sources.filter(source => mode === 'drafts' || !source.draft)
      .map(async source => ({ ...source, ...await renderMarkdown(source) }))
  );
  const assets = await emitAssets(directory);
  const bySlug = new Map(articles.map(article => [article.slug, article]));
  const numbers = numbering(articles);

  async function write(relative: string, text: string) {
    const path = join(directory, relative);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, text);
  }

  async function html(relative: string, page: ReactElement) {
    await write(relative, '<!doctype html>' + renderToStaticMarkup(page));
  }

  // The index is also written in English, so a double click has somewhere to go.
  const english = hasEnglish(articles);
  await html('index.html', createElement(Page, {
    mode, assets, canonical: assetUrl('/'), translation: english ? 'en' : undefined,
    children: createElement(IndexPage, { mode, articles }),
  }));
  if (english) await html('en/index.html', createElement(Page, {
    mode, assets, locale: 'en', canonical: assetUrl(homePath('en')), translation: site.locale,
    children: createElement(IndexPage, { mode, articles, locale: 'en' }),
  }));
  await html('404.html', createElement(Page, {
    mode, assets, indexing: false, title: copy[site.locale].missing, children: createElement(MissingPage),
  }));

  const populated = categories.filter(category => articles.some(article => article.category === category));
  if (articles.length >= 3 && populated.length >= 2) {
    for (const category of populated) {
      await html(`categorias/${category}/index.html`, createElement(Page, {
        mode, assets, indexing: false, title: categoryLabels[site.locale][category],
        children: createElement(IndexPage, { mode, articles, category }),
      }));
    }
  }

  const media = new Map<string, boolean>();
  for (const [index, article] of articles.entries()) {
    const alternate = article.translation ? bySlug.get(article.translation) : undefined;
    // A translation is the same text, not a neighbour in the archive.
    const others = (list: Article[]) => list.filter(other => other !== alternate);
    const newer = others(articles.slice(0, index)).at(-1);
    const older = others(articles.slice(index + 1))[0];
    await html(`${articlePath(article.slug).slice(1)}index.html`, createElement(Page, {
      mode, assets, article, alternate, canonical: canonical(article), locale: article.language,
      title: article.title, description: article.description,
      children: createElement(ArticlePage, { mode, article, newer, older, alternate, number: numbers.get(article.slug) ?? 0 }),
    }));
    if (article.cover) article.assets.add(mediaName(article.cover.src));
    for (const name of article.assets) {
      if (media.has(name) && media.get(name) !== article.demo) {
        throw new Error(`Demonstration media conflicts with editorial media: ${name}`);
      }
      media.set(name, article.demo);
    }
  }

  if (media.size) await mkdir(join(directory, 'media'));
  for (const [name, demo] of media) {
    const path = join(root, demo ? 'fixtures/media' : 'media', name);
    if (!(await lstat(path)).isFile()) throw new Error(`Media must be a regular file: ${name}`);
    await cp(path, join(directory, 'media', name));
  }

  const fontLicenses = await Promise.all([
    '@fontsource-variable/newsreader', '@fontsource-variable/inter', '@fontsource-variable/fraunces', '@fontsource/ibm-plex-mono',
  ].map(name => readFile(join(root, 'node_modules', name, 'LICENSE'), 'utf8')));
  await write('font-licenses.txt', fontLicenses.join('\n\n'));
  // The mark reduced to its crossing sight lines, legible on light and dark browser chrome alike.
  await write('favicon.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none" stroke-linecap="round"><rect width="32" height="32" rx="7" fill="#0d1a16"/><path d="M8 25 22.4 9" stroke="#7fd6c2" stroke-width="2.4"/><path d="M24 25 9.6 9" stroke="#e9bd5e" stroke-width="2.4"/><circle cx="8" cy="25" r="3" fill="#7fd6c2"/><circle cx="24" cy="25" r="3" fill="#e9bd5e"/><circle cx="24.2" cy="7" r="3" stroke="#7fd6c2" stroke-width="1.8"/><circle cx="7.8" cy="7" r="3" stroke="#e9bd5e" stroke-width="1.8"/><path d="M16 11.5 21 17 16 22.5 11 17Z" fill="#0d1a16" stroke="#f6ecd6" stroke-width="2" stroke-linejoin="round"/></svg>\n');
  await write('_headers', headers(mode));
  await write('_redirects', '/textos/entre-a-sombra-e-a-formula-wuthering-waves-3-6/ /3-6-review/ 301\n/review-3-6/ /3-6-review/ 301\n/review-3-6-en/ /3-6-review-en/ 301\n');
  if (mode === 'production') {
    await write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${assetUrl('/sitemap.xml')}\n`);
    await write('sitemap.xml', sitemap(articles));
    await write('rss.xml', rss(articles));
  } else {
    await write('robots.txt', 'User-agent: *\nDisallow: /\n');
  }

  return articles.length;
}

const mode = process.argv[2] || 'production';
if (mode !== 'production' && mode !== 'preview' && mode !== 'drafts') throw new Error('Invalid build mode');
const name = { production: 'dist', preview: 'preview-dist', drafts: 'draft-dist' }[mode];
const pending = await mkdtemp(join(root, '.essays-build-'));
try {
  const count = await generate(pending, mode);
  await rm(join(root, name), { recursive: true, force: true });
  await rename(pending, join(root, name));
  console.log(`Essays ${mode}: ${count} publications in ${name}`);
} finally {
  await rm(pending, { recursive: true, force: true });
}
