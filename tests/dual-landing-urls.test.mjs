import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import {
  CREATIVE_ANCHOR_PATHS as creativeAnchors, CREATIVE_HOME, CREATIVE_SECTIONS, DOCUMENTATION_PATH,
  portfolioLanding, creativeProjectPaths, documentationModeAnchors, documentationProjectPaths,
} from '../src/creative-navigation.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const head = read('src/components/BaseHead.astro');
const redirects = read('public/_redirects');
const sitemap = read('public/sitemap.xml');
const creativePath = CREATIVE_HOME.path;
const documentationPath = DOCUMENTATION_PATH;

for (const alias of ['/modo-criativo', '/modo-experimental']) {
  for (const aliasPath of [alias, alias + '/']) {
    assert.ok(redirects.split('\n').includes(`${aliasPath} ${creativePath} 301`));
    assert.ok(portfolioLanding(aliasPath).creative);
  }
  assert.ok(!sitemap.includes(alias + '/'));
}
assert.ok(sitemap.includes(documentationPath));

const initialization = head.match(/<script is:inline define:vars=\{\{ creativePath, documentationPath, landing, [^}]+ \}\}>([\s\S]*?)<\/script>/)?.[1];
assert.ok(initialization);

function initialize(path, stored) {
  let url = new URL(path, 'https://indiolibanes.dev');
  const dataset = {};
  const events = new Map();
  let redirect;
  runInNewContext(initialization, {
    URL,
    URLSearchParams,
    creativePath,
    documentationPath,
    creativeAnchors,
    creativeProjectPaths,
    documentationModeAnchors,
    documentationProjectPaths,
    landing: portfolioLanding(url.pathname),
    window: {
      addEventListener: (type, listener) => events.set(type, listener),
      location: {
        get search() { return url.search; },
        get href() { return url.href; },
        replace: target => { redirect = target; },
      },
    },
    document: { documentElement: { dataset } },
    localStorage: { getItem: () => stored },
  });
  return {
    mode: dataset.portfolioMode,
    redirect,
    updateHash: hash => {
      url.hash = hash;
      events.get('hashchange')?.();
      return redirect;
    },
  };
}

assert.equal(initialize('/creative/', 'documentation').mode, 'authorial');
assert.equal(initialize(documentationPath, 'authorial').mode, 'documentation');
assert.equal(initialize(documentationPath + '?mode=editorial').mode, 'editorial');
assert.equal(initialize('/creative/?mode=editorial').redirect, documentationPath + '?mode=editorial');
assert.equal(initialize(documentationPath + '?mode=authorial&ref=share#lab').redirect, '/creative/lab/?ref=share#lab');
assert.equal(initialize(documentationPath + '?mode=criativo').redirect, creativePath);
assert.equal(initialize(documentationPath + '?serious=0').redirect, creativePath);
assert.equal(initialize('/modo-criativo/?mode=editorial#lab').redirect, documentationPath + '?mode=editorial#lab');
assert.equal(initialize('/modo-criativo/?mode=documentacao#sobre').redirect, documentationPath + '#sobre');
assert.equal(initialize('/sophia/', 'legacy').mode, 'documentation');
assert.equal(initialize('/sophia/').mode, 'authorial');
assert.equal(initialize('/creative/#traducao').redirect, documentationPath + '#traducao');
assert.equal(initialize('/modo-criativo/#rhea').redirect, '/creative/lab/#rhea');
assert.equal(initialize('/modo-experimental/?ref=share#projetos').redirect, '/creative/backstage/?ref=share#projetos');
assert.equal(initialize(documentationPath + '?ref=share#voo-prismatico').redirect, '/creative/lab/?ref=share#voo-prismatico');
assert.equal(initialize('/modo-criativo/?mode=criativo#curadoria').redirect, documentationPath + '#curadoria');
assert.equal(initialize('/modo-criativo/#arquitetura').redirect, documentationPath + '#arquitetura');
assert.equal(initialize(documentationPath + '#reflexao').redirect, '/creative/lab/#reflexao');
assert.equal(initialize('/creative/#toString').redirect, undefined);
assert.equal(initialize('/creative/#r%68ea').redirect, '/creative/lab/#r%68ea');
assert.equal(initialize('/creative/#invalid%').redirect, undefined);
assert.equal(initialize('/creative/').updateHash('astrofisica'), '/creative/journey/#astrofisica');

for (const { id, path } of CREATIVE_SECTIONS) {
  assert.equal(initialize(path, 'documentation').mode, 'authorial');
  assert.equal(initialize(path + '#' + id).redirect, undefined);
  assert.equal(initialize(path + '?mode=editorial').redirect, documentationPath + '?mode=editorial#' + id);
}
assert.equal(initialize('/creative/journey/?mode=editorial#astrofisica').redirect, documentationPath + '?mode=editorial#percurso');
assert.equal(initialize('/creative/lab/?mode=documentacao#rhea').redirect, documentationPath + '#lab');
assert.equal(initialize('/creative/backstage/?mode=documentacao#projetos').redirect, documentationPath + '#projetos');
console.log('PASS: creative routes, documentary route, legacy bookmarks and mode selection.');
