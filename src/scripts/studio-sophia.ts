import { jazzSteps } from './studio-steps';
import { dressSophia } from './studio-costume';
import { studioCamera } from './studio-camera';
import {
  Scene,
  OrthographicCamera,
  WebGLRenderer,
  HemisphereLight,
  DirectionalLight,
  Quaternion,
  Vector3,
  SkinnedMesh,
  MeshStandardMaterial,
  SRGBColorSpace,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const model = '/assets/characters/sophia/studio/sophia-v14.glb.gz';
const pulse = (x: number, width: number) => Math.exp(-((x / width) ** 2));

export async function mountSophia(host: HTMLElement, signal: AbortSignal, startPaused = false) {
  const canvas = host.querySelector('canvas')!;
  const toggle = host.querySelector<HTMLButtonElement>('[data-pause]')!;
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!context) throw Error('WebGL2 unavailable');
  const response = await fetch(model, { signal });
  if (!response.ok) throw Error('Sophia asset unavailable');
  const bytes = await response.arrayBuffer();
  // Some CDNs already decode gzip on the wire.
  const glb =
    new Uint8Array(bytes)[0] === 31
      ? await new Response(
          new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')),
        ).arrayBuffer()
      : bytes;
  signal.throwIfAborted();
  const { scene: fox } = await new GLTFLoader().parseAsync(glb, model.slice(0, model.lastIndexOf('/') + 1));
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.outputColorSpace = SRGBColorSpace;
  const scene = new Scene();
  const camera = new OrthographicCamera(-0.7, 0.7, 0.65, -0.65, 0.1, 10);
  camera.position.set(-0.025, 0.525, 3);
  const key = new DirectionalLight(0xfff1df, 1.85);
  key.position.set(-2, 4, 4);
  scene.add(fox, new HemisphereLight(0xfffaff, 0xffe0d7, 2.03), key);
  fox.updateMatrixWorld(true);

  // Express each axis in the joint's bind space. Never accumulate offsets.
  function pivot(name: string, x: number, y: number, z: number) {
    const joint = fox.getObjectByName(name);
    if (!joint) throw Error('Missing Sophia joint ' + name);
    const rest = joint.quaternion.clone();
    const axis = new Vector3(x, y, z)
      .normalize()
      .applyQuaternion(joint.getWorldQuaternion(new Quaternion()).invert());
    const delta = new Quaternion();
    return (angle: number) => joint.quaternion.copy(rest).multiply(delta.setFromAxisAngle(axis, angle));
  }
  const yaw = pivot('mixamorigHead', 0, 1, 0);
  const nod = pivot('mixamorigNeck', 1, 0, 0);
  const tilt = pivot('mixamorigSpine2', 0, 0, 1);
  const shoulder = pivot('mixamorigRightArm', 0, 0, 1);
  const elbow = pivot('mixamorigRightForeArm', -1, 0, -0.48);
  const wrist = pivot('mixamorigRightHand', 0, 0, 1);
  const relax = pivot('mixamorigLeftArm', 0, 0, 1);
  const reach = pivot('mixamorigLeftForeArm', -1, 0, 0);
  const ears = ['L', 'R'].map((side) => pivot('POC_EarBase_' + side, 0, 0, 1));
  const eyes = ['L', 'R'].map((side) => pivot('POC_Eye_' + side, 0, 1, 0));
  const tail = Array.from({ length: 6 }, (_, i) => pivot('POC_Tail_0' + (i + 1), 0, 0, 1));
  const meshes: SkinnedMesh[] = [];
  fox.traverse((node) => {
    if (node instanceof SkinnedMesh) {
      node.frustumCulled = false;
      meshes.push(node);
    }
  });

  const costume = dressSophia(fox);
  const steps = jazzSteps(fox);
  const controls = host.querySelector<HTMLElement>('[data-camera]')!;
  const jazz = host.querySelector<HTMLButtonElement>('[data-jazz]')!;
  const moonwalk = host.querySelector<HTMLButtonElement>('[data-moonwalk]')!;
  let glide = false;
  let dance = -10;
  let t = 0,
    last = 0,
    frame = 0,
    onScreen = false,
    paused = startPaused,
    disposed = false;
  let targetX = 0,
    targetY = 0,
    x = 0,
    y = 0,
    notice = 0,
    blink = 1.55;
  const events = new AbortController();
  const options = { signal: events.signal };
  const view = studioCamera(host, camera, () => renderer.render(scene, camera), events.signal);
  function pose(dt: number) {
    t += dt;
    const weight = 1 - Math.exp(-5 * dt);
    x += (targetX - x) * weight;
    y += (targetY - y) * weight;
    const beat = t - notice;
    const attention = pulse(beat - 0.52, 0.38);
    const breath = Math.sin(1.62 * t);
    // Eight counts of swing with alternating support.
    const bar = Math.min(1, (t - dance) / 6);
    steps(bar, glide);
    const envelope = Math.sin(Math.PI * bar) ** 2;
    const swing = (glide ? 0.55 : 1) * envelope * Math.sin(8 * Math.PI * bar);
    const bounce = envelope * Math.sin(16 * Math.PI * bar);

    const welcome = pulse(beat - 0.63, 0.4);
    shoulder(0.045 - 0.34 * envelope - 0.42 * swing - 0.38 * welcome + 0.018 * breath);
    elbow(0.55 * envelope + 0.4 * bounce + 0.48 + 0.92 * welcome);
    wrist(0.4 * bounce + 0.26 * welcome * Math.sin(14 * beat));
    relax(0.46 * envelope - 0.42 * swing - 0.045 + 0.018 * breath);
    reach(0.55 * envelope - 0.4 * bounce + 0.36);
    yaw(0.17 * swing + 0.16 * x - 0.095 * attention - 0.09);
    nod((glide ? 0.135 * envelope : 0) + 0.068 * bounce + 0.09 * y + 0.045 * attention + 0.012 * breath);
    tilt(0.072 * swing + 0.012 * breath - 0.024 * attention);
    eyes.forEach((turn) => turn(0.055 * x));
    ears.forEach((turn, i) =>
      turn((i ? -1 : 1) * (0.14 * pulse(beat - 0.28 - 0.12 * i, 0.115) + 0.018 * Math.sin(t * 2 + i))),
    );
    tail.forEach((turn, i) => turn((0.035 + 0.005 * i) * Math.sin(t * 1.55 - i * 0.48) + 0.03 * attention));
    if (t > blink + 0.28) blink = t + 3.4 + Math.random() * 2.4;
    for (const mesh of meshes) {
      const keys = mesh.morphTargetDictionary!,
        values = mesh.morphTargetInfluences!;
      // Full closure recesses the iris on v1.4. Keep the blink brief and partial.
      values[keys.Blink_Both] = 0.84 * pulse(t - blink, 0.067);
      values[keys.Smile] = 0.32 + 0.52 * attention;
      values[keys.BrowRaise] = 0.52 * attention;
      values[keys.Wind_Chest_6mm] = 0.4 + 0.38 * breath;
    }
    renderer.render(scene, camera);
  }
  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    if (last && now - last < 32) return;
    pose(last ? Math.min(0.08, (now - last) / 1000) : 0);
    last = now;
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = 0;
    if (!paused && onScreen && !document.hidden && !disposed) frame = requestAnimationFrame(tick);
  }
  const visibility = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    sync();
  });
  const size = new ResizeObserver(resize);
  function resize() {
    const width = Math.min(1050, Math.round(host.clientWidth * Math.min(2, devicePixelRatio)));
    renderer.setSize(width, Math.round((width * 520) / 560), false);
    pose(0);
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    sync();
    visibility.disconnect();
    size.disconnect();
    events.abort();
    canvas.hidden = controls.hidden = true;
    for (const mesh of meshes) {
      mesh.geometry.dispose();
      mesh.skeleton.dispose();
      const material = mesh.material as MeshStandardMaterial;
      material.map?.image?.close?.();
      material.map?.dispose();
      material.dispose();
    }
    costume.dispose();
    renderer.dispose();
  }
  canvas.addEventListener('webglcontextlost', dispose, options);
  document.addEventListener('visibilitychange', sync, options);
  toggle.addEventListener(
    'click',
    () => {
      paused = !paused;
      toggle.setAttribute('aria-pressed', String(!paused));
      sync();
    },
    options,
  );
  const intro = host.closest('section')!;
  intro.addEventListener(
    'pointermove',
    (e) => {
      if (paused || view.dragging || e.pointerType === 'touch') return;
      const rect = host.getBoundingClientRect();
      targetX = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 0.8));
      targetY = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    },
    options,
  );
  intro.addEventListener(
    'pointerleave',
    () => {
      targetX = targetY = 0;
    },
    options,
  );
  function greet() {
    if (!paused && t - notice > 1.6) notice = t;
  }
  canvas.addEventListener(
    'pointerup',
    () => {
      if (view.tapped) greet();
    },
    options,
  );
  for (const button of [moonwalk, jazz]) {
    button.addEventListener(
      'click',
      () => {
        if (paused) toggle.click();
        if (t - dance < 6 && glide === (button === moonwalk)) return;
        steps(1);
        glide = button === moonwalk;
        dance = t;
      },
      options,
    );
  }
  intro.querySelectorAll('a').forEach((link) => {
    link.addEventListener('focus', greet, options);
    link.addEventListener('pointerenter', greet, options);
  });
  try {
    if (
      signal.aborted ||
      context.isContextLost() ||
      !meshes.length ||
      meshes.some((mesh) => !(mesh.material as MeshStandardMaterial).map)
    ) {
      throw Error('Sophia could not be displayed');
    }
    resize();
    canvas.hidden = controls.hidden = false;
    toggle.setAttribute('aria-pressed', String(!paused));
    visibility.observe(host);
    size.observe(host);
  } catch (error) {
    dispose();
    throw error;
  }
  return dispose;
}
