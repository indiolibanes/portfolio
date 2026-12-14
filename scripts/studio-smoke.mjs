import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { chromium } from 'playwright';

const root = resolve('dist');
const evidence = process.env.STUDIO_EVIDENCE_DIR;
if (evidence) await mkdir(evidence, {recursive:true});
const csp = (await readFile('public/_headers', 'utf8'))
  .match(/^  Content-Security-Policy: (.+)$/m)?.[1];
assert.ok(csp, 'the production CSP is available');
const mime = {
  '.html':'text/html', '.css':'text/css', '.js':'text/javascript', '.mjs':'text/javascript',
  '.json':'application/json', '.svg':'image/svg+xml', '.webp':'image/webp',
  '.woff':'font/woff', '.woff2':'font/woff2', '.jpg':'image/jpeg', '.png':'image/png', '.webm':'video/webm',
};
const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    const filename = resolve(root, '.' + pathname, pathname.endsWith('/') ? 'index.html' : '');
    if (!filename.startsWith(root + sep)) {
      res.writeHead(403).end();
      return;
    }
    const body = await readFile(filename);
    res.writeHead(200, { 'Content-Type':mime[extname(filename)] ?? 'application/octet-stream',
      'Content-Security-Policy': pathname === '/observatory/sophia.html' ? csp.replace("frame-ancestors 'none'", "frame-ancestors 'self'") : csp }).end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const origin = 'http://127.0.0.1:' + server.address().port;
