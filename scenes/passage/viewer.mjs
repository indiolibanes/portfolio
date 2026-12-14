import { closeFlightSuit } from './suit.mjs';
import { rainbowExhaust } from './exhaust.mjs';
import { fitFlightWave, flightStars } from './wave.mjs';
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
  Texture,
  RepeatWrapping,
  ClampToEdgeWrapping,
  WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { sky, sun } from './sky.mjs';

export async function mount(host) {
  const canvas = host.querySelector('canvas');
  // Keep the astronaut export separate from the older unsuited model in browser and CDN caches.
  const response = await fetch('/passage/astronaut-flight-v1.glb.gz');
  if (!response.ok) throw Error('Missing flight');
  const bytes = await response.arrayBuffer();
  const glb =
    new Uint8Array(bytes)[0] === 31
      ? await new Response(
          new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')),
        ).arrayBuffer()
      : bytes;
  // The site disallows fetch(blob:). Decode embedded images directly instead
  // of asking ImageBitmapLoader to fetch a temporary URL.
  const loader = new GLTFLoader();
  loader.register((parser) => ({
    name: 'PassageTextures',
    async loadTexture(index) {
      const { source, sampler } = parser.json.textures[index];
      const { bufferView, mimeType } = parser.json.images[source];
      const data = await parser.getDependency('bufferView', bufferView);
      const image = await createImageBitmap(new Blob([data], { type: mimeType }), {
        colorSpaceConversion: 'none',
      });
      const texture = new Texture(image);
      const settings = parser.json.samplers?.[sampler];
      texture.wrapS = settings?.wrapS === 33071 ? ClampToEdgeWrapping : RepeatWrapping;
      texture.wrapT = settings?.wrapT === 33071 ? ClampToEdgeWrapping : RepeatWrapping;
      texture.flipY = false;
      texture.needsUpdate = true;
      return texture;
    },
  }));
  const { scene: flight, animations } = await loader.parseAsync(glb, '');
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
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  const scene = new Scene();
  const camera = new PerspectiveCamera(40, 1.5, 0.01, 50);
  fitFlightWave(flight, animations[0]);
  const mixer = new AnimationMixer(flight);
  mixer.clipAction(animations[0]).play();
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
  flight.rotation.y = grains.rotation.y = 0.49;
  scene.add(grains);

  const initialDistance = 2.54;
  let yaw = 0,
    pitch = 0,
    distance = initialDistance,
    visible = false,
    frame = 0,
    last = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reduced.matches;
  const toggle = host.querySelector('[data-play]');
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
    if (dt >= 1 / 30) {
      mixer.update(dt);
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
    toggle.dataset.paused = String(paused);
    if (visible && !document.hidden && !paused) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  // Touch has no Home key: give the same way back that the other two scenes have.
  host.querySelector('[data-recentre]').onclick = () => {
    yaw = pitch = 0;
    distance = initialDistance;
    draw();
  };
  toggle.onclick = () => {
    paused = !paused;
    sync();
  };
  reduced.onchange = () => {
    paused = reduced.matches;
    sync();
  };
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(canvas);
  function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(host.clientWidth, host.clientHeight, false);
    camera.aspect = host.clientWidth / host.clientHeight;
    camera.updateProjectionMatrix();
    draw();
  }
  new ResizeObserver(resize).observe(host);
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
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, e);
  };
  canvas.onlostpointercapture = (e) => pointers.delete(e.pointerId);
  canvas.onpointermove = (e) => {
    const old = pointers.get(e.pointerId);
    if (!old) return;
    const before = pointers.size === 2 ? span() : 0;
    pointers.set(e.pointerId, e);
    if (before) adjust(0, 0, before / Math.max(1, span()));
    else if (pointers.size === 1)
      adjust((old.clientX - e.clientX) * 0.012, (old.clientY - e.clientY) * 0.012);
  };
  canvas.onwheel = (e) => {
    e.preventDefault();
    adjust(0, 0, Math.exp(e.deltaY * 0.001));
  };
  canvas.onkeydown = (e) => {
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
  };
  mixer.update(0);
  updateStars(0);
  resize();
  sync();
  host.dataset.ready = '';
  canvas.focus({ preventScroll: true });
}
