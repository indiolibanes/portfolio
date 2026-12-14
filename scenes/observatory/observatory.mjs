import { MathUtils, OrthographicCamera, PerspectiveCamera, Vector3, WebGLRenderer } from 'three';
import { loadSophia } from './sophia.mjs';
import { createPlatform } from './platform.mjs';
import { createSky } from './sky.mjs';

const fullTurn = Math.PI * 2;
const homeYaw = -1.3;
const homeElevation = 0.125;

// The Studio embeds this page from the same origin, so it follows the Studio's language button.
const studio = (() => {
  try {
    return window.parent !== window ? window.parent.document.documentElement : null;
  } catch {
    return null;
  }
})();
function isEnglish() {
  if (studio) return studio.lang === 'en';
  try {
    return localStorage.getItem('portfolio.lang') === 'en';
  } catch {
    return false;
  }
}
const say = (pt, en) => (isEnglish() ? en : pt);

async function runObservatory() {
  const canvas = document.querySelector('#view');
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.autoClear = false;
  const sophia = await loadSophia(document.querySelector('#model'));
  const { platform, alongTelescope } = createPlatform(sophia);
  const { moon, moonGlow, moonScene, sky, twinklingStars, fitStars } = createSky(alongTelescope(1.33));
  const foreground = new OrthographicCamera(-1, 1, 1, -1, 0.01, 30);
  const background = new PerspectiveCamera(58, 1, 0.1, 100);
  const wideTarget = new Vector3(-0.1, 0.685, 0.595);
  const closeTarget = new Vector3(-0.107, 0.534, 0.228);
  const target = new Vector3();
  const glowOffset = new Vector3();
  const play = document.querySelector('#play');
  const lens = document.querySelector('#lens');
  const reset = document.querySelector('#reset');
  const zoomIn = document.querySelector('#plus');
  const zoomOut = document.querySelector('#minus');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const pointers = new Map();
  let yaw = homeYaw;
  let elevation = homeElevation;
  let zoom = 1;
  let throughTelescope = false;
  let playing = !reduceMotion.matches;
  let elapsed = 0;
  let lastFrame;
  let frame;

  function render() {
    const aspect = canvas.clientWidth / canvas.clientHeight;
    const height = throughTelescope ? 1.26 / Math.min(1, aspect) : Math.max(2.51, 2.82 / aspect) / zoom;
    foreground.left = (-height * aspect) / 2;
    foreground.right = -foreground.left;
    foreground.top = height / 2;
    foreground.bottom = -foreground.top;
    foreground.updateProjectionMatrix();
    foreground.rotation.set(-elevation, yaw, 0, 'YXZ');
    background.quaternion.copy(foreground.quaternion);
    background.aspect = aspect;
    background.zoom = throughTelescope ? 2.1 : zoom ** 0.42;
    background.updateProjectionMatrix();
    target.copy(wideTarget).lerp(closeTarget, MathUtils.clamp(zoom - 1, 0, 1));
    foreground.position
      .set(0, 0, 6)
      .applyQuaternion(foreground.quaternion)
      .add(throughTelescope ? moon.position : target);
    glowOffset.set(0, 0, -0.65).applyQuaternion(foreground.quaternion);
    moonGlow.position.copy(moon.position).add(glowOffset);

    renderer.clear();
    renderer.render(sky, background);
    renderer.clearDepth();
    renderer.render(moonScene, foreground);
    if (!throughTelescope) {
      renderer.clearDepth();
      renderer.render(platform, foreground);
    }
  }

  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (lastFrame !== undefined && now - lastFrame < 15) return;
    if (lastFrame !== undefined) elapsed += Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    sophia.pose(elapsed);
    moon.rotation.y = 0.008 * elapsed;
    sky.rotation.y = 0.0017 * elapsed;
    twinklingStars.material.opacity = 0.78 + 0.22 * Math.sin(2 * elapsed);
    render();
  }

  function syncPlayback() {
    cancelAnimationFrame(frame);
    lastFrame = undefined;
    play.textContent = playing ? say('Pausar', 'Pause') : say('Reproduzir', 'Play');
    if (playing && !document.hidden) frame = requestAnimationFrame(tick);
    render();
  }

  function setZoom(next) {
    zoom = MathUtils.clamp(next, 0.74, 2.55);
    render();
  }

  function pinchDistance() {
    const [first, second] = pointers.values();
    return Math.max(1, Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY));
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (pointers.size >= 2) return;
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, event);
  });
  canvas.addEventListener('pointermove', (event) => {
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    const pinching = pointers.size === 2 && !throughTelescope;
    const oldDistance = pinching ? pinchDistance() : 1;
    pointers.set(event.pointerId, event);
    if (pinching) {
      setZoom((zoom * pinchDistance()) / oldDistance);
    } else {
      yaw -= (fullTurn * (event.clientX - previous.clientX)) / canvas.clientWidth;
      elevation += (fullTurn * (event.clientY - previous.clientY)) / canvas.clientHeight;
      render();
    }
  });
  for (const eventName of ['lostpointercapture', 'pointercancel', 'pointerup']) {
    canvas.addEventListener(eventName, (event) => pointers.delete(event.pointerId));
  }
  canvas.addEventListener(
    'wheel',
    (event) => {
      if (event.ctrlKey || throughTelescope) return;
      event.preventDefault();
      setZoom(zoom * Math.exp(-event.deltaY * 0.001));
    },
    { passive: false },
  );

  function setLens(active) {
    throughTelescope = active;
    lens.textContent = active ? say('Voltar à Sophia', 'Back to Sophia') : say('Pela luneta', 'Telescope');
    lens.setAttribute('aria-pressed', String(active));
    zoomIn.disabled = zoomOut.disabled = active;
    document.body.classList.toggle('lens', active);
    render();
  }

  function translate() {
    document.documentElement.lang = isEnglish() ? 'en' : 'pt-BR';
    document.title = say('Sophia ✦ Observatório lunar', 'Sophia ✦ Lunar observatory');
    for (const node of document.querySelectorAll('[data-en]')) {
      node.dataset.pt ??= node.textContent;
      node.textContent = say(node.dataset.pt, node.dataset.en);
    }
    for (const node of document.querySelectorAll('[data-en-label]')) {
      const name = node.tagName === 'IMG' ? 'alt' : 'aria-label';
      node.dataset.ptLabel ??= node.getAttribute(name);
      node.setAttribute(name, say(node.dataset.ptLabel, node.dataset.enLabel));
    }
    lens.textContent = throughTelescope ? say('Voltar à Sophia', 'Back to Sophia') : say('Pela luneta', 'Telescope');
    play.textContent = playing ? say('Pausar', 'Pause') : say('Reproduzir', 'Play');
  }
  if (studio) new MutationObserver(translate).observe(studio, { attributes: true, attributeFilter: ['lang'] });

  reset.onclick = () => {
    yaw = homeYaw;
    elevation = homeElevation;
    zoom = 1;
    setLens(false);
  };
  lens.onclick = () => setLens(!throughTelescope);
  play.onclick = () => {
    playing = !playing;
    syncPlayback();
  };
  zoomIn.onclick = () => setZoom(zoom * 1.18);
  zoomOut.onclick = () => setZoom(zoom / 1.18);
  addEventListener('keydown', (event) => {
    switch (event.key) {
      case 'Escape':
      case 'Home':
        reset.click();
        return;
      case '+':
      case '=':
        zoomIn.click();
        return;
      case '-':
        zoomOut.click();
        return;
      case 'ArrowLeft':
        yaw += Math.PI / 12;
        break;
      case 'ArrowRight':
        yaw -= Math.PI / 12;
        break;
      case 'ArrowUp':
        elevation += Math.PI / 12;
        break;
      case 'ArrowDown':
        elevation -= Math.PI / 12;
        break;
      default:
        return;
    }
    event.preventDefault();
    render();
  });

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(2, devicePixelRatio, 1850 / Math.max(width, height)));
    renderer.setSize(width, height, false);
    fitStars(height);
    render();
  }
  addEventListener('resize', resize);
  reduceMotion.addEventListener('change', () => {
    playing = !reduceMotion.matches;
    syncPlayback();
  });
  document.addEventListener('visibilitychange', syncPlayback);
  translate();
  resize();
  syncPlayback();
  document.body.classList.add('ready');
}

runObservatory().catch((error) => console.warn('The observatory is using its still image.', error));
