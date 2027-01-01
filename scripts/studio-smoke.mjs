import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { chromium } from 'playwright';
import sharp from 'sharp';

const root = resolve('dist');
const evidence = process.env.STUDIO_EVIDENCE_DIR;
const writingEvidence = process.env.WRITING_EVIDENCE_DIR;
if(writingEvidence) await mkdir(writingEvidence,{recursive:true});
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
  // Studio's essay cover belongs to a separate deployment. Keep the browser
  // suite independent of that host's availability without masking other errors.
  const essaysOrigin = new URL(process.env.PUBLIC_ESSAYS_URL || 'https://parallaxis.indiolibanes.dev/');
  if (essaysOrigin.hostname === 'essays.indiolibanes.dev') {
    essaysOrigin.hostname = 'parallaxis.indiolibanes.dev';
    essaysOrigin.protocol = 'https:';
  }
  const essayCover = new URL('/media/wuthering-waves-3-6.webp', essaysOrigin).href;
  const coverFixture = await sharp({
    create: { width: 960, height: 600, channels: 3, background: '#362845' },
  }).webp().toBuffer();
  async function studioPage(options) {
    const page = await browser.newPage(options);
    await page.route(essayCover, route =>
      route.fulfill({body:coverFixture, contentType:'image/webp'}));
    return page;
  }
  // The Writing landing is independently shareable, including the currency and
  // the quote link of each package. Test the real built page at narrow widths.
  const writingPackages = [
    ['proofreading', 80, 20, 'Revisão textual e acadêmica', 'Text and academic editing', 'Revisar meu texto', 'Review my text', 'Número aproximado de palavras:', 'Approximate word count:'],
    ['editing', 120, 30, 'Redação e edição de conteúdo', 'Content writing and editing', 'Desenvolver meu conteúdo', 'Develop my content', 'Briefing ou texto atual:', 'Brief or existing text:'],
    ['creative-writing', 150, 40, 'Escrita criativa', 'Creative writing', 'Dar vida à minha ideia', 'Bring my idea to life', 'Gênero e formato:', 'Genre and format:'],
    ['documentation', 150, 40, 'Documentação técnica', 'Technical documentation', 'Documentar meu projeto', 'Document my project', 'Produto ou processo:', 'Product or process:'],
    ['website-review', 250, 65, 'Revisão de interfaces e QA funcional', 'Interface review and functional QA', 'Avaliar meu site', 'Review my website', 'Endereço do site:', 'Website URL:'],
    ['script', 120, 30, 'Roteiros', 'Short scripts', 'Criar meu roteiro', 'Develop my script', 'Plataforma e duração:', 'Platform and duration:'],
  ];
  for (const width of [320, 390, 1280]) {
    const writing = await browser.newPage({ viewport:{width,height:844}, locale:'pt-BR', reducedMotion:'reduce' });
    const failures = [];
    writing.on('pageerror', error => failures.push(error.message));
    writing.on('console', msg => {if(msg.type()==='error' && /THREE\.WebGLProgram|shader error|VALIDATE_STATUS/.test(msg.text())) failures.push(msg.text());});
    const outbound = [];
    await writing.route('**/*', async route => {
      if (new URL(route.request().url()).origin === origin) return route.continue();
      outbound.push(route.request().url());
      return route.abort();
    });
    assert.equal((await writing.goto(origin + '/writing/')).status(), 200);
    await writing.locator('html[lang="pt-BR"]').waitFor();
    assert.match(await writing.locator('meta[name="robots"]').getAttribute('content'), /noindex/);
    assert.equal(await writing.locator('.package-card').count(), 11);
    assert.equal(await writing.locator('.chapter').count(), 3);
    assert.equal(await writing.locator('.work, .sample-card, #projetos, #metodo, #contact, .faq').count(), 0);
    assert.equal(await writing.locator('[data-scribe] canvas').count(), 1);
    assert.equal(await writing.locator('.book-art img').count(), 0);
    const validateLanguage = async (lang) => {
      const pt = lang === 'pt';
      await writing.locator('html[data-lang="' + lang + '"]').waitFor();
      const normalize = value => value.replace(/\s+/g, ' ').trim();
      const prefix = pt ? 'R$ ' : 'USD ';
      assert.equal(normalize(await writing.locator('[data-starting-price]').innerText()), prefix + (pt ? 80 : 20));
      assert.equal(await writing.locator('a[data-quote]:visible').count(), 13);
      assert.ok((await writing.locator('a[data-quote="closing"]:visible').innerText()).includes(pt ? 'Descrever meu projeto' : 'Describe my project'));
      assert.equal(await writing.locator('[data-l="' + (pt ? 'en' : 'pt') + '"]:visible').count(), 0);
      assert.equal(await writing.locator('[data-package="formatting"]').count(), 0);
      const ctaNames = new Set();
      for (const [id, brl, usd, ptName, enName, ptCta, enCta, ptBrief, enBrief] of writingPackages) {
        const card = writing.locator('[data-package="' + id + '"]');
        const title = pt ? ptName : enName;
        assert.equal(normalize(await card.getByRole('heading').innerText()), title);
        assert.equal(normalize(await card.locator('[data-price]').innerText()), prefix + (pt ? brl : usd));
        const link = card.locator('a[data-quote]:visible');
        const cta = pt ? ptCta : enCta;
        assert.equal(await link.getAttribute('aria-label'), cta);
        assert.ok((await link.innerText()).includes(cta));
        ctaNames.add(cta);
        const href = new URL(await link.getAttribute('href'));
        assert.equal(href.protocol, 'mailto:');
        assert.equal(href.searchParams.get('subject'), (pt ? 'Orçamento — ' : 'Quote request — ') + title);
        assert.ok(href.searchParams.get('body').includes(title));
        assert.ok(href.searchParams.get('body').includes(pt ? 'Prazo desejado:' : 'Preferred deadline:'));
        assert.ok(href.searchParams.get('body').includes(pt ? ptBrief : enBrief));
        assert.ok(await link.evaluate(el => el.getBoundingClientRect().width <= el.parentElement.getBoundingClientRect().width));
      }
      assert.equal(ctaNames.size, 6);
      for (const id of ['editorial-curation', 'information-architecture', 'automation-design', 'creative-direction', 'interface-prototyping']) {
        const card = writing.locator('[data-package="' + id + '"]');
        assert.equal(await card.locator('[data-price]').count(), 0, 'custom projects do not advertise invented prices');
        assert.equal(normalize(await card.locator('.rate').innerText()), pt ? 'Sob orçamento' : 'Custom quote');
        const link = card.locator('a[data-quote]:visible');
        const href = new URL(await link.getAttribute('href'));
        assert.equal(href.protocol, 'mailto:');
        assert.equal(href.searchParams.get('subject'), (pt ? 'Orçamento — ' : 'Quote request — ') + normalize(await card.getByRole('heading').innerText()));
        assert.ok(href.searchParams.get('body').includes(pt ? 'Prazo desejado:' : 'Preferred deadline:'));
      }

      const custom = writing.locator('a[data-quote="custom"]:visible');
      assert.ok((await custom.innerText()).includes(pt ? 'Solicitar orçamento por e-mail' : 'Request a quote by email'));
      assert.ok(await writing.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Writing fits ' + width + 'px in ' + lang);
    };
    await validateLanguage('pt');
    await writing.getByRole('link', {name:'Ver serviços e preços'}).click();
    assert.equal(new URL(writing.url()).hash, '#pricing');
    await writing.getByRole('button', {name:'EN, English',exact:true}).click();
    await validateLanguage('en');
    assert.equal(new URL(writing.url()).searchParams.get('lang'), 'en');
    assert.equal(new URL(writing.url()).hash, '#pricing');
    await writing.reload();
    await validateLanguage('en');
    await writing.goto(origin + '/writing/?lang=pt');
    await validateLanguage('pt');
    assert.match(await writing.locator('.scope-note').innerText(), /sem substituir a autoria/);
    if (width === 1280) {
      await writing.locator('[data-scribe]').scrollIntoViewIfNeeded();
      await writing.locator('[data-scribe][data-ready]').waitFor({timeout:60000});
      assert.equal(await writing.locator('[data-scribe]').getAttribute('data-floor-sheets'), '42');
      assert.equal(await writing.locator('[data-scribe-toggle]').getAttribute('aria-pressed'), 'true');
      const ink = await writing.locator('[data-scribe]').getAttribute('data-ink');
      await writing.waitForTimeout(300);
      assert.equal(await writing.locator('[data-scribe]').getAttribute('data-ink'), ink, 'reduced motion is static');
      const scribeImage = await writing.locator('[data-scribe]').screenshot({...(writingEvidence?{path:resolve(writingEvidence,'writing-scribe.png')}:{} )});
      const {data:scribePixels,info:scribeInfo}=await sharp(scribeImage).removeAlpha().raw().toBuffer({resolveWithObject:true});
      let nearBlack=0,nearWhite=0;
      for(let i=0;i<scribePixels.length;i+=scribeInfo.channels){
        const luminance=.2126*scribePixels[i]+.7152*scribePixels[i+1]+.0722*scribePixels[i+2];
        if(luminance<12)nearBlack++;
        if(luminance>247)nearWhite++;
      }
      const pixelCount=scribeInfo.width*scribeInfo.height;
      assert.ok(nearBlack/pixelCount<.91,'The candlelit composition has visible tonal detail');
      assert.ok(nearWhite/pixelCount<.085,'The candlelit composition is not washed out');
      await writing.locator('[data-scribe-toggle]').click();
      await writing.waitForFunction(() => document.querySelector('[data-scribe]').dataset.phase === 'throw', undefined, {timeout:60000});
      if(writingEvidence) {
        await writing.locator('[data-scribe-toggle]').click();
        await writing.locator('[data-scribe]').screenshot({path:resolve(writingEvidence,'writing-scribe-throw.png')});
        await writing.locator('[data-scribe-toggle]').click();
      }
      await writing.waitForFunction(() => Number(document.querySelector('[data-scribe]').dataset.landed) >= 1, undefined, {timeout:60000});
      await writing.locator('[data-scribe-toggle]').click();
      assert.equal(await writing.locator('[data-scribe-toggle]').getAttribute('aria-pressed'), 'true');
    }
    assert.deepEqual(outbound, [], 'Writing makes no external requests on load or language change');
    assert.deepEqual(failures, []);
    if (writingEvidence) await writing.screenshot({path:resolve(writingEvidence,'writing-' + width + '.png'),fullPage:true});
    if (evidence) await writing.screenshot({path:resolve(evidence,'writing-' + width + '.png'),fullPage:true});
    await writing.close();
  }
  const englishWriting = await browser.newPage({viewport:{width:390,height:844}, locale:'en-US', reducedMotion:'no-preference'});
  await englishWriting.goto(origin + '/writing/');
  await englishWriting.locator('html[lang="en"]').waitFor();
  assert.match(await englishWriting.locator('[data-starting-price]').innerText(), /USD\s+20/);
  const creativeCard = englishWriting.locator('[data-package="creative-writing"]');
  assert.match(await creativeCard.locator('[data-price]').innerText(), /USD\s+40/);
  await creativeCard.scrollIntoViewIfNeeded();
  await creativeCard.locator('a[data-quote]:visible').focus();
  assert.match(await creativeCard.locator('[data-price]').innerText(), /USD\s+40/, 'displayed quote must never count up from zero');
  await englishWriting.close();
  const staticWriting = await browser.newPage({viewport:{width:320,height:844},javaScriptEnabled:false});
  await staticWriting.goto(origin + '/writing/');
  assert.equal(await staticWriting.locator('html').getAttribute('lang'), 'pt-BR');
  assert.equal(await staticWriting.locator('.package-card:visible').count(),11);
  await staticWriting.waitForFunction(() => document.querySelector('[data-scribe-poster]').naturalWidth > 0);
  assert.equal(await staticWriting.locator('[data-scribe-canvas]').getAttribute('aria-hidden'),'true');
  assert.equal(await staticWriting.locator('a[data-quote]:visible').count(),13);
  assert.ok(await staticWriting.locator('[data-package="proofreading"] a:visible').getAttribute('href'));
  await staticWriting.close();
  console.log('Writing Chromium: six priced packages, five custom quotes, three practices, two currencies, locale links, quote drafts, original candlelit scribe loop, reduced motion, responsive layout and no external requests.');

  const privateHost = 'https://private.horologiarius.com';
  const olympusHost = 'https://olympus.indiolibanes.dev';
  const scriniumUrl = olympusHost + '/rhea/scrinium/';
  const expectedTools = ['gdrive', 'mega', 'iris', 'library', 'acervo', 'scrinium', 'arca', '#assistente']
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
    assert.equal(await rhea.getByRole('link', {name:'Download Android APK (alpha)'}).getAttribute('href'),
      'https://github.com/indiolibanes/Olympus/releases');
    assert.ok(await rhea.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    for (const icon of await tools.locator('img').all()) {
      await icon.scrollIntoViewIfNeeded();
      await rhea.waitForFunction(src => [...document.images].some(image =>
        image.getAttribute('src') === src && image.complete && image.naturalWidth > 0), await icon.getAttribute('src'));
    }
    await rhea.getByRole('button', { name:'Ler esta página em português' }).click();
    await tools.getByRole('heading', { name:'Ferramentas do Olympus' }).waitFor();
    assert.equal(await rhea.getByRole('link', {name:'Baixar APK para Android (alpha)'}).getAttribute('href'),
      'https://github.com/indiolibanes/Olympus/releases');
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

  const page = await studioPage({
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
  await page.goto(origin + '/studio/?lang=en');
  await page.waitForFunction(() => document.documentElement.lang === 'en');
  await page.goto(origin + '/studio/?lang=pt#intersecao');
  await page.waitForFunction(() => document.documentElement.lang === 'pt-BR');
  assert.equal(await page.locator('body > header > nav').isVisible(), false);
  const mobileMenu = page.locator('.section-menu');
  await mobileMenu.locator('summary').click();
  assert.equal(await mobileMenu.getByRole('link').count(), 7);
  assert.ok(await mobileMenu.getByRole('link').first().evaluate(a => a.getBoundingClientRect().height >= 44));
  await mobileMenu.locator('summary').press('Escape');
  assert.equal(await mobileMenu.getAttribute('open'), null);
  assert.equal(await page.locator('.observatory-poster').evaluate(element =>
    getComputedStyle(element, '::after').animationName), 'none');
  const fieldset = page.locator('fieldset.lens');
  const creative = fieldset.getByRole('radio', {name:'Criação'});
  const info = fieldset.getByRole('radio', {name:'Informação'});
  assert.ok(await creative.isChecked());
  assert.ok(await page.getByRole('link', {name:'Conhecer Olympus'}).first().isVisible());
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

  const essay = page.locator('#escrita .project[data-essay-pt$="/3-6-review/"]');
  assert.equal(await essay.count(), 1);
  assert.equal(await essay.locator('img').getAttribute('src'), essayCover);
  assert.equal(new URL(await page.locator('#escrita .more').getAttribute('href')).hostname, essaysOrigin.hostname);
  assert.equal(await page.locator('.writing-promo a').getAttribute('href'), '/writing/?lang=pt#pricing');
  assert.equal(await page.locator('img.shot[alt=""]').count(), 0);
  assert.equal(await page.locator('.case-preview-neutral:visible').count(), 2);
  assert.equal(await page.locator('.case-preview-en:visible').count(), 0);
  assert.ok(await essay.locator('img').getAttribute('alt'));
  await essay.scrollIntoViewIfNeeded();
  await essay.locator('img').evaluate(img => img.decode());
  assert.ok(await essay.locator('img').evaluate(img => img.naturalWidth > 0));
  assert.equal(new URL(await essay.getAttribute('href')).pathname, '/3-6-review/');
  await page.getByRole('button', {name:'EN — Read in English'}).click();
  await page.waitForFunction(() => document.documentElement.lang === 'en');
  assert.ok(await fieldset.getByRole('radio', {name:'Creative'}).isChecked());
  await fieldset.getByRole('radio', {name:'Creative'}).focus();
  await page.keyboard.press('ArrowRight');
  assert.ok(await fieldset.getByRole('radio', {name:'Information'}).isChecked());
  assert.ok(await page.getByRole('link', {name:'See access boundaries'}).first().isVisible());

  assert.equal(new URL(await essay.getAttribute('href')).pathname, '/3-6-review-en/');
  assert.equal(new URL(page.url()).searchParams.get('lang'), 'en');
  assert.equal(await page.locator('.writing-promo a').getAttribute('href'), '/writing/?lang=en#pricing');
  assert.equal(await page.locator('#formatos [data-writing-link]').getAttribute('href'), '/writing/?lang=en#pricing');
  assert.equal(await page.locator('.case-preview-neutral:visible').count(), 0);
  assert.equal(await page.locator('.case-preview-en:visible').count(), 2);
  assert.deepEqual(await page.locator('.case-link:visible').evaluateAll(links => links.map(a => a.getAttribute('href'))),
    ['/olympus/#boundaries', '/praxis/#modules']);
  assert.ok(await page.getByRole('link', {name:'Email', exact:true}).isVisible());
  assert.ok(await page.getByRole('link', {name:'WhatsApp', exact:true}).isVisible());
  assert.equal(await page.locator('.sample .before').isVisible(), true);
  await page.locator('input[value="after"]').check();
  assert.equal(await page.locator('.sample .after').isVisible(), true);
  assert.equal(await page.locator('.sample .before').isVisible(), false);

  const measured = await page.evaluate(async () => {
    await document.fonts.ready;
    return {width:document.documentElement.scrollWidth,
      motion:document.documentElement.dataset.motion, fonts:[...document.fonts]
        .filter(font => font.status === 'loaded').map(font => font.family),
      csp:window.studioCspFailures,
      ratio: (() => {
        const style = getComputedStyle(document.querySelector('#headline'));
        const luminance = hex => {
          const channels = hex.trim().slice(1).match(/../g).map(value => parseInt(value, 16) / 255);
          const [r, g, b] = channels.map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
          return .2126 * r + .7152 * g + .0722 * b;
        };
        const paper = luminance(style.getPropertyValue('--paper'));
        return Math.min(...['--neon-violet', '--neon-pink', '--neon-blue'].map(name =>
          (luminance(style.getPropertyValue(name)) + .05) / (paper + .05)));
      })()};
  });
  assert.equal(measured.width,390);
  assert.equal(measured.motion,undefined);
  assert.ok(measured.fonts.includes('StudioDisplay'));
  assert.ok(measured.fonts.includes('StudioReading'));
  assert.ok(measured.fonts.includes('StudioBook'));
  assert.ok(measured.ratio >= 4.5, 'night title colors meet the AA normal-text contrast threshold');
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
  await page.locator('header .controls details > summary').click();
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
  assert.equal(await cover.getAttribute('src'), '/passage/astronaut-cover-v5.webp');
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
  assert.equal(await page.locator('#observatory-help .scene-help-pointer').first().isVisible(), false);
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
  const cdp = await page.context().newCDPSession(page);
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

  for (const [width, height] of [[390, 844], [1280, 712]]) {
    const hero = await studioPage({ viewport: {width, height}, reducedMotion: 'reduce' });
    await hero.goto(origin + '/studio/?lang=pt');
    await hero.locator('.hero-actions').waitFor();
    const bounds = await hero.locator('.hero-actions').boundingBox();
    assert.ok(bounds && bounds.y >= 0 && bounds.y + bounds.height <= height, 'commercial CTAs are above the fold at ' + width);
    assert.equal(await hero.locator('.hero-actions a').count(), 2);
    assert.equal(await hero.locator('img[src=""], a[href=""]').count(), 0);
    assert.ok(await hero.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await hero.close();
  }

  const firstPaint = await studioPage({viewport:{width:1100,height:760},reducedMotion:'no-preference'});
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
        : element.matches('#escrita-1') && event.propertyName === 'opacity' ? 'essay'
        : element.matches('#processo .sample') && event.propertyName === 'opacity' ? 'example'
        : element.matches('#trajetoria .passage') && event.propertyName === 'opacity' ? 'flight'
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
  await firstPaint.route(/\/(?:_astro\/[^/]+\.js|scripts\/reveal\.js)$/, async route => {
    await scripts;
    await route.continue();
  });
  try {
    await firstPaint.goto(origin + '/studio/', {waitUntil:'commit'});
    await firstPaint.waitForFunction(() => performance.getEntriesByName('first-contentful-paint').length > 0);
    const initial = await firstPaint.evaluate(() => ({
      motion:document.documentElement.dataset.motion,
      neon:getComputedStyle(document.querySelector('#headline span')).animationName,
      title:getComputedStyle(document.querySelector('#headline')).opacity,
      example:getComputedStyle(document.querySelector('#processo .sample')).opacity,
      reveal:document.documentElement.classList.contains('reveal-on'),
    }));
    assert.equal(initial.neon, 'studio-neon');
    assert.equal(initial.motion, 'on');
    assert.equal(initial.title, '1', 'content is readable before reveal code runs');
    assert.equal(initial.example, '1', 'the example remains readable without scripts');
    assert.equal(initial.reveal, false);
  } finally { release(); }
  const headline = firstPaint.locator('#headline.is-in span').first();
  await headline.waitFor();
  const colorPhase = await headline.evaluate(element => getComputedStyle(element).backgroundPosition);
  await firstPaint.waitForFunction(previous =>
    getComputedStyle(document.querySelector('#headline span')).backgroundPosition !== previous, colorPhase);
  // Studio entrances are short and never make the underlying content unreadable.
  await firstPaint.keyboard.press('PageDown');
  for (const [selector, effect] of [
    ['#escrita-1', 'rise'], ['#processo .sample', 'emerge'], ['#trajetoria .passage', 'dissolve'],
  ]) {
    const region = firstPaint.locator(selector);
    await region.evaluate(el => el.scrollIntoView({block:'center',behavior:'instant'}));
    await region.and(firstPaint.locator('.is-in')).waitFor();
    assert.equal(await region.getAttribute('data-rv'), effect);
    await firstPaint.waitForFunction(selector =>
      getComputedStyle(document.querySelector(selector)).opacity === '1', selector);
  }
  const order = await firstPaint.evaluate(() => window.studioTransitions);
  for (const phase of ['essay', 'example', 'flight']) {
    assert.ok(order.some(event => event.phase === phase), phase + ' reveal transition occurred');
  }
  assert.deepEqual(unexpectedModelLoads, [], 'the poster fallback must not fetch the 3D runtime');
  const poster = firstPaint.locator('.observatory-poster');
  await poster.evaluate(el => el.scrollIntoView({block:'center',behavior:'instant'}));
  await poster.waitFor();
  await firstPaint.waitForFunction(() => getComputedStyle(
    document.querySelector('.observatory-poster'), '::after').animationName === 'observatory-twinkle');
  assert.equal(await firstPaint.locator('[data-observatory][data-ready]').count(), 0);
  assert.deepEqual(await firstPaint.locator('.case-link:visible').evaluateAll(links => links.map(a => a.getAttribute('href'))),
    ['/creative/lab/#rhea', '/creative/lab/#praxis']);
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
  const desktop = await studioPage({ viewport:{width:1280,height:900}, reducedMotion:'no-preference' });
  const errors = [];
  desktop.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text() + ' (' + msg.location().url + ')'); });
  desktop.on('pageerror', err => errors.push(err.message));
  await desktop.goto(origin + '/studio/');
  const stage = desktop.locator('[data-studio-fox]');
  await stage.and(desktop.locator('[data-dance="ballet"]')).waitFor();
  assert.equal(await stage.locator('button').count(), 0);
  await stage.evaluate(el => {
    const changes = [];
    window.studioCostumeChanges = changes;
    new MutationObserver(() => {
      changes.push([el.dataset.dance, Number(el.querySelector('.curtain').style.getPropertyValue('--curtain'))]);
    }).observe(el, {attributes:true, attributeFilter:['data-dance']});
  });
  // Software WebGL advances the animation more slowly when its frame time exceeds the pose delta cap.
  await stage.and(desktop.locator('[data-dance="jazz"]')).waitFor({timeout:90000});
  await stage.and(desktop.locator('[data-dance="moonwalk"]')).waitFor({timeout:90000});
  assert.deepEqual(await desktop.evaluate(() => window.studioCostumeChanges.slice(0, 2)),
    [['jazz', 1], ['moonwalk', 1]], 'the panels fully cover both costume swaps');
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

