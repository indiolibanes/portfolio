import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { once } from 'node:events';
import { chromium } from 'playwright';
import axe from 'axe-core';

const artifacts = process.env.ESSAYS_EVIDENCE_DIR && resolve(process.env.ESSAYS_EVIDENCE_DIR);
const server = spawn(process.execPath, ['scripts/serve.mjs', 'preview-dist', '0'], { stdio: ['ignore', 'pipe', 'inherit'] });
const exit = once(server, 'exit');
let browser;
const results = [];
const articlePath = '/textos/demo-nota-de-leitura/';
const sizes = [
  { label: 'desktop', width: 1440, height: 1040, theme: 'light' },
  { label: 'tablet', width: 834, height: 1112, theme: 'dark' },
  { label: 'mobile', width: 390, height: 844, theme: 'light' },
  { label: 'mobile-dark', width: 390, height: 844, theme: 'dark' },
  { label: 'narrow', width: 320, height: 760, theme: 'light' },
];

async function runAxe(page) {
  await page.evaluate(axe.source);
  const { violations } = await page.evaluate(async () => window.axe.run({
    runOnly: {
      type: 'tag',
      values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa'],
    },
  }));
  assert.deepEqual(violations.map(item => ({ id: item.id, nodes: item.nodes.map(node => node.target) })), []);
}

async function checkWidth(page) {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
}