let browser;
try {
  browser = await chromium.launch({
    ...(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {}),
    args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'],
  });
  const page = await browser.newPage({
    viewport:{width:390,height:844}, isMobile:true, hasTouch:true,
    colorScheme:'dark', reducedMotion:'reduce',
  });
  await page.addInitScript(() => {
    window.studioCspFailures = [];
    document.addEventListener('securitypolicyviolation', event => {
      window.studioCspFailures.push(event.violatedDirective + ': ' + event.blockedURI);
    });
  });
  await page.goto(origin + '/studio/#intersecao');
  assert.equal(await page.locator('html').getAttribute('lang'), 'pt-BR');
  assert.equal(await page.locator('.observatory-poster').evaluate(element =>
    getComputedStyle(element, '::after').animationName), 'none');
  assert.equal(await page.locator('.ticker p').first().evaluate(element => getComputedStyle(element).animationName), 'none');
  const fieldset = page.locator('fieldset.lens');
  const creative = fieldset.getByRole('radio', {name:'Criação'});
  const info = fieldset.getByRole('radio', {name:'Informação'});
  assert.ok(await creative.isChecked());
  assert.ok(await page.getByRole('link', {name:'Conhecer RHEA'}).first().isVisible());
  assert.equal(await page.locator('.case .info').first().isVisible(), false);
  await creative.focus();
  await page.keyboard.press('ArrowRight');
  assert.ok(await info.isChecked());
  assert.equal(await info.evaluate(input => input === document.activeElement), true);
  assert.ok(await page.getByRole('link', {name:'Ver limites de acesso'}).first().isVisible());
  assert.equal(await page.locator('.case .code').first().isVisible(), false);
  const outline = await info.evaluate(input => getComputedStyle(input.closest('label')).outlineStyle);
  assert.equal(outline,'solid');
  await page.keyboard.press('ArrowLeft');
  assert.ok(await creative.isChecked());
  const cdp = await page.context().newCDPSession(page);
  const {root:dom} = await cdp.send('DOM.getDocument');
  const fieldsetNode = await cdp.send('DOM.querySelector', {nodeId:dom.nodeId,selector:'fieldset.lens'});
  const tree = await cdp.send('Accessibility.getPartialAXTree', {nodeId:fieldsetNode.nodeId});
  assert.ok(tree.nodes.some(node => node.role?.value === 'group' &&
    node.description?.value === 'Alterne para comparar as decisões'), 'lens note is the group description');

  await page.getByRole('button', {name:'EN — Read in English'}).click();
  await page.waitForFunction(() => document.documentElement.lang === 'en');
  assert.ok(await fieldset.getByRole('radio', {name:'Creative'}).isChecked());
  assert.equal(await fieldset.getAttribute('aria-describedby'), 'studio-lens-note');
  assert.equal(await page.locator('#studio-lens-note').textContent(), 'Switch to compare decisions');
  await fieldset.getByRole('radio', {name:'Creative'}).focus();
  await page.keyboard.press('ArrowRight');
  assert.ok(await fieldset.getByRole('radio', {name:'Information'}).isChecked());
  assert.ok(await page.getByRole('link', {name:'See access boundaries'}).first().isVisible());
  assert.equal(await page.locator('.nir-process li').count(),6);
  assert.ok(await page.getByRole('heading', {name:'From wood chips to sheets'}).isVisible());

  assert.equal(await page.locator('[data-lab-motion]').isVisible(), false);
  assert.deepEqual(await page.locator('.case-link:visible').evaluateAll(links => links.map(a => a.getAttribute('href'))),
    ['/rhea/#boundaries', '/praxis/#modules']);
  assert.equal(await page.locator('.primary').innerText().then(value => value.trim()), 'Send an email');
  assert.equal(await page.locator('.sample .before').isVisible(), true);
  await page.locator('input[value="after"]').check();
  assert.equal(await page.locator('.sample .after').isVisible(), true);
  assert.equal(await page.locator('.sample .before').isVisible(), false);

  const measured = await page.evaluate(async () => {
    await document.fonts.ready;
    const mark = getComputedStyle(document.querySelector('#informacao mark'));
    const color = value => value.startsWith('#')
      ? value.slice(1).match(/../g).map(part => parseInt(part,16))
      : value.match(/[\d.]+/g).map(Number).slice(0,3);
    const lum = channels => channels.map(value => value / 255).map(value => value <= .04045
      ? value / 12.92 : ((value + .055) / 1.055) ** 2.4)
      .reduce((sum,value,i) => sum + value * [.2126,.7152,.0722][i],0);
    const a = lum(color(mark.color)), b = lum(color(mark.getPropertyValue('--mark').trim()));
    return {ratio:(Math.max(a,b)+.05)/(Math.min(a,b)+.05), width:document.documentElement.scrollWidth,
      motion:document.documentElement.dataset.motion, fonts:[...document.fonts]
        .filter(font => font.status === 'loaded').map(font => font.family),
      csp:window.studioCspFailures};
  });
  assert.ok(measured.ratio >= 4.5, 'night highlighter contrast: ' + measured.ratio);
  assert.equal(measured.width,390);
  assert.equal(measured.motion,undefined);
  assert.ok(measured.fonts.includes('StudioDisplay') && measured.fonts.includes('StudioScript'));
  assert.deepEqual(measured.csp,[]);
  if (evidence) {
    await page.locator('#intersecao').evaluate(el => el.scrollIntoView({block:'start',behavior:'instant'}));
    await page.screenshot({path:resolve(evidence,'studio-mobile.png')});
  }

  for (const [slug, name, count] of [
    ['nir', 'NIR technology', 6],
    ['sistema-editorial', 'Editorial system', 3],
    ['fluxo-de-publicacao', 'Publishing workflow', 4],
  ]) {
    await page.goto(origin + '/studio/' + slug + '/');
    await page.waitForFunction(() => document.documentElement.lang === 'en');
    assert.equal(await page.locator('h1').innerText(), name);
    assert.equal(await page.locator('details').count(), count);
    await page.locator('details:last-child summary').click();
    assert.ok(await page.locator('details:last-child p').isVisible());
    assert.equal(await page.locator('header a').getAttribute('href'), '/studio/#informacao');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
  }

  await page.goto(origin + '/studio/#praxis-shared');
  await page.locator('header details > summary').click();
  const docLink = page.locator('[data-studio-mode="documentation"]');
  const creativeLink = page.locator('[data-studio-mode="creative"]');
  await page.waitForFunction(() => document.querySelector('[data-studio-mode="documentation"]').hash === '#praxis-fluxo');
  assert.equal(await creativeLink.getAttribute('href'),'/creative/lab/#praxis');
  await docLink.click();
  await page.waitForURL('**/documentation/#praxis-fluxo');
  assert.equal(await page.locator('#voo-prismatico').count(),0);
  assert.equal(await page.locator('#praxis-fluxo').count(),1);
  await page.locator('[data-studio-return]').click();
  await page.waitForURL('**/studio/#praxis-shared');
  await page.goto(origin + '/creative/lab/#rhea');
  assert.equal(await page.locator('#curadoria').count(),0);
  assert.equal(await page.locator('#rhea').count(),1);
  await page.locator('[data-studio-return]').click();
  await page.waitForURL('**/studio/#rhea-shared');

  const flights = [];
  page.on('request', req => {
    if (/\/passage\/[^/]+\.glb\.gz$/.test(req.url())) flights.push(req.url());
  });
  await page.goto(origin + '/studio/#trajetoria');
  const passage = page.locator('.passage');
  await passage.scrollIntoViewIfNeeded();
  assert.equal(flights.length, 0);
  const cover = passage.locator('img');
  assert.equal(await cover.getAttribute('src'), '/passage/astronaut-cover-v4.webp');
  await cover.evaluate(img => img.decode());
  const proportions = await cover.evaluate(img => ({
    displayed: img.clientWidth / img.clientHeight,
    intrinsic: img.naturalWidth / img.naturalHeight,
  }));
  assert.ok(Math.abs(proportions.displayed - proportions.intrinsic) < 0.02, 'the cover keeps its proportions');
  await passage.locator('[data-flight]').tap();
  const rocket = passage.locator('canvas');
  await rocket.waitFor({state:'visible'});
  assert.deepEqual(flights.map(url => new URL(url).pathname), ['/passage/astronaut-flight-v1.glb.gz']);
  const play = passage.locator('[data-play]');
  assert.equal(await play.getAttribute('data-paused'), 'true');
  const still = await rocket.screenshot();
  await rocket.press('ArrowLeft');
  const rotated = await rocket.screenshot();
  assert.ok(!rotated.equals(still), 'rotation changes the flight view');
  await rocket.press('+');
  assert.ok(!(await rocket.screenshot()).equals(rotated), 'zoom changes the flight view');
  await play.tap();
  assert.equal(await play.getAttribute('data-paused'), 'false');
  await play.tap();
  assert.equal(await play.getAttribute('data-paused'), 'true');
  assert.deepEqual(await page.evaluate(() => window.studioCspFailures), []);
  await page.close();

  const firstPaint = await browser.newPage({viewport:{width:1100,height:760},reducedMotion:'no-preference'});
  const unexpectedModelLoads = [];
  const observatoryLoads = [];
  firstPaint.on('request', request => {
    if (request.url().endsWith('/observatory/sophia.html')) observatoryLoads.push(request.url());
    if (/three\.module|studio-sophia|studio\/sophia-v14/.test(request.url())) unexpectedModelLoads.push(request.url());
  });
  await firstPaint.addInitScript(() => {
    window.studioTransitions = [];
    // Only the Studio page itself falls back to the poster; init scripts also run in
    // the observatory iframe, which needs a real WebGL2 context.
    if (window === window.top) {
      const context = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
        return kind === 'webgl2' ? null : context.call(this,kind,...args);
      };
    }
    document.addEventListener('transitionstart', event => {
      const element = event.target;
      const phase =
        element.matches('.intro-copy .key') && event.propertyName === 'background-size' ? 'highlight'
        : element.matches('.steps') && event.pseudoElement === '::after' ? 'rail'
        : element.matches('.steps > li:first-child') && event.propertyName === 'opacity' ? 'method-first'
        : element.matches('.steps > li:last-child') && event.propertyName === 'opacity' ? 'method-last'
        : element.matches('.trajectory ol > li:first-child') && event.propertyName === 'opacity' ? 'path-first'
        : element.matches('.trajectory ol > li:last-child') && event.propertyName === 'opacity' ? 'path-last'
        : null;
      if (phase && !window.studioTransitions.some(entry => entry.phase === phase)) {
        window.studioTransitions.push({phase,ms:Math.round(performance.now())});
      }
    });
  });
  const motionFrames = [];
  const capture = evidence ? await firstPaint.context().newCDPSession(firstPaint) : null;
  if (capture) {
    capture.on('Page.screencastFrame', data => {
      motionFrames.push({timestamp:data.metadata.timestamp,still:data.data});
      capture.send('Page.screencastFrameAck',{sessionId:data.sessionId}).catch(() => {});
    });
    await capture.send('Page.startScreencast',{format:'jpeg',quality:60,maxWidth:800,maxHeight:560,everyNthFrame:2});
  }
  let release;
  const scripts = new Promise(done => { release = done; });
  await firstPaint.route('**/_astro/*.js', async route => {
    await scripts;
    await route.continue();
  });
  try {
    await firstPaint.goto(origin + '/studio/', {waitUntil:'commit'});
    await firstPaint.waitForFunction(() => performance.getEntriesByName('first-contentful-paint').length > 0);
    const initial = await firstPaint.evaluate(() => ({
      motion:document.documentElement.dataset.motion,
      highlight:getComputedStyle(document.querySelector('.intro-copy .key')).backgroundSize,
      entry:getComputedStyle(document.querySelector('.steps li')).opacity,
      rail:getComputedStyle(document.querySelector('.steps'),'::after').transform,
    }));
    assert.match(initial.highlight, /^0(?:px|%) 100%$/);
    assert.equal(initial.motion, 'on');
    assert.equal(initial.entry, '0');
    assert.equal(initial.rail, 'matrix(0, 0, 0, 1, 0, 0)');
  } finally { release(); }
  await firstPaint.locator('.intro-copy[data-shown]').waitFor();
  await firstPaint.waitForFunction(() => getComputedStyle(document.querySelector('.intro-copy .key')).backgroundSize === '100% 100%');
  await firstPaint.locator('.steps').evaluate(el => el.scrollIntoView({block:'center',behavior:'instant'}));
  await firstPaint.locator('.steps[data-shown]').waitFor();
  await firstPaint.waitForFunction(() => getComputedStyle(document.querySelector('.steps li:last-child')).opacity === '1');
  await firstPaint.locator('.trajectory ol').evaluate(el => el.scrollIntoView({block:'center',behavior:'instant'}));
  await firstPaint.locator('.trajectory ol[data-shown]').waitFor();
  await firstPaint.waitForFunction(() => getComputedStyle(document.querySelector('.trajectory ol li:last-child')).opacity === '1');
  const order = await firstPaint.evaluate(() => window.studioTransitions);
  assert.deepEqual(unexpectedModelLoads, [], 'the poster fallback must not fetch the 3D runtime');
  const rail = firstPaint.locator('.trajectory .rail').first();
  if (await firstPaint.evaluate(() => CSS.supports('animation-timeline: view()'))) {
    for (const [placement, limit, operator] of [[0.95, 0.2, 'below'], [0.25, 0.8, 'above']]) {
      await rail.evaluate((element, fraction) => {
        const top = scrollY + element.getBoundingClientRect().top - innerHeight * fraction;
        scrollTo({ top, behavior: 'instant' });
      }, placement);
      await firstPaint.waitForFunction(([threshold, comparison]) => {
        const element = document.querySelector('.trajectory .rail');
        const progress = new DOMMatrix(getComputedStyle(element).transform).d;
        return comparison === 'below' ? progress < threshold : progress > threshold;
      }, [limit, operator]);
    }
  }
  assert.deepEqual(order.map(event => event.phase), ['highlight','rail','method-first','method-last','path-first','path-last']);
  await firstPaint.locator('#intersecao').evaluate(el => el.scrollIntoView({behavior:'instant'}));
  const poster = firstPaint.locator('.observatory-poster');
  await poster.waitFor();
  await firstPaint.waitForFunction(() => getComputedStyle(
    document.querySelector('.observatory-poster'), '::after').animationName === 'observatory-twinkle');
  assert.deepEqual(observatoryLoads, [], 'Observatory loads only after activation');
  await firstPaint.locator('[data-observatory-start]').click();
  const scene = firstPaint.frameLocator('[data-observatory] iframe');
  const frameErrors = [];
  firstPaint.on('console', msg => { if (msg.type() === 'error') frameErrors.push(msg.text()); });
  firstPaint.on('pageerror', err => frameErrors.push(err.message));
  try { await scene.locator('body.ready').waitFor({ timeout: 20000 }); }
  catch (err) { console.error('Observatory diagnostics', frameErrors, await firstPaint.locator('[data-observatory] iframe').getAttribute('src')); throw err; }
  assert.equal(observatoryLoads.length, 1);
  const lens = scene.locator('#lens');
  await lens.click();
  assert.equal(await lens.getAttribute('aria-pressed'), 'true');
  assert.ok(await scene.locator('#plus').isDisabled());
  await scene.locator('#reset').click();
  assert.equal(await lens.getAttribute('aria-pressed'), 'false');
  assert.ok(await scene.locator('#plus').isEnabled());
  await scene.locator('#play').click();
  assert.equal(await scene.locator('#play').innerText(), 'Reproduzir');
  assert.deepEqual(await firstPaint.locator('.case-link:visible').evaluateAll(links => links.map(a => a.getAttribute('href'))),
    ['/rhea/', '/praxis/']);
  if (capture) {
    await capture.send('Page.stopScreencast');
    const rows = [];
    for (const [index, frame] of motionFrames.entries()) {
      const filename = 'motion-' + String(index).padStart(4,'0') + '.jpg';
      await writeFile(resolve(evidence,filename),Buffer.from(frame.still,'base64'));
      rows.push({filename,timestamp:frame.timestamp});
    }
    await writeFile(resolve(evidence,'motion.json'),JSON.stringify({order,frames:rows},null,2));
  }
  console.log('Studio Chromium: lens, keyboard, AX note, English, context links, CSP, reduced motion, fonts and first paint.');
  console.log('Night highlight contrast: ' + measured.ratio.toFixed(2) + ':1.');
} finally {
  await browser?.close();
  await new Promise(done => server.close(done));
}
