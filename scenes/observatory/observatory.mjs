import { MathUtils, OrthographicCamera, PerspectiveCamera, Vector3, WebGLRenderer } from 'three';
import { loadSophia } from './sophia.mjs';
import { createPlatform } from './platform.mjs';
import { createSky } from './sky.mjs';

const fullTurn = Math.PI * 2;
const homeYaw = -1.3;
const homeElevation = 0.125;

export async function mountObservatory(host, loadModel, { paused = false, standalone = false, context = null } = {}) {
  const canvas = host.querySelector('canvas');
  context ??= canvas.getContext('webgl2', { antialias: true, alpha: true });
  if (!context) throw Error('WebGL2 unavailable');
  const sophia = await loadSophia(await loadModel());
  const renderer = new WebGLRenderer({ canvas, context, antialias: true, alpha: true });
  renderer.autoClear = false;
  const { platform, alongTelescope } = createPlatform(sophia);
  const { moon, moonGlow, moonScene, sky, twinklingStars, fitStars } = createSky(alongTelescope(1.33));
  const foreground = new OrthographicCamera(-1, 1, 1, -1, 0.01, 30);
  const background = new PerspectiveCamera(58, 1, 0.1, 100);
  const wideTarget = new Vector3(-0.1, 0.685, 0.595);
  const closeTarget = new Vector3(-0.107, 0.534, 0.228);
  const target = new Vector3();
  const glowOffset = new Vector3();
  const play = host.querySelector('#play');
  const lens = host.querySelector('#lens');
  const reset = host.querySelector('#reset');
  const zoomIn = host.querySelector('#plus');
  const zoomOut = host.querySelector('#minus');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const pointers = new Map();
  let yaw = homeYaw;
  let elevation = homeElevation;
  let zoom = 1;
  let throughTelescope = false;
  let playing = !paused && !reduceMotion.matches;
  let visible = false;
  const events = new AbortController();
  const options = { signal: events.signal };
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
    if (play) play.textContent = playing ? say('Pausar', 'Pause') : say('Reproduzir', 'Play');
    if (visible && playing && !document.hidden) frame = requestAnimationFrame(tick);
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
    if (event.button !== 0 || pointers.size >= 2) return;
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, event);
  }, options);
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
  }, options);
  for (const eventName of ['lostpointercapture', 'pointercancel', 'pointerup']) {
    canvas.addEventListener(eventName, (event) => pointers.delete(event.pointerId), options);
  }
  canvas.addEventListener(
    'wheel',
    (event) => {
      if (event.ctrlKey || throughTelescope || (!standalone && document.activeElement !== canvas)) return;
      event.preventDefault();
      setZoom(zoom * Math.exp(-event.deltaY * 0.001));
    },
    { ...options, passive: false },
  );

  const say = (pt, en) => document.documentElement.lang === 'en' ? en : pt;
  function setLens(active) {
    throughTelescope = active;
    host.classList.toggle('lens', active);
    if (lens) {
      lens.textContent = active ? say('Voltar à Sophia', 'Back to Sophia') : say('Pela luneta', 'Telescope');
      lens.setAttribute('aria-pressed', String(active));
      zoomIn.disabled = zoomOut.disabled = active;
    }
    render();
  }

  function resetView() {
    yaw = homeYaw;
    elevation = homeElevation;
    zoom = 1;
    setLens(false);
  }
  function togglePlayback() {
    playing = !playing;
    syncPlayback();
  }
  function toggleLens() {
    setLens(!throughTelescope);
  }
  function zoomBy(amount) {
    if (!throughTelescope) setZoom(zoom * amount);
  }
  if (standalone) {
    reset.onclick = resetView;
    lens.onclick = toggleLens;
    play.onclick = togglePlayback;
    zoomIn.onclick = () => zoomBy(1.18);
    zoomOut.onclick = () => zoomBy(1 / 1.18);
  }
  canvas.addEventListener('dblclick', toggleLens, options);
  (standalone ? window : canvas).addEventListener('keydown', (event) => {
    switch (event.key) {
      case 'Escape':
      case 'Home': resetView(); break;
      case '+':
      case '=': zoomBy(1.18); break;
      case '-': zoomBy(1 / 1.18); break;
      case 'l':
      case 'L': if (!event.repeat) toggleLens(); break;
      case ' ':
        if (standalone && event.target instanceof HTMLButtonElement) return;
        if (!event.repeat) togglePlayback();
        break;
      case 'ArrowLeft': yaw += Math.PI / 12; render(); break;
      case 'ArrowRight': yaw -= Math.PI / 12; render(); break;
      case 'ArrowUp': elevation += Math.PI / 12; render(); break;
      case 'ArrowDown': elevation -= Math.PI / 12; render(); break;
      default: return;
    }
    event.preventDefault();
  }, options);

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(2, devicePixelRatio, 1850 / Math.max(width, height)));
    renderer.setSize(width, height, false);
    fitStars(height);
    render();
  }
  const size = new ResizeObserver(resize);
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncPlayback();
  });
  canvas.addEventListener('webglcontextlost', () => {
    visible = false;
    syncPlayback();
    events.abort();
    size.disconnect();
    visibility.disconnect();
    renderer.dispose();
    delete host.dataset.ready;
    host.dataset.static = '';
    canvas.tabIndex = -1;
  }, options);
  reduceMotion.addEventListener('change', () => {
    playing = !reduceMotion.matches;
    syncPlayback();
  }, options);
  document.addEventListener('visibilitychange', syncPlayback, options);
  sophia.pose(0);
  resize();
  syncPlayback();
  host.dataset.ready = '';
  size.observe(host);
  visibility.observe(host);
}
