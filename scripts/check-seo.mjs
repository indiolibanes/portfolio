// SEO contract: public pages are indexable; experiments and 404 are not.
// This is a source-level check by default. Pass --dist after astro build to
// validate generated HTML too, without contacting an external search engine.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve, join } from 'node:path';
import {
  CREATIVE_ANCHOR_PATHS, CREATIVE_SECTIONS, DOCUMENTATION_SECTIONS, DOCUMENTATION_PATH, DOCUMENTATION_PROJECT_ANCHORS, creativeNeighbours,
} from '../src/creative-navigation.mjs';
import { appleMusicPlaylistEmbed } from '../src/apple-music-playlists.mjs';

const ROOT = resolve(import.meta.dirname, '..');
const read = path => readFileSync(join(ROOT, path), 'utf8');
const siteConfig = read('src/config.ts');
const site = siteConfig.match(/^\s*url:\s*'([^']+)'/m)?.[1];
assert.ok(site, 'Missing SITE.url');
assert.equal(new URL(site).protocol, 'https:');
assert.equal(new URL(site).pathname, '/', 'SITE.url must be a host URL');
assert.equal(read('astro.config.mjs').match(/^\s*site:\s*'([^']+)'/m)?.[1], site,
  'Astro site and portfolio canonical origin must agree');
const base = new URL('/', site).toString();
const sitemapUrl = new URL('/sitemap.xml', base).href;
const rssUrl = new URL('/rss.xml', base).href;

const sitemap = read('public/sitemap.xml');
const documentationPath = DOCUMENTATION_PATH;
const editorialPaths = ['/curiosities/', '/sophia/', '/olympus/', '/praxis/', '/studio/nir/', '/studio/sistema-editorial/', '/studio/fluxo-de-publicacao/'];
const sitemapPaths = ['/studio/', '/creative/', ...CREATIVE_SECTIONS.map(({ path }) => path), documentationPath, ...editorialPaths];
// RHEA and Praxis are standalone, English-language project pages.
const pageLang = pathname => ['/olympus/', '/praxis/'].includes(pathname) ? 'en' : 'pt-BR';
const expectedUrls = sitemapPaths.map(path => new URL(path, base).toString());
const urls = [...sitemap.matchAll(/<loc>\s*([^<]+)\s*<\/loc>/g)].map(m => m[1].trim());
assert.deepEqual(urls, expectedUrls, 'Sitemap must list exactly the public indexable pages');
assert.equal(new Set(urls).size, urls.length, 'Duplicate URLs in sitemap');
assert.doesNotMatch(sitemap, /<(?:lastmod|changefreq|priority)>/i,
  'Do not publish guessed dates or ignored frequency/priority metadata');

const robots = read('public/robots.txt');
assert.ok(robots.includes('User-agent: *') && robots.includes('Allow: /'),
  'Public pages must remain crawlable');
assert.ok(robots.includes('Sitemap: ' + sitemapUrl),
  'Robots sitemap and canonical origin must agree');

const headers = read('public/_headers');
const globalHeaders = headers.split(/\r?\n\r?\n/)[0];
assert.doesNotMatch(globalHeaders, /^\s*X-Robots-Tag:/mi,
  'Global indexing header can contradict noindex on experiments and 404');
assert.match(headers, /\/experiments\/\*\s*\r?\n\s*X-Robots-Tag:\s*noindex,\s*nofollow/i);
assert.match(headers, /\/immersive\*\s*\r?\n\s*X-Robots-Tag:\s*noindex,\s*nofollow/i);

