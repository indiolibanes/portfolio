import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { chromium } from 'playwright';
import sharp from 'sharp';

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
    const file = pathname === '/observatory/sophia' ? pathname + '.html' : pathname;
    const filename = resolve(root, '.' + file, file.endsWith('/') ? 'index.html' : '');
    if (!filename.startsWith(root + sep)) {
      res.writeHead(403).end();
      return;
    }
    const body = await readFile(filename);
    res.writeHead(200, { 'Content-Type':mime[extname(filename)] ?? 'application/octet-stream',
      'Content-Security-Policy': csp, 'X-Frame-Options': 'DENY' }).end(body);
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
  const privateHost = 'https://private.horologiarius.com';
  const olympusHost = 'https://olympus.indiolibanes.dev';
  const scriniumUrl = olympusHost + '/rhea/scrinium/';
  const expectedTools = ['gdrive', 'mega', 'iris', 'library', 'scrinium', '#assistente']
    .map(tool => tool === 'scrinium' ? scriniumUrl : new URL(tool, olympusHost + '/rhea/').href);
  for (const width of [390, 1280]) {
    const rhea = await browser.newPage({ viewport:{width,height:844}, reducedMotion:'reduce' });
    const privateRequests = [];
    await rhea.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.origin === origin) return route.continue();
      if (url.origin === privateHost || url.origin === olympusHost || url.hostname === 'drive.google.com' || url.hostname.endsWith('.googleapis.com')) {
        privateRequests.push({ url:url.href, navigation:route.request().isNavigationRequest() });
        return route.fulfill({ body:'Simulated private sign-in', contentType:'text/plain' });
      }
      return route.abort();
    });
    assert.equal((await rhea.goto(origin + '/olympus/#workspace')).status(), 200);
    const tools = rhea.locator('#workspace');
    assert.equal(await tools.getByRole('heading', { name:'Olympus tools' }).count(), 1);
    const links = tools.getByRole('link');
    assert.deepEqual(await links.evaluateAll(items => items.map(item => item.href)), expectedTools);
    assert.equal(await rhea.getByRole('link', { name:/Open private workspace/ }).getAttribute('href'), olympusHost + '/rhea/');
    assert.equal(await rhea.locator('a[href^="' + privateHost + '/rhea"]').count(), 0);
    assert.ok(await rhea.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    for (const icon of await tools.locator('img').all()) {
      await icon.scrollIntoViewIfNeeded();
      await rhea.waitForFunction(src => [...document.images].some(image =>
        image.getAttribute('src') === src && image.complete && image.naturalWidth > 0), await icon.getAttribute('src'));
    }
    await rhea.getByRole('button', { name:'Ler esta página em português' }).click();
    await tools.getByRole('heading', { name:'Ferramentas do Olympus' }).waitFor();
    assert.deepEqual(privateRequests, [], 'the portfolio must not contact Drive, Private or Olympus on load');
    await tools.getByRole('link', { name:/Scrinium/ }).click();
    assert.deepEqual(privateRequests, [{ url:scriniumUrl, navigation:true }]);
    await rhea.goto(origin + '/olympus/');
    await rhea.getByRole('link', { name:/Open private workspace|Abrir espaço privado/ }).click();
    assert.deepEqual(privateRequests, [
      { url:scriniumUrl, navigation:true },
      { url:olympusHost + '/rhea/', navigation:true },
    ]);
    assert.equal((await rhea.goto(origin + '/rhea/gdrive/')).status(), 404);
    assert.equal((await rhea.goto(origin + '/rhea/scrinium/')).status(), 404);
    await rhea.close();
  }
  console.log('RHEA Chromium: bilingual tools, icons, viewport widths, protected Olympus navigation and no public workspace routes.');

  if ((process.env.CF_PAGES_BRANCH || process.env.GITHUB_HEAD_REF || process.env.GITHUB_REF_NAME) === 'preview/olympus-private-interface') {
    for (const width of [390, 1280]) {
      const olympus = await browser.newPage({ viewport:{width,height:844}, reducedMotion:'reduce' });
      const outbound = [];
      await olympus.route('**/*', async route => {
        const req = route.request();
        if (new URL(req.url()).origin === origin) return route.continue();
        outbound.push(req.url());
        return route.fulfill({body:'Protected workspace fixture',contentType:'text/plain'});
      });
      assert.equal((await olympus.goto(origin + '/olympus-rehearsal/')).status(),200);
      assert.equal(await olympus.getByRole('heading',{name:'RHEA',exact:true}).count(),1);
      assert.ok(await olympus.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      const nav = olympus.getByRole('navigation',{name:'Navegação da RHEA',exact:true}).filter({visible:true});
      assert.equal(await nav.getByRole('link').count(),8);
      assert.deepEqual(outbound,[]);
      if (width === 390) await olympus.locator('.mobile-nav summary').click();
      await olympus.getByRole('button',{name:'Tom Marfim',exact:true}).filter({visible:true}).click();
      assert.equal(await olympus.locator('html').getAttribute('data-tone'),'marfim');
      if (width === 390) await olympus.locator('.mobile-nav summary').click();
      await nav.getByRole('link',{name:'Scrinium',exact:true}).click();
      assert.deepEqual(outbound,['https://private.horologiarius.com/rhea/scrinium']);
      await olympus.close();
    }
    console.log('Olympus Chromium: navegação do Private, tons, celular/desktop e nenhum acesso externo automático.');
  }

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
    ['/olympus/#boundaries', '/praxis/#modules']);
  assert.ok(await page.getByRole('link', {name:'Email', exact:true}).isVisible());
  assert.ok(await page.getByRole('link', {name:'WhatsApp', exact:true}).isVisible());
  await page.locator('.next').getByRole('link', {name:'Get in touch'}).click();
  await page.waitForURL('**/studio/#contato');
  assert.equal(await page.locator('.contact-cue').innerText(), '👆');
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
  const rocket = passage.locator('canvas');
  await rocket.tap();
  await passage.and(page.locator('[data-ready]')).waitFor();
  assert.deepEqual(flights.map(url => new URL(url).pathname), ['/passage/astronaut-flight-v1.glb.gz']);
  const still = await rocket.screenshot();
  assert.ok((await rocket.screenshot()).equals(still), 'reduced motion keeps the flight paused');
  await rocket.press('ArrowLeft');
  const rotated = await rocket.screenshot();
  assert.ok(!rotated.equals(still), 'rotation changes the flight view');
  await rocket.press('+');
  assert.ok(!(await rocket.screenshot()).equals(rotated), 'zoom changes the flight view');
  await rocket.press('Space');
  const resumed = await rocket.screenshot();
  await page.waitForTimeout(350);
  assert.ok(!(await rocket.screenshot()).equals(resumed), 'Space resumes playback');
  await rocket.press('Space');

  const observatoryRequests = [];
  page.on('request', req => {
    if (/sophia[^/]*\.glb[^/]*\.gz$/.test(req.url())) observatoryRequests.push(req.url());
  });
  await page.goto(origin + '/studio/#intersecao');
  const observatory = page.locator('[data-observatory]');
  const lunarCanvas = observatory.locator('canvas');
  await observatory.scrollIntoViewIfNeeded();
  assert.deepEqual(observatoryRequests, [], 'reduced motion keeps the observatory poster until activation');
  await lunarCanvas.tap();
  await observatory.and(page.locator('[data-ready]')).waitFor();
  assert.equal(observatoryRequests.length, 1);
  assert.equal(await observatory.locator('iframe, button').count(), 0);
  assert.equal(await lunarCanvas.getAttribute('aria-label'), 'Sophia’s lunar observatory');
  await lunarCanvas.press('Home');
  const wide = await lunarCanvas.screenshot();
  await lunarCanvas.press('L');
  assert.ok(await observatory.evaluate(el => el.classList.contains('lens')));
  const lunarView = await lunarCanvas.screenshot();
  assert.ok(!lunarView.equals(wide), 'the telescope brings the Moon into view');
  await lunarCanvas.press('ArrowRight');
  const panned = await lunarCanvas.screenshot();
  assert.ok(!panned.equals(lunarView), 'the optical view can pan across the sky');
  await lunarCanvas.press('+');
  assert.ok(!(await lunarCanvas.screenshot()).equals(panned), 'keyboard zoom works through the telescope');
  await lunarCanvas.press('Home');
  const [initialPixels, resetPixels] = await Promise.all([wide, await lunarCanvas.screenshot()]
    .map(shot => sharp(shot).raw().toBuffer()));
  assert.ok(resetPixels.length === initialPixels.length &&
    resetPixels.every((value, i) => Math.abs(value - initialPixels[i]) <= 1),
  'Home restores the initial lunar framing to within raster rounding');

  const {x, y, width, height} = await lunarCanvas.boundingBox();
  const touch = (type, offsets) => cdp.send('Input.dispatchTouchEvent', {
    type,
    touchPoints: offsets.map((offset, id) => ({ x: x + width / 2 + offset, y: y + height / 2, id })),
  });
  await touch('touchStart', [-24, 24]);
  await touch('touchMove', [-60, 60]);
  await touch('touchEnd', []);
  assert.ok(!(await lunarCanvas.screenshot()).equals(wide), 'a mobile pinch changes the lunar framing');
  await lunarCanvas.press('Home');
  for (let i = 0; i < 2; i++) {
    await touch('touchStart', [0]);
    await touch('touchEnd', []);
  }
  await observatory.and(page.locator('.lens')).waitFor();
  const lunarBeforePinch = await lunarCanvas.screenshot();
  await touch('touchStart', [-24, 24]);
  await touch('touchMove', [-60, 60]);
  await touch('touchEnd', []);
  assert.ok(!(await lunarCanvas.screenshot()).equals(lunarBeforePinch), 'a mobile pinch zooms through the telescope');
  assert.deepEqual(await page.evaluate(() => window.studioCspFailures), []);
  await page.close();

  const firstPaint = await browser.newPage({viewport:{width:1100,height:760},reducedMotion:'no-preference'});
  const unexpectedModelLoads = [];
  firstPaint.on('request', request => {
    if (/three\.module|studio-sophia|studio\/sophia-v14/.test(request.url())) unexpectedModelLoads.push(request.url());
  });
  await firstPaint.addInitScript(() => {
    window.studioTransitions = [];
    const context = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return kind === 'webgl2' ? null : context.call(this,kind,...args);
    };
    document.addEventListener('transitionstart', event => {
      const element = event.target;
      const phase =
        element.matches('#headline') && event.propertyName === 'opacity' ? 'title'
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
      neon:getComputedStyle(document.querySelector('#headline span')).animationName,
      entry:getComputedStyle(document.querySelector('.steps li')).opacity,
      rail:getComputedStyle(document.querySelector('.steps'),'::after').transform,
    }));
    assert.equal(initial.neon, 'studio-neon');
    assert.equal(initial.motion, 'on');
    assert.equal(initial.entry, '0');
    assert.equal(initial.rail, 'matrix(0, 0, 0, 1, 0, 0)');
  } finally { release(); }
  const headline = firstPaint.locator('#headline.is-in span').first();
  await headline.waitFor();
  const colorPhase = await headline.evaluate(element => getComputedStyle(element).backgroundPosition);
  await firstPaint.waitForFunction(previous =>
    getComputedStyle(document.querySelector('#headline span')).backgroundPosition !== previous, colorPhase);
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
  assert.deepEqual(order.map(event => event.phase), ['title','rail','method-first','method-last','path-first','path-last']);
  await firstPaint.locator('#intersecao').evaluate(el => el.scrollIntoView({behavior:'instant'}));
  const poster = firstPaint.locator('.observatory-poster');
  await poster.waitFor();
  await firstPaint.waitForFunction(() => getComputedStyle(
    document.querySelector('.observatory-poster'), '::after').animationName === 'observatory-twinkle');
  assert.equal(await firstPaint.locator('[data-observatory][data-ready]').count(), 0);
  assert.deepEqual(await firstPaint.locator('.case-link:visible').evaluateAll(links => links.map(a => a.getAttribute('href'))),
    ['/olympus/', '/praxis/']);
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
  await firstPaint.close();
  const desktop = await browser.newPage({ viewport:{width:1280,height:900}, reducedMotion:'no-preference' });
  const errors = [];
  desktop.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  desktop.on('pageerror', err => errors.push(err.message));
  await desktop.goto(origin + '/studio/');
  const stage = desktop.locator('[data-studio-fox]');
  await stage.and(desktop.locator('[data-dance="jazz"]')).waitFor();
  assert.equal(await stage.locator('button').count(), 0);
  await stage.evaluate(el => {
    const changes = [];
    window.studioCostumeChanges = changes;
    new MutationObserver(() => {
      changes.push([el.dataset.dance, Number(el.querySelector('.curtain').style.getPropertyValue('--curtain'))]);
    }).observe(el, {attributes:true, attributeFilter:['data-dance']});
  });
  // Software WebGL advances the animation more slowly when its frame time exceeds the pose delta cap.
  await stage.and(desktop.locator('[data-dance="moonwalk"]')).waitFor({timeout:55000});
  await stage.and(desktop.locator('[data-dance="jazz"]')).waitFor({timeout:55000});
  assert.deepEqual(await desktop.evaluate(() => window.studioCostumeChanges.slice(0, 2)),
    [['moonwalk', 1], ['jazz', 1]], 'the panels fully cover both costume swaps');
  await desktop.waitForFunction(() => document.querySelector('.curtain').style.getPropertyValue('--curtain') === '0');
  await desktop.locator('[data-observatory]').scrollIntoViewIfNeeded();
  await desktop.locator('[data-observatory][data-ready]').waitFor();
  assert.equal(await desktop.locator('[data-observatory] iframe').count(), 0);
  const desktopLunar = desktop.locator('[data-observatory] canvas');
  await desktopLunar.press('Space');
  await desktopLunar.press('Home');
  const startingView = await desktopLunar.screenshot();
  const bounds = await desktopLunar.boundingBox();
  await desktop.mouse.move(bounds.x + bounds.width * .4, bounds.y + bounds.height * .45);
  await desktop.mouse.down();
  await desktop.mouse.move(bounds.x + bounds.width * .65, bounds.y + bounds.height * .6, { steps: 5 });
  await desktop.mouse.up();
  assert.ok(!(await desktopLunar.screenshot()).equals(startingView), 'drag orbits the lunar scene');
  await desktopLunar.dblclick();
  assert.ok(await desktop.locator('[data-observatory].lens').count());
  const beforeWheel = await desktopLunar.screenshot();
  await desktop.mouse.wheel(0, -580);
  await desktop.waitForFunction(() => document.activeElement === document.querySelector('[data-observatory] canvas'));
  assert.ok(!(await desktopLunar.screenshot()).equals(beforeWheel), 'wheel zoom works through the telescope');
  await desktop.goto(origin + '/observatory/sophia');
  await desktop.locator('main[data-ready]').waitFor();
  await desktop.getByRole('button', {name:'Pela luneta'}).click();
  assert.ok(await desktop.locator('main.lens').count());
  assert.deepEqual(errors, []);
  console.log('Studio Chromium: lens, keyboard, AX note, English, context links, CSP, reduced motion, fonts and first paint.');
  console.log('Night highlight contrast: ' + measured.ratio.toFixed(2) + ':1.');
} finally {
  await browser?.close();
  await new Promise(done => server.close(done));
}
