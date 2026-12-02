import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const home = read('src/pages/index.astro');
const head = read('src/components/BaseHead.astro');
const modes = read('src/components/SeriousModeToggle.astro');
const redirects = read('public/_redirects');
const sitemap = read('public/sitemap.xml');
const creativePath = '/';
const documentationPath = '/modo-documentacao/';
const projectLandingPaths = Object.fromEntries(
  Array.from(read('src/config.ts').matchAll(/id: '([^']+)', track: '([^']+)'/g), ([, id, track]) => [
    id, track === 'creative' ? creativePath : documentationPath,
  ]),
);

assert.match(read('src/pages/modo-documentacao.astro'), /import Home from '\.\/index\.astro'/);
assert.ok(!existsSync(new URL('../src/pages/modo-experimental.astro', import.meta.url)));
assert.match(home, /creative technologist/);
assert.match(home, /narrative designer/);
assert.match(home, /UX Writer/);
assert.match(home, /scriptwriter/);
assert.match(home, /isCreativeLanding \? PUBLIC_PAGES\.creative\.title : PUBLIC_PAGES\.documentation\.title/);
assert.match(modes, /window\.location\.assign\(destination\.pathname/);
assert.match(modes, /id === 'authorial' \? creativePath : documentationPath/);
assert.match(redirects, /\/modo-criativo\/ \/ 301/);
for (const alias of ['/modo-experimental', '/modo-experimental/']) {
  assert.ok(redirects.split('\n').includes(`${alias} ${creativePath} 301`));
}
assert.ok(!sitemap.includes('/modo-criativo/') && !sitemap.includes('/modo-experimental/'));
assert.ok(sitemap.includes(documentationPath));

const initialization = head.match(/<script is:inline define:vars=\{\{ creativePath, documentationPath, isCreativeLanding, hasLandingScenes, projectLandingPaths \}\}>([\s\S]*?)<\/script>/)?.[1];
assert.ok(initialization);

function initialize(path, stored) {
  const url = new URL(path, 'https://indiolibanes.dev');
  const isCreativeLanding = [creativePath, '/modo-criativo/', '/modo-criativo'].includes(url.pathname);
  const dataset = {};
  let redirect;
  runInNewContext(initialization, {
    URL,
    URLSearchParams,
    creativePath,
    documentationPath,
    projectLandingPaths,
    isCreativeLanding,
    hasLandingScenes: isCreativeLanding || [documentationPath, documentationPath.slice(0, -1)].includes(url.pathname),
    window: { addEventListener() {}, location: { search: url.search, href: url.href, replace: target => { redirect = target; } } },
    document: { documentElement: { dataset } },
    localStorage: { getItem: () => stored },
  });
  return { mode: dataset.portfolioMode, redirect };
}

assert.equal(initialize('/', 'documentation').mode, 'authorial');
assert.equal(initialize(documentationPath, 'authorial').mode, 'documentation');
assert.equal(initialize('/modo-criativo').mode, 'authorial');
assert.equal(initialize(documentationPath + '?mode=editorial').mode, 'editorial');
assert.equal(initialize('/?mode=editorial').redirect, documentationPath + '?mode=editorial');
assert.equal(initialize(documentationPath + '?mode=authorial&ref=share#lab').redirect, '/?ref=share#lab');
assert.equal(initialize(documentationPath + '?mode=criativo').redirect, creativePath);
assert.equal(initialize(documentationPath + '?serious=0').redirect, creativePath);
assert.equal(initialize('/modo-criativo/?mode=editorial#lab').redirect, documentationPath + '?mode=editorial#lab');
assert.equal(initialize('/modo-criativo/?mode=documentacao#sobre').redirect, documentationPath + '#sobre');
assert.equal(initialize('/sophia/', 'legacy').mode, 'documentation');
assert.equal(initialize('/sophia/').mode, 'authorial');
assert.equal(initialize('/#traducao').redirect, documentationPath + '#traducao');
assert.equal(initialize('/modo-criativo/#rhea').mode, 'authorial');
assert.equal(initialize(documentationPath + '?ref=share#voo-prismatico').redirect, '/?ref=share#voo-prismatico');
assert.equal(initialize('/modo-criativo/?mode=criativo#curadoria').redirect, documentationPath + '#curadoria');
assert.equal(initialize('/modo-criativo/#arquitetura').redirect, documentationPath + '#arquitetura');
assert.equal(initialize(documentationPath + '#reflexao').redirect, '/#reflexao');
assert.equal(initialize('/#toString').redirect, undefined);
console.log('PASS: creative home, documentary route, metadata, bookmark migration and mode selection.');