const head = read('src/components/BaseHead.astro');
assert.match(head, /const isNotFound =/);
assert.match(head, /isNotFound \|\| isUnlistedStage \? 'noindex/);
assert.match(head, /!isNotFound && <link rel="canonical"/);
assert.match(read('src/pages/studio.astro'), /application\/ld\+json/);

const sk = read('src/pages/experimentos/sk/index.astro');
assert.match(sk, /<meta\s+name="robots"\s+content="noindex,\s*nofollow,\s*noarchive"\s*\/>/i,
  'Shorekeeper experiment must not ask crawlers to index private-lab copy');

// The documentary route includes music and keeps the restored
// illustrations and the four bilingual architecture workflow steps.
const documentarySource = read('src/pages/documentation.astro');
assert.match(documentarySource, /<MusicShelf\s*\/>/);
assert.match(read('src/pages/creative/music.astro'), /<MusicShelf standalone\s*\/>/);
const playlistConfig = siteConfig.match(/publicPlaylists:\s*\[([\s\S]*?)\]\s*as Array/)?.[1] ?? '';
const expectedPlaylistEmbeds = [...playlistConfig.matchAll(/url:\s*'([^']+)'/g)]
  .map(([, url]) => appleMusicPlaylistEmbed(url));
assert.ok(expectedPlaylistEmbeds.length > 0 && expectedPlaylistEmbeds.every(Boolean), 'Missing/invalid Creative playlist configuration');
assert.equal(new Set(expectedPlaylistEmbeds).size, expectedPlaylistEmbeds.length, 'Duplicate configured playlists');

const workflow = read('src/components/PortfolioLab.astro').match(/<div class="architecture-workflow">([\s\S]*?)<\/dl>/)?.[1] ?? '';
const workflowText = [...workflow.matchAll(/<(h4|dt|dd)>([^<]+)<\/\1>/g)].map(([, , text]) => text.trim());
assert.equal(workflowText.length, 9, 'Architecture must retain its heading and four workflow steps');
const english = JSON.parse(read('src/data/portfolio-en.json'));
for (const copy of workflowText) {
  assert.ok(typeof english[copy] === 'string' && english[copy].trim() && english[copy] !== copy,
    'Missing English architecture translation: ' + copy);
}
const documentaryCss = read('src/styles/neumorphic.css');
const decorativeSelectors = documentaryCss.match(/\/\* Decoration that carries no information[^]*?\*\/\s*html[^{]+/)?.[0] ?? '';
assert.ok(decorativeSelectors, 'Missing documentary decoration policy');
assert.doesNotMatch(decorativeSelectors, /\.(?:method-presenter|github-board-stage)(?![\w-])/,
  'Restored documentary illustrations must not be hidden by the decoration policy');

function attributes(tag) {
  return Object.fromEntries(
    [...tag.matchAll(/([\w:-]+)\s*=\s*(["'])(.*?)\2/g)]
      .map(([, key, , val]) => [key.toLowerCase(), val.replaceAll('&amp;', '&')])
  );
}
function meta(html, key) {
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const a = attributes(tag);
    if (a.name === key || a.property === key) return a.content ?? null;
  }
  return null;
}
function linkHref(html, rel, type) {
  for (const tag of html.match(/<link\b[^>]*>/gi) ?? []) {
    const a = attributes(tag);
    if (a.rel === rel && (!type || a.type === type)) return a.href ?? null;
  }
  return null;
}
if (process.argv.includes('--dist')) {
  const distSitemap = read('dist/sitemap.xml');
  assert.equal(distSitemap, sitemap, 'Built sitemap differs from source');
  assert.equal(read('dist/robots.txt'), robots, 'Built robots.txt differs from source');

  const feed = read('dist/rss.xml');
  assert.match(feed, /<rss\b[^>]*\bversion="2\.0"/, 'Missing RSS 2.0 feed');
  assert.ok(feed.includes('<link>' + base + '</link>'), 'Wrong feed home URL');
  const selfLink = attributes(feed.match(/<atom:link\b[^>]*>/)?.[0] ?? '');
  assert.equal(selfLink.href, rssUrl, 'Wrong feed self URL');
  assert.equal(selfLink.rel, 'self');
  assert.equal(selfLink.type, 'application/rss+xml');

  const feedUrls = [...feed.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, item]) => {
    const link = item.match(/<link>([^<]+)<\/link>/)?.[1];
    const guid = item.match(/<guid\b[^>]*>([^<]+)<\/guid>/)?.[1];
    assert.ok(link && guid === link, 'Feed item must use its canonical URL as a stable ID');
    assert.match(item, /<title>[^<]+<\/title>/);
    assert.match(item, /<description>[^<]+<\/description>/);
    return link;
  });
  assert.deepEqual(feedUrls.sort(), editorialPaths.map(path => new URL(path, base).href).sort(),
    'Feed must contain each public editorial or project page once');

  const titles = new Set();
  for (const pathname of sitemapPaths) {
    const file = pathname === '/' ? 'dist/index.html' : 'dist' + pathname + 'index.html';
    const html = read(file);
    const title = html.match(/<title>([\s\S]*?)<\/title>/i)?.[1]?.trim();
    assert.ok(title && title.length >= 12, 'Missing page title: ' + pathname);
    assert.ok(!titles.has(title), 'Duplicate title: ' + title);
    titles.add(title);
    assert.ok(meta(html, 'description')?.length >= 40, 'Weak/missing description: ' + pathname);
    assert.match(meta(html, 'robots') ?? '', /\bindex,\s*follow\b/i);
    assert.doesNotMatch(meta(html, 'robots') ?? '', /\bnoindex\b/i);
    const expectedUrl = new URL(pathname, base).href;
    assert.equal(linkHref(html, 'canonical'), expectedUrl, 'Bad canonical: ' + pathname);
    assert.equal(meta(html, 'og:url'), expectedUrl, 'Bad OG URL: ' + pathname);
    assert.equal(linkHref(html, 'sitemap', 'application/xml'), sitemapUrl, 'Bad sitemap link: ' + pathname);
    assert.equal(linkHref(html, 'alternate', 'application/rss+xml'), rssUrl, 'Bad RSS discovery: ' + pathname);
    assert.equal(meta(html, 'og:title'), meta(html, 'twitter:title'), 'Social title mismatch');
    assert.equal(meta(html, 'og:description'), meta(html, 'twitter:description'), 'Social description mismatch');
    assert.ok(meta(html, 'og:image')?.startsWith(base), 'Off-domain OG image: ' + pathname);
    assert.match(html, new RegExp('<html\\b[^>]*\\blang="' + pageLang(pathname) + '"', 'i'), 'Wrong page language: ' + pathname);
    if (pathname !== '/studio/') {
      assert.doesNotMatch(html, /type="application\/ld\+json"/i, 'Only the home page declares identity schema');
    }
  }

  const htmlAt = pathname => read('dist' + pathname + 'index.html');
  // Check every legacy destination as well as the new links in the page body.
  for (const rule of read('public/_redirects').split('\n')) {
    if (!rule.startsWith('/')) continue;
    const [from,to] = rule.split(/\s+/);
    assert.notEqual(from,to);
    assert.ok(htmlAt(to).includes('<html'), 'Missing destination for '+from);
  }
  for(const path of ['sk','duo']){
    assert.ok(read('functions/experimentos/'+path+'/index.js').includes('checkPrivateAccess'));
    assert.match(htmlAt('/experimentos/'+path+'/'),/noindex/);
  }
  // The portfolio presents RHEA; every tool is a navigation to the authenticated host.
  const rhea = htmlAt('/olympus/');
  const rheaWorkspace = (rhea.match(/<section\b[^>]*\bid="workspace"[^>]*>[\s\S]*?<\/section>/) ?? [])[0];
  assert.ok(rheaWorkspace, 'Missing public RHEA workspace entry');
  const tools = [...rheaWorkspace.matchAll(/<a\b[^>]*>/g)].map(([tag]) => attributes(tag));
  const olympusBase = 'https://olympus.indiolibanes.dev/rhea/';
  const privateTools = ['gdrive', 'mega', 'iris', 'library', 'acervo', 'scrinium', 'arca', '#assistente'];
  assert.deepEqual(tools.map(tool => tool.href),
    privateTools.map(tool => new URL(tool === 'scrinium' ? 'scrinium/' : tool, olympusBase).href));
  assert.doesNotMatch(rhea, /href="https:\/\/private\.horologiarius\.com\/rhea(?:[/"#?]|$)/i);
  assert.match(rheaWorkspace, /Scriptorium web editor/);
  assert.match(rheaWorkspace, /editor Web Scriptorium/);
  assert.ok(tools.every(tool => tool.rel === 'noreferrer'));
  assert.ok([...rhea.matchAll(/<a\b[^>]*>/g)].some(([tag]) => attributes(tag).href === olympusBase),
    'Missing private workspace entry');
  assert.doesNotMatch(rheaWorkspace, /<(?:iframe|form|script)\b|\b(?:action|src)="https:/i);
  for (const route of [...privateTools.filter(tool => !tool.startsWith('#')), 'acervo']) {
    assert.ok(!existsSync(join(ROOT, 'dist/rhea', route, 'index.html')), 'Private workspace route in portfolio: ' + route);
  }

  const previewBranch = process.env.CF_PAGES_BRANCH || process.env.GITHUB_HEAD_REF || process.env.GITHUB_REF_NAME;
  const olympusHtml = join(ROOT, 'dist/olympus-rehearsal/index.html');
  if (previewBranch === 'preview/olympus-private-interface') {
    const olympus = htmlAt('/olympus-rehearsal/');
    const olympusLinks = [...olympus.matchAll(/<a\b[^>]*>/g)].map(([tag]) => attributes(tag));
    const paths = ['/rhea/arquivos', '/rhea/#assistente', '/rhea/mega', '/rhea/iris',
      '/rhea/library', '/rhea/acervo', '/rhea/gdrive', '/rhea/scrinium'];
    assert.match(meta(olympus, 'robots') ?? '', /\bnoindex\b/i);
    for (const path of paths) {
      const url = 'https://private.horologiarius.com' + path;
      assert.equal(olympusLinks.filter(link => link.href === url && link.rel === 'noreferrer').length, 3);
    }
    assert.doesNotMatch(olympus, /<(?:iframe|form)\b|\/api\/relay\//i);
  } else {
    assert.ok(!existsSync(olympusHtml), 'Olympus rehearsal must remain on its preview branch');
  }

  const landing = htmlAt('/creative/');
  const documentation = htmlAt(documentationPath);

  // Check the primary Studio landing and its links to the other modes.
  const studioPath = '/studio/';
  const studio = htmlAt(studioPath);
  assert.match(read('public/_redirects'), /^\/ \/studio\/ 302$/m);
  assert.equal(linkHref(studio, 'canonical'), new URL(studioPath, base).href);
  assert.match(studio, /data-portfolio-mode="studio"/);
  // Each practice lists only its own work; hybrid work sits in the intersection,
  // with a distinct case study for each practice.
  const studioSection = (id) => studio.split(' id="' + id + '"')[1]?.split('</section>')[0];
  for (const [track, cases] of [
    ['criacao', ['/creative/lab/#voo-prismatico', 'https://www.behance.net/gallery/119235467/My-Debut-UX-Project', 'https://github.com/indiolibanes/portfolio']],
    ['informacao', ['/studio/nir/', '/studio/sistema-editorial/', '/studio/fluxo-de-publicacao/', documentationPath + '#traducao']],
    ['intersecao', ['/creative/lab/#rhea', '/creative/lab/#praxis', '/olympus/#boundaries', '/praxis/#modules']],
  ]) {
    const section = studioSection(track);
    assert.ok(section && studio.includes('href="#' + track + '"'), 'Missing Studio section ' + track);
    for (const href of cases) {
      assert.ok(section.includes('href="' + href + '"'), 'Missing project link ' + href + ' in ' + track);
      if (!href.startsWith('/')) continue;
      const [path, id] = href.split('#');
      const target = htmlAt(path);
      assert.ok(id ? target.includes('id="' + id + '"') : target.includes('<main'), 'Broken Studio destination ' + href);
    }
  }
  // Studio opens the game through its Creative banner, which has to lead on to it.
  assert.match(htmlAt('/creative/lab/'), /href="\/immersive\/"/, 'The Creative banner no longer opens the game');
  for (const [track, other] of [['criacao', /#(?:rhea|praxis)"/], ['informacao', /#(?:rhea-acervo|praxis-fluxo)"/]]) {
    assert.doesNotMatch(studioSection(track), other, 'Shared projects belong in the intersection, not in ' + track);
  }
  // Studio fragments must not collide with the legacy creative anchors the head script redirects.
  for (const [, id] of studio.matchAll(/<section\b[^>]*\bid="([^"]+)"/g)) {
    assert.ok(id === 'contato' || !Object.hasOwn(CREATIVE_ANCHOR_PATHS, id), 'Studio section id is a legacy redirect: ' + id);
  }

  for (const [path, page] of [['/creative/', landing], [documentationPath, documentation]]) {
    assert.ok(page.includes('href="' + studioPath + '"'), 'Missing Studio link on ' + path);
    assert.ok(studio.includes('href="' + path + '"'), 'Missing Studio exit to ' + path);
  }
  assert.doesNotMatch(studio, /scripts\/scenes\.js|\.glb\b/);
  assert.equal((studio.match(/src="\/scripts\/reveal\.js"/g) ?? []).length, 1,
    'Studio must load the shared reveal script once');
  assert.ok(Buffer.byteLength(read('public/scripts/reveal.js')) < 8 * 1024,
    'The shared Studio reveal must stay within an 8 KiB script budget');
  assert.match(studio, /<h1[^>]+data-reveal\b/);
  assert.match(studio, /<a[^>]+class="project"[^>]+data-reveal\b/);
  assert.match(studio, /<img[^>]+studio\/sophia-ballet\.webp/);
  assert.match(studioSection('intersecao'), /data-observatory[\s\S]*?<canvas\b/);
  assert.match(studioSection('intersecao'), /\/observatory\/poster\.webp/);
  assert.ok(statSync(join(ROOT, 'dist/observatory/poster.webp')).size < 400_000, 'Observatory mobile poster budget');
  assert.match(read('dist/observatory/sophia.html'), /id="model" type="application\/octet-stream"/,
    'The standalone observatory must be included in the build');
  assert.doesNotMatch(studio, /<img[^>]*sophia-lab-v121-[^"]+\.webp/, 'Only the Lab still belongs in the initial HTML');

  assert.equal((landing.match(/<main\b[\s\S]*?<\/main>/)?.[0].match(/<section\b/g) ?? []).length, 1,
    'The creative home should only render the welcome section');
  const sectionIds = html => (html.match(/<section\b[^>]*>/g) ?? []).map(tag => attributes(tag).id);
  assert.match(documentation, /data-music-shelf\b/);
  assert.equal((documentation.match(/<details\b[^>]*class="playlist-disclosure"/g) ?? []).length, expectedPlaylistEmbeds.length);
  assert.match(documentation, /href="(?:\/documentation\/)?#musica"/);
  for (const { id } of DOCUMENTATION_SECTIONS) {
    assert.ok(sectionIds(documentation).includes(id), 'Missing documentary section: ' + id);
  }
  for (const className of ['method-presenter', 'github-board-stage', 'architecture-workflow']) {
    assert.ok((documentation.match(/<[a-z][^>]*>/gi) ?? []).some(tag =>
      (attributes(tag).class ?? '').split(/\s+/).includes(className)), 'Missing documentary visual: ' + className);
  }
  for (const copy of workflowText) assert.ok(documentation.includes(copy), 'Missing built architecture copy: ' + copy);
  for (const { id, path } of CREATIVE_SECTIONS) {
    const html = htmlAt(path);
    assert.ok(html.includes('data-creative-page="' + id + '"'));
    assert.match(html, new RegExp('<section\\b[^>]*\\bid="' + id + '"'));

    assert.equal((html.match(/<h1\b/g) ?? []).length, 1, 'Unclear heading hierarchy on ' + path);

    const anchors = (html.match(/<a\b[^>]*>/g) ?? []).map(attributes);
    assert.equal(anchors.find(anchor => anchor['aria-current'] === 'page')?.href, path);
    const { previous, next } = creativeNeighbours(id);
    assert.equal(anchors.find(anchor => anchor.rel === 'prev')?.href, previous?.path);
    assert.equal(anchors.find(anchor => anchor.rel === 'next')?.href, next?.path);
    const frames = (html.match(/<iframe\b[^>]*>/gi) ?? []).map(attributes);
    if (id === 'musica') {
      assert.deepEqual(frames.map(frame => frame.src), expectedPlaylistEmbeds, 'Creative playlist embeds must match configuration');
      assert.ok(frames.every(frame => frame.loading === 'lazy' && frame.title), 'Playlist frames must remain lazy and labelled');
      assert.match(html, /data-music-shelf\b/);
    } else {
      assert.equal(frames.length, 0, 'Playlist frames leaked into ' + path);
    }
  }
  for (const [id, path] of [
    ...Object.entries(CREATIVE_ANCHOR_PATHS),
    ...Object.values(DOCUMENTATION_PROJECT_ANCHORS).flat().map(id => [id, documentationPath]),
  ]) {
    assert.match(htmlAt(path), new RegExp('\\bid="' + id + '"'), 'Missing fragment: ' + path + '#' + id);
    assert.ok(landing.includes('href="' + path + '#' + id + '"'), 'Missing old bookmark fallback for #' + id);
  }

  const home = studio;
  const jsonLd = [...home.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
  assert.equal(jsonLd.length, 1, 'Home must contain one JSON-LD identity graph');
  const graph = JSON.parse(jsonLd[0][1]);
  assert.equal(graph['@context'], 'https://schema.org');
  const person = graph['@graph']?.find(node => node['@type'] === 'Person');
  const website = graph['@graph']?.find(node => node['@type'] === 'WebSite');
  assert.ok(person?.name && person?.url === new URL(studioPath,base).href, 'Person identity missing');
  assert.ok(website?.url === new URL(studioPath,base).href && website?.author?.['@id'] === person['@id'],
    'WebSite must point to public author identity');

  for (const file of ['dist/404.html', 'dist/experiments/index.html',
    'dist/experimentos/sk/index.html', 'dist/experimentos/duo/index.html',
    'dist/immersive/index.html']) {
    const html = read(file);
    assert.match(meta(html, 'robots') ?? '', /\bnoindex\b/i, file + ' is indexable');
    if (file === 'dist/404.html') {
      assert.equal(linkHref(html, 'canonical'), null, '404 must not present a canonical URL');
    }
  }

  console.log('SEO dist: PASS (public routes, canonical, share metadata, JSON-LD, RSS and noindex)');
}
console.log('SEO source: PASS (sitemap, robots, headers, Shorekeeper policy)');
