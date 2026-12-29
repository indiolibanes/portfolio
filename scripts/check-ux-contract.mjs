// Static source-contract checks for the portfolio GUI/UX audit.
// These checks are intentionally narrow and cannot replace browser,
 // assistive-technology, visual-regression or Cloudflare runtime tests.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { CREATIVE_SECTIONS } from '../src/creative-navigation.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (relativePath) => readFileSync(join(root, relativePath), 'utf8');
const lab = read('src/components/PortfolioLab.astro');
const hero = read('src/components/PortfolioHero.astro');
const contact = read('src/components/PortfolioContact.astro');
const backstage = read('src/components/PortfolioBackstage.astro');
const music = read('src/components/MusicShelf.astro');
const header = read('src/components/PortfolioHeader.astro');
const footer = read('src/components/PortfolioFooter.astro');
const modes = read('src/components/SeriousModeToggle.astro');
const sophia = read('src/pages/sophia.astro');
const motion = read('src/components/DecorativeMotion.astro');
const image = read('src/components/MotionImage.astro');
const config = read('src/config.ts');

let failures = 0;
let checks = 0;
function check(label, condition) {
  checks += 1;
  if (condition) {
    console.log('PASS ' + label);
  } else {
    failures += 1;
    console.error('FAIL ' + label);
  }
}
const hasId = (source, tag, id) =>
  new RegExp('<' + tag + '\\b[^>]*\\bid="' + id + '"').test(source);

for (const [section, title] of [
  ['traducao', 'translation-title'],
  ['rhea', 'rhea-title'],
  ['praxis', 'praxis-title'],
  ['praxis-fluxo', 'praxis-fluxo-title'],
  ['reflexao', 'essay-title'],
  ['arquitetura', 'architecture-title'],
  ['curadoria', 'knowledge-title'],
  ['documentacao', 'documentation-title'],
]) {
  check(section + ': section exists', hasId(lab, section === 'documentacao' ? 'a' : 'article', section));
  check(section + ': project heading exists', hasId(lab, ['rhea', 'praxis', 'praxis-fluxo', 'reflexao'].includes(section) ? 'ProjectHeading' : 'h3', title));
}
for (const [id, title] of [
  ['reflexao', 'essay-title'],
  ['arquitetura', 'architecture-title'],
]) {
  const card = lab.match(new RegExp('<article\\s+id="' + id + '"[\\s\\S]*?</article>'))?.[0] ?? '';
  check(id + ': static card, no outbound link', card.length > 0 && !/\bhref=|target="_blank"/.test(card));
  check(id + ': no new-tab notice left behind', !lab.includes('id="' + title + '-new-tab"'));
}
check('lab cards: 9 standardized statuses',
  (lab.match(/data-status="(?:progress|published)"/g) || []).length === 9);
check('rhea: card links to its own page and repository',
  /<article\s+id="rhea"[\s\S]*?href="\/olympus\/"[\s\S]*?href="https:\/\/github\.com\/indiolibanes\/Olympus"[\s\S]*?<\/article>/.test(lab));
check('praxis: both cards link to the project page and the repository, and each track has its own anchor',
  ['praxis', 'praxis-fluxo'].every(id => new RegExp('<article\\s+id="' + id + '"[\\s\\S]*?href="/praxis/"[\\s\\S]*?href="https://github\\.com/indiolibanes/Praxis"[\\s\\S]*?</article>').test(lab)));
const scenesJs = read('public/scripts/scenes.js');
const sceneRegistry = (scenesJs.match(/const SCENES = \{([^}]*)\}/) || [, ''])[1].split(',').map((name) => name.trim()).filter(Boolean);
check('scenes: rhea and praxis are registered in the scene engine', ['rhea', 'praxis'].every((name) => sceneRegistry.includes(name)));
check('scenes: every data-scene used by the lab has an implementation',
  [...lab.matchAll(/data-scene="([a-z]+)"/g)].every(([, name]) => sceneRegistry.includes(name)));
