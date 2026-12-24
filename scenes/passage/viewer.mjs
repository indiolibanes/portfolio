import { closeFlightSuit } from './suit.mjs';
import { rainbowExhaust } from './exhaust.mjs';
import { fitFlightWave, flightStars } from './wave.mjs';
import { flightGestures } from './gestures.mjs';
import {
  AnimationMixer,
  BufferGeometry,
  DirectionalLight,
  Float32BufferAttribute,
  HemisphereLight,
  FrontSide,
  MathUtils,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  Scene,
  WebGLRenderer,
} from 'three';
import { fetchStudioModel, parseStudioModel } from '../studio-model.mjs';
import { sky, sun } from './sky.mjs';

export async function mount(host, startPaused, context, download) {
  const canvas = host.querySelector('canvas');
  const model = await (download ?? fetchStudioModel('/passage/astronaut-flight-v1.glb.gz'));
  const { scene: flight, animations } = await parseStudioModel(model);
  // Keep the skinned visor and avoid tinting the face twice through the dome.
  const dome = flight.getObjectByName('Helmet_Glass');
  if (!dome || !dome.isMesh) throw Error('Missing helmet in the astronaut flight asset');
  const visor = dome.material;
  visor.side = FrontSide;
  visor.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `float rim = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);
       diffuseColor.a = 0.065 + 0.74 * rim;
       outgoingLight += vec3(0.38, 0.63, 1.0) * rim;
       #include <opaque_fragment>`,
    );
  };
  const renderer = new WebGLRenderer({ canvas, context, antialias: true });
  const scene = new Scene();
  const camera = new PerspectiveCamera(40, 1.5, 0.01, 50);
  fitFlightWave(flight, animations[0]);
  const mixer = new AnimationMixer(flight);
  mixer.clipAction(animations[0]).play();
  const gestures = flightGestures(flight);
  const updateStars = flightStars(flight);
  closeFlightSuit(flight);
  const updateExhaust = rainbowExhaust(flight);
  const heavens = sky();
  const rim = new DirectionalLight(0xffe2ac, 3.1);
  rim.position.copy(sun);
  const fill = new DirectionalLight(0xfff4ec, 1.8);
  fill.position.set(-3, 4, 3);
  scene.add(heavens.mesh, flight, rim, fill, new HemisphereLight(0xdbeaff, 0xffd1af, 1.48));

  // Match the source's -X heading. The tracking camera cancels the ship's
  // translation, so dust crosses the frame along +X without moving the stars.
  const dust = new BufferGeometry();
  const coords = [];
  for (let i = 0; i < 95; i++)
    coords.push(8 * Math.random() - 4, 4 * Math.random() - 1.5, -3 * Math.random() - 0.3);
  dust.setAttribute('position', new Float32BufferAttribute(coords, 3));
  const grains = new Points(
    dust,
    new PointsMaterial({ color: 0xffe5ba, size: 0.009, transparent: true, opacity: 0.48 }),
  );
  flight.rotation.y = grains.rotation.y = 0.82;
  scene.add(grains);

  const initialDistance = 2.54;
  let yaw = 0,
    pitch = 0,
    distance = initialDistance,
    visible = false,
    frame = 0,
    last = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = startPaused || reduced.matches;
  const events = new AbortController();
  const options = { signal: events.signal };
  function draw() {
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
    camera.position.set(0, 0, distance).applyQuaternion(camera.quaternion);
    camera.position.x += 0.02;
    camera.position.y += 0.58;
    camera.position.z -= 0.1;
    renderer.render(scene, camera);
  }
  function tick(now) {
    const dt = Math.min((now - last) / 1000, 0.1);
    // Up to 60 frames a second, also on faster screens.
    if (dt >= 1 / 66) {
      gestures.restore();
      mixer.update(dt);
      gestures.apply(mixer.time);
      updateStars(mixer.time);
      updateExhaust(mixer.time);
      heavens.advance(mixer.time, camera);
      const pos = dust.attributes.position;
      for (let i = 0; i < pos.count; i++) pos.setX(i, ((pos.getX(i) + 4 + dt * 0.48) % 8) - 4);
      pos.needsUpdate = true;
      draw();
      last = now;
    }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (visible && !document.hidden && !paused) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  reduced.addEventListener('change', () => {
    paused = reduced.matches;
    sync();
  }, options);
  document.addEventListener('visibilitychange', sync, options);
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    renderer.setSize(host.clientWidth, host.clientHeight, false);
    camera.aspect = host.clientWidth / host.clientHeight;
    camera.updateProjectionMatrix();
    draw();
  }
  const size = new ResizeObserver(resize);
  const pointers = new Map();
  const span = () => {
    const [a, b] = pointers.values();
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  };
  function adjust(x, y, factor = 1) {
    const turn = 2 * Math.PI;
    yaw = MathUtils.clamp(yaw + x, -turn, turn);
    pitch = MathUtils.clamp(pitch + y, -turn, turn);
    distance = MathUtils.clamp(distance * factor, 0.82, 3.4);
    draw();
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || pointers.size >= 2) return;
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, e);
  }, options);
  for (const type of ['lostpointercapture', 'pointerup', 'pointercancel']) {
    canvas.addEventListener(type, (e) => pointers.delete(e.pointerId), options);
  }
  canvas.addEventListener('pointermove', (e) => {
    const old = pointers.get(e.pointerId);
    if (!old) return;
    const before = pointers.size === 2 ? span() : 0;
    pointers.set(e.pointerId, e);
    if (before) adjust(0, 0, before / Math.max(1, span()));
    else if (pointers.size === 1)
      adjust((old.clientX - e.clientX) * 0.012, (old.clientY - e.clientY) * 0.012);
  }, options);
  canvas.addEventListener('wheel', (e) => {
    if (e.ctrlKey || document.activeElement !== canvas) return;
    e.preventDefault();
    adjust(0, 0, Math.exp(e.deltaY * 0.001));
  }, { ...options, passive: false });
  canvas.addEventListener('dblclick', () => adjust(-yaw, -pitch, initialDistance / distance), options);
  canvas.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
      e.preventDefault();
      if (!e.repeat) {
        paused = !paused;
        sync();
      }
      return;
    }
    const key = {
      ArrowRight: [0.15, 0],
      ArrowLeft: [-0.15, 0],
      ArrowDown: [0, 0.15],
      ArrowUp: [0, -0.15],
      '+': [0, 0, 0.88],
      '=': [0, 0, 0.88],
      '-': [0, 0, 1.14],
      Home: [-yaw, -pitch, initialDistance / distance],
    }[e.key];
    if (key) {
      e.preventDefault();
      adjust(...key);
    }
  }, options);
  canvas.addEventListener('webglcontextlost', () => {
    visible = false;
    sync();
    events.abort();
    size.disconnect();
    visibility.disconnect();
    renderer.dispose();
    delete host.dataset.ready;
    host.dataset.static = '';
    canvas.tabIndex = -1;
  }, options);
  mixer.update(0);
  updateStars(0);
  resize();
  sync();
  host.dataset.ready = '';
  visibility.observe(host);
  size.observe(host);
}
