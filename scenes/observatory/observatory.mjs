import { MathUtils, OrthographicCamera, PerspectiveCamera, Vector3, WebGLRenderer } from 'three';
import { loadSophia } from './sophia.mjs';
import { createPlatform } from './platform.mjs';
import { createSky } from './sky.mjs';
import { createShootingStar } from './star.mjs';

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
  const { platform, alongTelescope, notebook } = createPlatform(sophia);
  const wideMoon = alongTelescope(1.33);
  const distantMoon = alongTelescope(24);
  const { moon, moonGlow, moonScene, sky, twinklingStars, fitStars } = createSky(wideMoon);
  const shootingStar = createShootingStar();
  moonScene.add(shootingStar.object);
  const foreground = new OrthographicCamera(-1, 1, 1, -1, 0.01, 30);
  const background = new PerspectiveCamera(58, 1, 0.1, 100);
  const telescope = new PerspectiveCamera(37, 1, 0.1, 100);
  telescope.position.copy(alongTelescope(0));
  telescope.rotation.order = 'YXZ';
  telescope.lookAt(distantMoon);
  const lensHome = { yaw: telescope.rotation.y, pitch: telescope.rotation.x, zoom: 1 };
  const lensView = { ...lensHome };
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
  let gestureMoved = false;
  let lastTap;
  let touchToggleAt = -Infinity;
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
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    const aspect = canvas.clientWidth / canvas.clientHeight;
    if (throughTelescope) {
      telescope.aspect = aspect;
      telescope.zoom = lensView.zoom;
      telescope.rotation.set(lensView.pitch, lensView.yaw, 0, 'YXZ');
      telescope.updateProjectionMatrix();
      moonGlow.position.copy(moon.position)
        .add(glowOffset.subVectors(moon.position, telescope.position).normalize().multiplyScalar(2.2));
      renderer.clear();
      renderer.render(sky, telescope);
      renderer.clearDepth();
      renderer.render(moonScene, telescope);
      return;
    }

    const height = Math.max(2.51, 2.82 / aspect) / zoom;
    foreground.left = (-height * aspect) / 2;
    foreground.right = -foreground.left;
    foreground.top = height / 2;
    foreground.bottom = -foreground.top;
    foreground.updateProjectionMatrix();
    foreground.rotation.set(-elevation, yaw, 0, 'YXZ');
    background.quaternion.copy(foreground.quaternion);
    background.aspect = aspect;
    background.zoom = zoom ** 0.42;
    background.updateProjectionMatrix();
    target.copy(wideTarget).lerp(closeTarget, MathUtils.clamp(zoom - 1, 0, 1));
    foreground.position
      .set(0, 0, 6)
      .applyQuaternion(foreground.quaternion)
      .add(target);
    glowOffset.set(0, 0, -0.65).applyQuaternion(foreground.quaternion);
    moonGlow.position.copy(moon.position).add(glowOffset);

    renderer.clear();
    renderer.render(sky, background);
    renderer.clearDepth();
    renderer.render(moonScene, foreground);
    renderer.clearDepth();
    renderer.render(platform, foreground);
  }

  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (lastFrame !== undefined && now - lastFrame < 15) return;
    if (lastFrame !== undefined) elapsed += Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    sophia.pose(elapsed);
    notebook.visible = sophia.acting(elapsed).write > 0.35;
    shootingStar.update(elapsed, !throughTelescope);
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

  function zoomBy(amount) {
    if (throughTelescope) lensView.zoom = MathUtils.clamp(lensView.zoom * amount, 0.65, 5.5);
    else zoom = MathUtils.clamp(zoom * amount, 0.74, 2.55);
    render();
  }

  function aim(horizontal, vertical) {
    if (throughTelescope) {
      const field = MathUtils.degToRad(telescope.getEffectiveFOV());
      lensView.yaw = MathUtils.euclideanModulo(lensView.yaw + horizontal * field * telescope.aspect, fullTurn);
      lensView.pitch = MathUtils.clamp(lensView.pitch - vertical * field, -1.56, 1.56);
    } else {
      yaw += horizontal * fullTurn;
      elevation += vertical * fullTurn;
    }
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
    gestureMoved = pointers.size > 0;
    pointers.set(event.pointerId, event);
  }, options);
  canvas.addEventListener('pointermove', (event) => {
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    const dx = event.clientX - previous.clientX;
    const dy = event.clientY - previous.clientY;
    if (!gestureMoved && Math.hypot(dx, dy) < 5) return;
    gestureMoved = true;
    const pinching = pointers.size === 2;
    const oldDistance = pinching ? pinchDistance() : 1;
    pointers.set(event.pointerId, event);
    if (pinching) {
      zoomBy(pinchDistance() / oldDistance);
    } else {
      aim(-dx / canvas.clientWidth, dy / canvas.clientHeight);
    }
  }, options);
  canvas.addEventListener('pointerup', (event) => {
    if (!pointers.delete(event.pointerId) || event.pointerType !== 'touch') return;
    const tapped = !pointers.size && !gestureMoved;
    if (tapped && lastTap && event.timeStamp - lastTap.timeStamp < 350 &&
        Math.hypot(event.clientX - lastTap.clientX, event.clientY - lastTap.clientY) < 26) {
      touchToggleAt = event.timeStamp;
      lastTap = undefined;
      toggleLens();
    } else lastTap = tapped ? event : undefined;
  }, options);
  for (const type of ['lostpointercapture', 'pointercancel']) {
    canvas.addEventListener(type, (event) => {
      if (pointers.delete(event.pointerId)) lastTap = undefined;
    }, options);
  }
  canvas.addEventListener(
    'wheel',
    (event) => {
      if (event.ctrlKey || (!standalone && document.activeElement !== canvas)) return;
      event.preventDefault();
      zoomBy(Math.exp(-event.deltaY * 0.001));
    },
    { ...options, passive: false },
  );

  const say = (pt, en) => document.documentElement.lang === 'en' ? en : pt;
  function setLens(active) {
    throughTelescope = active;
    moon.position.copy(active ? distantMoon : wideMoon);
    moon.scale.setScalar(active ? 4.3 : 1);
    moonGlow.scale.setScalar(active ? 7.2 : 1.73);
    host.classList.toggle('lens', active);
    if (lens) {
      lens.textContent = active ? say('Voltar à Sophia', 'Back to Sophia') : say('Pela luneta', 'Telescope');
      lens.setAttribute('aria-pressed', String(active));
    }
    render();
  }

  function resetView() {
    yaw = homeYaw;
    elevation = homeElevation;
    zoom = 1;
    Object.assign(lensView, lensHome);
    setLens(false);
  }
  function togglePlayback() {
    playing = !playing;
    syncPlayback();
  }
  function toggleLens() {
    setLens(!throughTelescope);
  }
  if (standalone) {
    reset.onclick = resetView;
    lens.onclick = toggleLens;
    play.onclick = togglePlayback;
    zoomIn.onclick = () => zoomBy(1.18);
    zoomOut.onclick = () => zoomBy(1 / 1.18);
  }
  canvas.addEventListener('dblclick', (event) => {
    if (event.timeStamp - touchToggleAt > 500) toggleLens();
  }, options);
  (standalone ? window : canvas).addEventListener('keydown', (event) => {
    const step = throughTelescope ? 0.15 : 1 / 24;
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
      case 'ArrowLeft': aim(step, 0); break;
      case 'ArrowRight': aim(-step, 0); break;
      case 'ArrowUp': aim(0, step); break;
      case 'ArrowDown': aim(0, -step); break;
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