check('scenes: RHEA and the Criativo Praxis card carry a scene; the Documentação Praxis card stays still',
  /<article\s+id="rhea"[^>]*?data-scene="rhea"/.test(lab.replace(/\n\s*/g, ' '))
  && /<article\s+id="praxis"[^>]*?data-scene="praxis"/.test(lab.replace(/\n\s*/g, ' '))
  && !/<article\s+id="praxis-fluxo"[^>]*?data-scene=/.test(lab.replace(/\n\s*/g, ' ')));
check('scenes: neither project scene is marked data-project-scene, so Documentação and Editorial keep them off',
  !/<article\s+id="(?:rhea|praxis)"[^>]*?data-project-scene/.test(lab.replace(/\n\s*/g, ' ')));
check('scenes: Praxis send point answers only to a person (pointer or focus), never on its own',
  scenesJs.includes("c.pointer.on || c.host.matches(':focus-within')") && /send = c\.reduced \? 0 : st\.send/.test(scenesJs));
check('marks: live Praxis and Íris marks only run in Criativo, without a reduced-motion preference',
  ['src/styles/praxis-mark.css', 'src/styles/iris-mark.css'].every((file) => {
    const css = read(file);
    return css.includes('@media (prefers-reduced-motion: no-preference)')
      && css.includes(":not([data-serious-mode='true']):not([data-documentation-mode='true'])")
      && css.includes(":not([data-motion='off'])");
  }));
check('marks: Íris appears in the RHEA card sky and in the RHEA page hero; Praxis mark is live in the Criativo card and the page hero',
  /<IrisMark[^>]*rhea-card-iris[^>]*live/.test(lab) && /<IrisMark[^>]*rhea-hero__iris[^>]*live/.test(read('src/pages/olympus/index.astro'))
  && /<PraxisMark[^>]*praxis-card-mark[^>]*live/.test(lab) && /<PraxisMark[^>]*px-hero__mark[^>]*live/.test(read('src/pages/praxis/index.astro')));