try {
  const [ready] = await Promise.race([
    once(server.stdout, 'data'),
    exit.then(([code]) => { throw new Error(`Preview server exited: ${code}`); }),
  ]);
  const origin = /http:\/\/127\.0\.0\.1:\d+/.exec(String(ready))?.[0];
  assert.ok(origin, 'Preview server URL');
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--no-sandbox'] });
  if (artifacts) await mkdir(artifacts, { recursive: true });

  for (const { label, width, height, theme } of sizes) {
    const context = await browser.newContext({
      viewport: { width, height }, colorScheme: theme, reducedMotion: 'reduce',
      isMobile: width < 600, hasTouch: width < 900, baseURL: origin,
    });
    const page = await context.newPage();
    const faults = [];
    page.on('pageerror', error => faults.push(error.message));
    page.on('console', message => { if (message.type() === 'error') faults.push(message.text()); });
    await page.addInitScript(() => {
      window.essaysMetrics = { lcp: null, cls: 0, events: [] };
      new PerformanceObserver(list => {
        for (const event of list.getEntries()) window.essaysMetrics.lcp = event.startTime;
      }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver(list => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) window.essaysMetrics.cls += entry.value;
        }
      }).observe({ type: 'layout-shift', buffered: true });
      new PerformanceObserver(list => {
        for (const entry of list.getEntries()) {
          if (entry.interactionId) window.essaysMetrics.events.push(entry.duration);
        }
      }).observe({ type: 'event', durationThreshold: 16, buffered: true });
    });

    const index = await page.goto('/');
    assert.equal(index.status(), 200);
    assert.match(index.headers()['content-security-policy'], /script-src 'self' https:\/\/static\.cloudflareinsights\.com; style-src 'self'/);
    assert.match(index.headers()['x-robots-tag'], /noindex/);
    await page.evaluate(() => document.fonts.ready);
    await checkWidth(page);
    await runAxe(page);
    if (artifacts && ['desktop', 'mobile', 'tablet'].includes(label)) {
      await page.screenshot({ path: join(artifacts, `Essays-${label}-indice.png`), fullPage: true });
    }

    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.getAttribute('href')), '#main');
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'main');
    const performance = await page.evaluate(() => ({
      ...window.essaysMetrics,
      resources: performance.getEntriesByType('resource').length,
      external: performance.getEntriesByType('resource').filter(item => !item.name.startsWith(location.origin)).length,
      transferred: performance.getEntriesByType('resource').reduce((sum, item) => sum + item.transferSize, 0),
    }));
    assert.equal(performance.external, 0);
    assert.ok(performance.cls < .1);
    await page.getByRole('link', { name: 'Tecnologia', exact: true }).click();
    await page.waitForURL('**/categorias/technology/');
    assert.equal(await page.getByRole('listitem').count(), 1);
    await page.getByRole('link', { name: 'Todas', exact: true }).click();
    await page.getByRole('link', { name: 'Anatomia de uma nota de leitura', exact: true }).first().click();
    await page.waitForURL(`**${articlePath}`);
    await page.evaluate(() => document.fonts.ready);
    await checkWidth(page);
    await runAxe(page);
    if (artifacts && ['desktop', 'mobile-dark'].includes(label)) {
      await page.screenshot({ path: join(artifacts, `Essays-${label}-leitura.png`), fullPage: true });
    }
    await page.getByRole('navigation', { name: 'Neste texto' }).getByText('Citação', { exact: true }).click();
    await page.waitForURL('**/#sec-citacao');
    await page.locator('[data-footnote-ref]').click();
    await page.waitForURL('**/#note-fn-exemplo');
    await page.locator('[data-footnote-backref]').click();
    await page.waitForURL('**/#note-fnref-exemplo');
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.getByRole('button', { name: 'Copiar link' }).click();
    await page.getByRole('status').getByText('Link copiado.').waitFor();
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), origin + articlePath);

    const preference = theme === 'light' ? 'dark' : 'light';
    await page.getByRole('combobox', { name: 'Tema' }).selectOption(preference);
    await page.reload();
    assert.equal(await page.locator('html').getAttribute('data-theme'), preference);
    await page.getByRole('combobox', { name: 'Tema' }).selectOption('system');
    assert.equal(await page.locator('html').getAttribute('data-theme'), null);
    await page.getByRole('link', { name: 'English', exact: true }).click();
    assert.equal(await page.locator('html').getAttribute('lang'), 'en');
    assert.ok(await page.getByRole('heading', { name: 'Anatomy of a reading note' }).isVisible());
    await page.getByRole('navigation', { name: 'Between publications' }).getByText('Um índice para três fragmentos').click();
    assert.equal(await page.locator('math').count(), 2);
    await page.getByRole('navigation', { name: 'Entre publicações' }).getByText('Caderno de composição').click();
    assert.equal(await page.locator('img').first().evaluate(img => img.complete && img.naturalWidth === 1200), true);
    assert.deepEqual(faults, []);
    results.push({ label, width, height, theme, axeViolations: 0, ...performance });
    await context.close();
  }

  // Language gesture: a mouse double click counts on empty ground only; a double tap counts anywhere inert.
  const gesture = await browser.newContext({ viewport: { width: 1280, height: 900 }, hasTouch: true, baseURL: origin });
  const reader = await gesture.newPage();
  const faults = [];
  reader.on('pageerror', error => faults.push(error.message));
  await reader.goto(articlePath);
  await reader.mouse.dblclick(24, 600);
  await reader.waitForURL('**/textos/demo-reading-note/');
  assert.equal(await reader.locator('html').getAttribute('lang'), 'en');
  await reader.goto(articlePath);
  await reader.locator('.prose p').first().dblclick();
  await reader.waitForTimeout(400);
  assert.ok(reader.url().endsWith(articlePath), 'a double click on the text selects a word and stays');
  assert.ok((await reader.evaluate(() => getSelection().toString())).length > 0);
  await reader.getByRole('link', { name: 'English', exact: true }).dblclick();
  await reader.waitForURL('**/textos/demo-reading-note/');
  await reader.goto(articlePath);
  const text = await reader.locator('.prose p').first().boundingBox();
  const x = text.x + 40;
  const y = text.y + text.height / 2;
  await reader.touchscreen.tap(x, y);
  await reader.touchscreen.tap(x, y);
  await reader.waitForURL('**/textos/demo-reading-note/');
  await reader.goto('/');
  await reader.mouse.dblclick(24, 600);
  await reader.waitForTimeout(300);
  assert.equal(new URL(reader.url()).pathname, '/', 'a page without a translation ignores the gesture');
  assert.deepEqual(faults, []);
  await gesture.close();

  const noJs = await browser.newContext({ javaScriptEnabled: false, baseURL: origin });
  const basic = await noJs.newPage();
  await basic.goto('/');
  await basic.getByRole('link', { name: 'Cultura', exact: true }).click();
  assert.ok(await basic.getByRole('heading', { name: 'Cultura', exact: true }).isVisible());
  const link = await basic.goto(articlePath.slice(0, -1));
  assert.equal(link.status(), 200);
  assert.equal((await link.request().redirectedFrom().response()).status(), 308);
  assert.ok(await basic.getByRole('heading', { name: 'Anatomia de uma nota de leitura' }).isVisible());
  for (const path of ['/textos/demo-rascunho/', '/rss.xml', '/sitemap.xml', '/missing/']) {
    const missing = await basic.goto(path);
    assert.equal(missing.status(), 404);
    assert.ok(await basic.getByRole('heading', { name: 'Página não encontrada' }).isVisible());
  }
  await noJs.close();
  console.log(`Chromium ${browser.version()} completed ${results.length} viewport/theme scenarios and no-JavaScript routing.`);
  console.log(JSON.stringify(results, null, 2));
  if (artifacts) await writeFile(join(artifacts, 'Essays-browser-results.json'), JSON.stringify(results, null, 2) + '\n');
} finally {
  await browser?.close();
  server.kill();
  await exit;
}