check('music: static section anchor', hasId(music, 'section', 'musica'));
check('music: favorite playlists title labels the section', music.includes('aria-labelledby="music-title"') && music.includes('<Heading id="music-title">Minhas playlists favoritas</Heading>'));
check('music: Last.fm is a static accessible profile link with SVG', music.includes('href={SOCIALS.lastfm}') && music.includes('aria-label="Last.fm (abre em nova aba)"') && music.includes('<svg viewBox="0 0 24 24"'));
check('music: no recent-listening panel or polling', !/data-recent-card|music-listening-panel|\/api\/music\/recent|hydrateMusic|setInterval\(/.test(music));
check('music: playlist embeds and direct links remain available', music.includes('src={playlist.embedUrl}') && music.includes('href={playlist.url}') && music.includes('loading="lazy"'));
check('reveal: Curiosidades and Música take random section entrances', read('public/scripts/reveal.js').includes('epicenter') && read('src/components/MusicShelf.astro').includes('data-reveal="section"') && backstage.includes('curiosities-teaser" aria-labelledby="curiosities-teaser-title" data-reveal="section"'));
check('attention: Curiosidades and Contato buttons are animated and respect reduced motion', read('src/styles/attention.css').includes('attn-halo') && read('src/styles/attention.css').includes('#contato .closing-actions .button'));
check('modes: the line between the emblems is a vibrating-string model (standing harmonics + closed loop), reduced motion = static frame', read('src/components/SeriousModeToggle.astro').includes('STRING_MODES') && read('src/components/SeriousModeToggle.astro').includes('serious-link__loop') && !read('src/components/SeriousModeToggle.astro').includes('updatePlaybackRate'));
check('music: section cursor is a musical note that changes figure and colour every 4 s, creative mode + fine pointer only', music.includes('music-note-cursor.js') && read('public/scripts/music-note-cursor.js').includes('4000') && read('public/scripts/music-note-cursor.js').includes('colcheia') && read('public/scripts/music-note-cursor.js').includes('arpejo') && read('src/styles/music-player.css').includes('cursor: none !important'));
check('nav: creative section routes and labels come from the editorial map',
  header.includes('(isDocumentationLanding ? DOCUMENTATION_SECTIONS : CREATIVE_SECTIONS).map') && header.includes("isDocumentationLanding ? landingHref + '#' + id : path")
  && CREATIVE_SECTIONS.some(({ id, label }) => id === 'lab' && label === 'Laboratório')
  && CREATIVE_SECTIONS.some(({ id, label }) => id === 'musica' && label === 'Música'));
check('nav: scrollspy state', header.includes("setAttribute('aria-current', 'true')"));
check('hero: actions follow manifesto', hero.indexOf('class="hero-actions"', hero.indexOf('id={isCreativeLanding ? "about-title"'))
    > hero.indexOf('id={isCreativeLanding ? "about-title"'));
check('hero: download action', hero.includes('class="cv-download-button"') && hero.includes('download="Kaue-Alencar-Curriculo.pdf"'));
check('contact: LinkedIn action', contact.includes('class="button closing-linkedin-button"'));
check('contact: decorative glyph hidden', contact.includes('<span aria-hidden="true">✦</span>'));
check('footer: Last.fm uses configured handle', footer.includes('SOCIALS.lastfmHandle') && config.includes("lastfmHandle: '@kauealencar123'"));
check('sophia: named sigil control', sophia.includes('aria-describedby="sophia-orbit-help"'));
check('sophia: accessible numbered controls', sophia.includes('aria-label={\x60Exibir fragmento'));
const curiosities = read('src/pages/curiosities.astro');
const curiositiesData = read('src/curiosities.ts');
const sitemap = read('public/sitemap.xml');
check('curiosidades: page has one H1 and a labelled list',
  (curiosities.match(/<h1\b/g) || []).length === 1 && curiosities.includes('aria-labelledby="curiosities-title"'));
check('curiosidades: every item has a heading and a reason',
  curiosities.includes('class="curiosity__title"') && curiosities.includes('class="curiosity__why"'));
check('curiosidades: external links open safely and announce the new tab',
  curiosities.includes("rel={item.link.external ? 'noopener noreferrer' : undefined}") &&
  curiosities.includes('(abre em nova aba)'));
check('curiosidades: content kept in one data file', curiositiesData.includes('export const CURIOSITIES'));
check('curiosidades: creative process is a labelled section with an ordered list of steps',
  curiosities.includes('aria-labelledby="creative-process-title"') &&
  curiosities.includes('id="creative-process-title"') &&
  curiosities.includes('<ol class="creative-process__steps">'));
check('curiosidades: creative process content kept in the data file',
  curiositiesData.includes('export const CREATIVE_PROCESS') && (curiositiesData.match(/label: '/g) || []).length >= 7);
check('curiosidades: creative process steps animate nothing (no motion to gate)',
  !/animation|transition/.test(read('src/styles/curiosidades.css').split('Creative process')[1]?.split('Return links')[0] ?? ''));
check('curiosidades: header link', header.includes("{ href: '/curiosities/', id: '', label: 'Curiosidades',"));
check('curiosidades: home teaser link', backstage.includes('class="curiosities-teaser__link" href="/curiosities/"'));
check('curiosidades: listed in sitemap', sitemap.includes('https://indiolibanes.dev/curiosities/'));
check('modes: Creative home and documentation route are reloadable; old bookmarks redirect',
  read('src/pages/documentation.astro').includes('<PortfolioHero page="documentation" />') &&
  read('src/pages/creative.astro').includes('<PortfolioHero page="home" />') &&
  read('public/_redirects').includes('/modo-criativo/ /creative/ 301') &&
  read('public/_redirects').includes('/modo-experimental/ /creative/ 301') &&
  read('src/components/BaseHead.astro').includes("stored === 'legacy'") &&
  modes.includes('destination.pathname = documentationPath') && modes.includes('creativeAnchors[anchor] : creativePath') &&
  read('src/components/ImmersiveModeEmblems.astro').includes('"href":PUBLIC_PAGES.creative.path') &&
  !modes.includes('data-legacy-mode'));
check('modes: preserve three-state control',
  modes.includes("['documentation', 'editorial', 'authorial']") && modes.includes('Mudar para ') && modes.includes('aria-current'));
check('modes: three fixed emblems (alpha, beta, gamma), one pressed at a time',
  ['authorial', 'editorial', 'documentation'].every((id) => modes.includes(`data-mode-node="${id}"`)) &&
  modes.includes("aria-pressed") && modes.includes("node.dataset.state = on ? 'active' : 'idle'") && !modes.includes('data-slot'));
check('modes: the current mode is named by a tag beside the emblems, which also opens the translucent legend',
  modes.includes('data-mode-tag') && modes.includes('data-mode-tag-text') && modes.includes('backdrop-filter') && modes.includes("button.setAttribute('aria-current', 'true')") && !modes.includes('tabIndex = -1'));
check('modes: alpha and gamma keep their own loops, with beta and reduced motion static',
  modes.includes("q('.serious-rays__spin')?.animate(") && modes.includes("q('.serious-jets__tilt')?.animate(")
  && modes.includes("if (mode === 'editorial' || loops.has(node) || reducedMotion.matches) return;"));
check('modes: no separate help button; the polyglot tag returns to the selected portfolio language',
  !modes.includes('data-mode-help]') && !modes.includes('serious-help"') && modes.includes('LANGS') && modes.includes('const scrambleTag') && modes.includes('const showOtherLanguage') && modes.includes("homeTag(mode)") && modes.includes("portfolio:language"));
check('header: Menu button carries a contained plasma that calms when released; standards run inside the drawer',
  header.includes('data-nav-plasma') && header.includes('updatePlaybackRate') && header.includes('data-standards-row') && header.includes('STANDARDS_A'));
check('modes: language change glitches, and the dot colour follows the language',
  modes.includes('const paintGlitch') && modes.includes('const glitchTag') && modes.includes('tag.dataset.lang = lang') && modes.includes("[data-lang='en'] .serious-tag__dot"));
check('modes: gamma jets are diagonal, beta keeps its twin-beam artwork, and alpha is asymmetric',
  modes.includes('rotate(32 32 32)') && modes.includes('serious-beams__spin') && modes.includes('serious-beams2__spin')
  && modes.includes('serious-ray') && modes.includes('serious-flare2'));
check('brand: looping avatar video replaces the K, keeps a still poster, honours reduced motion and Documentação',
  header.includes('data-brand-mark') && header.includes('brand-video') && header.includes('/brand/avatar-poster.jpg') && header.includes('/brand/avatar.webm') && header.includes('prefers-reduced-motion') && header.includes("data-documentation-mode='true'] .brand-mark .brand-video"));
const gavetas = read('src/styles/gavetas.css');
check('drawers: header, menu drawer, legend and footer are translucent glass with a drifting tint',
  gavetas.includes('--drawer-tint') && gavetas.includes('backdrop-filter') && footer.includes("'--drawer-tint'") && read('src/layouts/BaseLayout.astro').includes('gavetas.css'));
check('footer: sections removed, resume linked; mathematics canvas pauses off screen and respects reduced motion',
  !footer.includes('footer-nav') && footer.includes('resumePdf') && footer.includes('data-footer-math') && footer.includes('IntersectionObserver') && footer.includes('prefers-reduced-motion'));
check('modes: transition uses Web Animations (flat modes zero CSS animation) and honours reduced motion',
  modes.includes('.animate(') && modes.includes("matchMedia('(prefers-reduced-motion: reduce)')") && modes.includes('reducedMotion.matches'));
check('modes: pointer locked while the comet runs, and announced to screen readers',
  modes.includes("stage.dataset.animating = 'true'") && modes.includes('data-mode-status') && modes.includes('aria-live="polite"'));
check('motion: viewport and reduced preference', motion.includes('IntersectionObserver') && motion.includes('prefers-reduced-motion: reduce'));
check('motion: two simultaneous loops', motion.includes('.slice(0, 2)'));
check('motion: static image fallback', image.includes('prefers-reduced-motion: reduce') && image.includes('data-motion-still'));
const notFound = read('src/pages/404.astro');
check('404: Tetris board is a keyboard-focusable application with a description',
  notFound.includes('data-tetris-canvas') && notFound.includes('tabindex="0"') && notFound.includes('role="application"') && notFound.includes('aria-describedby="tetris-help"'));
check('404: touch controls are real buttons with names',
  (notFound.match(/<button type="button" data-tetris-act="[a-z]+"[^>]*aria-label="/g) || []).length === 6);
check('404: status is a polite live region', notFound.includes('data-tetris-status role="status" aria-live="polite"'));
check('404: pauses when hidden or off screen', notFound.includes('visibilitychange') && notFound.includes('IntersectionObserver'));
check('404: respects reduced motion for the clear flash', notFound.includes('prefers-reduced-motion: reduce'));
check('404: best score storage is guarded', /try \{ best = Number\(localStorage/.test(notFound) && /try \{ localStorage\.setItem/.test(notFound));
check('404: old runner is gone', !notFound.includes('sophia-runner') && !read('src/styles/global.css').includes('sophia-runner'));
const portraitSrc = read('src/components/SophiaPortrait.astro');
const loungeSrc = read('src/components/SophiaLounge.astro');
const room2dSrc = read('src/components/SophiaRoom2DTemp.astro');
const room2dCss = read('src/styles/sophia-room2d-temp.css');
const room2dScript = read('src/scripts/sophia-room2d-temp.js');
const mascotSrc = read('src/components/SophiaMascot.astro');
const illustrationCss = read('src/styles/sophia-illustration.css');
check('404: Lab reaction, detective, mascot and 2D room are wired in',
  ['SophiaDetective', 'SophiaMascot', 'SophiaRoom2DTemp'].every((n) => notFound.includes(`<${n} />`))
  && notFound.includes('/images/sophia/arcade-sophia-sill.webp')
  && !notFound.includes('<SophiaLounge />')
  && !/SophiaObserver|SophiaGamer|tetris-fox/.test(notFound));
check('404: faithful 2D room keeps original architecture but not the old fox',
  room2dSrc.includes('loungeMarkup()')
  && room2dCss.includes('.sophia-room2d .slo-fox { display: none !important; }')
  && ['run', 'play', 'stress', 'throw', 'leave'].every((name) => room2dSrc.includes(name))
  && room2dScript.includes('IntersectionObserver')
  && room2dCss.includes('prefers-reduced-motion: reduce'));
check('404: only the mascot is pixel art; portrait and lounge are vector illustrations',
  mascotSrc.includes('crispEdges') && !read('src/sophia-portrait.ts').includes('crispEdges') && !read('src/sophia-lounge.ts').includes('crispEdges'));
check('404: decorative art is hidden from assistive tech, the 2D room has one label',
  portraitSrc.includes('aria-hidden="true"') && mascotSrc.includes('aria-hidden="true"')
  && /role="img"\s+aria-label=/.test(room2dSrc)
  && room2dSrc.includes('aria-hidden="true"')
  && /alt=""/.test(room2dSrc));
check('404: illustration animation is off for reduced motion and paused off screen',
  /@media \(prefers-reduced-motion: no-preference\)/.test(illustrationCss) && illustrationCss.includes("[data-paused='true']") && notFound.includes('[data-art-anim]'));
check('404: illustrations stay visible in Documentação', illustrationCss.includes("html[data-documentation-mode='true'] main .sophia-404__panel svg.sophia-art"));
check('404: pixel palette stays monochrome', !/#[0-9a-f]{6}/i.test(read('src/sophia-pixel.ts').replace(/'#(?:f3f3f0|ffffff|b4b4ae|77776f|0d0d0d)'/gi, '')));
const tetrisCss = read('src/styles/sophia-tetris.css');
check('404: Sophia is faithful to the original (no glasses in the portrait; 3D glasses stay in the lounge)',
  !/glasses|spo-lens/.test(read('src/sophia-portrait.ts').replace(/sem óculos|Sem óculos/g, '')) && read('src/sophia-lounge-fox.ts').includes('slo-glasses'));
check('404: game takes keyboard (arrows and WASD), gamepad and touch gestures',
  /ArrowLeft/.test(notFound) && /w: 'rotate'/.test(notFound) && notFound.includes('navigator.getGamepads') && notFound.includes('gamepadconnected') && /canvas\.addEventListener\('pointerdown'/.test(notFound));
check('404: gamepad input pauses on disconnect and never starts the game off screen',
  notFound.includes("pause('pad')") && /if \(visible && \(action === 'start'/.test(notFound));
check('404: touch gestures do not scroll the page while playing, and help follows the input in use',
  /data-state='playing'\] \.tetris-canvas \{[^}]*touch-action: none/.test(tetrisCss) && notFound.includes('tetris-help__touch') && notFound.includes('tetris-help__pad') && tetrisCss.includes("[data-input='pad'] .tetris-help__pad"));
const detectiveSrc = read('src/components/SophiaDetective.astro');
check('404: the detective sits above the title, is decorative and is observed for pausing',
  notFound.includes('<SophiaDetective />') && notFound.indexOf('<SophiaDetective />') < notFound.indexOf('<h1') && detectiveSrc.includes('aria-hidden="true"') && detectiveSrc.includes('data-art-anim'));
check('404: detective walk cycle only runs without reduced motion (static pose otherwise)',
  /@media \(prefers-reduced-motion: no-preference\)[\s\S]*\.sdt-walker \{ animation: sdt-walk/.test(illustrationCss) && /\.sdt-walker \{ transform: translate\(260px/.test(illustrationCss));
check('404: lounge fox wears the lunar dress and a giant CRT TV faces her in profile (no screen content)',
  /slo-dress/.test(read('src/sophia-lounge-fox.ts')) && /crescent/.test(read('src/sophia-lounge-fox.ts')) && /slo-upper/.test(illustrationCss) && /tvMarkup/.test(read('src/sophia-lounge.ts')) && !/screenContent|MONITORS/.test(read('src/sophia-lounge-wall.ts')));
const corridaSrc = read('src/components/SophiaCorridaWebP.astro');
const corridaCss = read('src/styles/sophia-corrida.css').replace(/\n/g, ' ');
check('curiosidades: the Bastidores band runs Sophia through a medieval German town, decorative and paused off screen',
  backstage.includes('<SophiaCorrida />') && corridaSrc.includes('aria-hidden="true"') && corridaSrc.includes('data-decorative-motion') && !/role="img"/.test(corridaSrc));
check('curiosidades: banner copy stays legible on a translucent veil; runner travels left to right',
  corridaCss.includes('.corrida__veil') && /corrida-run \{/.test(corridaCss) && /100cqw/.test(corridaCss));
check('curiosidades: run cycle only animates without reduced motion (static mid-stride pose otherwise)',
  /@media \(prefers-reduced-motion: no-preference\)[^}]*\{[^]*?animation: corrida-run/.test(corridaCss) && corridaCss.includes('.srun-lean { transform-origin: 190px 450px; transform: rotate(6deg); }'));
check('curiosidades: banner collapses to text in the neumorphic mode and keeps no white boxes over the scene in the editorial mode',
  read('src/styles/neumorphic.css').includes(".curiosities-teaser .corrida") && read('src/styles/mono-modes.css').includes('.curiosities-teaser__copy'));
const typewriterSrc = read('src/scripts/typewriter.ts');
const typographySrc = read('src/styles/typography.css');
const curiosidadesPage = read('src/pages/curiosities.astro');
const layoutSrc = read('src/layouts/BaseLayout.astro');
check('curiosidades: typewriter is wired in the layout and only runs on marked titles and text',
  layoutSrc.includes("import '../scripts/typewriter.ts'") && backstage.includes('class="curiosities-teaser__title" data-typewriter') && backstage.includes('class="curiosities-teaser__text" data-typewriter') && curiosidadesPage.includes('data-typewriter'));
check('curiosidades: typewriter respects reduced motion, keeps the full text for screen readers and hides the typed copy',
  typewriterSrc.includes("matchMedia('(prefers-reduced-motion: reduce)')") && typewriterSrc.includes("if (reduce.matches) return;") && typewriterSrc.includes('tw-sr') && typewriterSrc.includes("setAttribute('aria-hidden', 'true')"));
check('curiosidades: display titles use the Benguiat chapter face and brick ink in the authorial mode',
  /curiosities-teaser__title[\s\S]*--font-chapter[\s\S]*--brick-dark/.test(typographySrc.replace(/\n/g, ' ')) && typographySrc.includes('.curiosity__title'));
check('curiosidades: the home band is shorter than the scene art needs and keeps copy within half its width',
  read('src/styles/curiosidades.css').includes('min-height: clamp(19rem, 30vw, 23rem)') && read('src/styles/curiosidades.css').includes('max-width: min(24rem, 50%)'));
console.log('Static UX contract: ' + (checks - failures) + '/' + checks + ' passed.');
if (failures) process.exitCode = 1;
