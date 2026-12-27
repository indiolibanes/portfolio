import { createRig } from './studio-rig';
import { dressSophia } from './studio-wardrobe';
import { tutu, fringe } from './studio-cloth';
import { showAt, standing, type Act, type Pose } from './studio-choreography';
import { studioCamera } from './studio-camera';
import {
  Scene,
  OrthographicCamera,
  WebGLRenderer,
  HemisphereLight,
  DirectionalLight,
  Vector3,
  SkinnedMesh,
  MeshStandardMaterial,
  SRGBColorSpace,
} from 'three';
import { fetchStudioModel, parseStudioModel } from '../../scenes/studio-model.mjs';

const model = '/assets/characters/sophia/studio/sophia-v14.glb.gz';
const pulse = (x: number, width: number) => Math.exp(-((x / width) ** 2));
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
// She stands for a moment before the first step.
const leadIn = 0.7;

export async function mountSophia(
  host: HTMLElement,
  startPaused: boolean,
  context: WebGL2RenderingContext,
  download: Promise<ArrayBuffer> = fetchStudioModel(model),
) {
  const canvas = host.querySelector('canvas')!;
  const curtain = host.querySelector<HTMLElement>('.curtain')!;
  const { scene: fox } = await parseStudioModel(await download, model.slice(0, model.lastIndexOf('/') + 1));
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.outputColorSpace = SRGBColorSpace;
  const scene = new Scene();
  const camera = new OrthographicCamera(-0.7, 0.7, 0.65, -0.65, 0.1, 10);
  camera.position.set(-0.025, 0.525, 3);
  const key = new DirectionalLight(0xffebae, 2.4);
  key.position.set(-1, 5, 3);
  const rim = new DirectionalLight(0xffc332, 3.8);
  rim.position.set(0, 3, -3);
  scene.add(fox, new HemisphereLight(0xfffaff, 0xffddcf, 1.55), key, rim);
  const meshes: SkinnedMesh[] = [];
  fox.traverse((node) => {
    if (node instanceof SkinnedMesh) {
      node.frustumCulled = false;
      meshes.push(node);
    }
  });

  const rig = createRig(fox);
  const costume = dressSophia(fox);
  const skirts: Partial<Record<Act, ReturnType<typeof tutu>>> = { ballet: tutu(fox), jazz: fringe(fox) };
  for (const skirt of Object.values(skirts)) scene.add(skirt!.mesh);

  let worn: Act | undefined;
  let curtainClosure = 0;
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
    notice = -10,
    blink = 2.4,
    heading = 0,
    tailLag = 0;
  const events = new AbortController();
  const options = { signal: events.signal };
  // The warm rim light sits behind her. Seen from the back it becomes a front light and burns out the suit,
  // so it fades as the camera orbits round.
  const gaze = new Vector3();
  const view = studioCamera(host, camera, () => {
    rim.intensity = 1.1 + 2.7 * Math.max(0, -camera.getWorldDirection(gaze).z);
    renderer.render(scene, camera);
  }, events.signal);

  // A tap or a hovered link gets a wave, without stopping the dance.
  function greeting(pose: Pose) {
    const since = t - notice;
    const amount = pulse(since - 0.8, 0.5);
    if (amount < 0.02) return 0;
    const wave = Math.sin(13 * since);
    pose.rao += (0.82 + 0.12 * wave - pose.rao) * amount;
    pose.rau += (0.42 - pose.rau) * amount;
    pose.raf += (0.45 - pose.raf) * amount;
    pose.rw += 0.35 * wave * amount;
    pose.headRoll += 0.14 * amount;
    pose.smile = Math.max(pose.smile, amount);
    pose.brow = Math.max(pose.brow, 0.6 * amount);
    return pulse(since - 0.3, 0.12);
  }

  function step(dt: number) {
    t += dt;
    const weight = 1 - Math.exp(-5 * dt);
    x += (targetX - x) * weight;
    y += (targetY - y) * weight;
    const show = showAt(t - leadIn);
    if (show.closure !== curtainClosure) {
      curtainClosure = show.closure;
      curtain.style.setProperty('--curtain', String(show.closure));
    }
    const changed = show.act.name !== worn;
    if (changed) {
      worn = show.act.name;
      costume.select(worn);
      for (const [name, skirt] of Object.entries(skirts)) skirt!.mesh.visible = name === worn;
      host.dataset.dance = worn;
    }
    const pose = t < leadIn ? { ...standing } : show.act.pose(show.time);
    const breath = Math.sin(1.62 * t);
    pose.hipY += 0.0025 * (breath - 1);
    pose.headYaw += 0.2 * x;
    pose.headPitch += 0.1 * y;
    pose.look += x;
    const twitch = greeting(pose);
    // The tail trails behind a turn and lifts with its speed.
    // A finished pirouette drops its full turns, so compare headings around the circle.
    const turned = Math.atan2(Math.sin(pose.yaw - heading), Math.cos(pose.yaw - heading));
    const rate = !changed && dt > 0 ? clamp(turned / dt, -14, 14) : 0;
    heading = pose.yaw;
    tailLag += (-0.075 * rate - tailLag) * (changed ? 1 : 1 - Math.exp(-7 * dt));
    rig.apply(pose, {
      ear: 0.45 * twitch + 0.03 * Math.sin(2 * t),
      tailLag,
      tailLift: Math.min(0.5, Math.abs(tailLag) * 0.5),
      time: t,
    });
    if (t > blink + 0.28) blink = t + 3.2 + Math.random() * 2.4;
    for (const mesh of meshes) {
      const keys = mesh.morphTargetDictionary,
        values = mesh.morphTargetInfluences;
      if (!keys || !values) continue;
      // A blink closes the lid fully; lowered lids held by a pose stay a little more open.
      values[keys.Blink_Both] = Math.max(pulse(t - blink, 0.067), clamp(pose.blink, 0, 1) * 0.84);
      values[keys.Smile] = clamp(pose.smile, 0, 1) * 0.84;
      values[keys.BrowRaise] = clamp(pose.brow, 0, 1) * 0.52;
      values[keys.Wind_Chest_6mm] = 0.4 + 0.38 * breath;
    }
    const skirt = skirts[worn!];
    if (skirt) {
      if (changed) skirt.settle();
      skirt.update(dt);
    }
    renderer.render(scene, camera);
  }
  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    // Keep the curtain on the same frame clock as the choreography.
    if (last && now - last < 14) return;
    step(last ? Math.min(0.08, (now - last) / 1000) : 0);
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
    step(0);
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    sync();
    visibility.disconnect();
    size.disconnect();
    events.abort();
    delete host.dataset.ready;
    host.dataset.static = '';
    canvas.tabIndex = -1;
    for (const mesh of meshes) {
      mesh.geometry.dispose();
      mesh.skeleton.dispose();
      const material = mesh.material as MeshStandardMaterial;
      material.map?.image?.close?.();
      material.map?.dispose();
      material.dispose();
    }
    for (const skirt of Object.values(skirts)) skirt!.dispose();
    costume.dispose();
    renderer.dispose();
  }
  canvas.addEventListener('webglcontextlost', dispose, options);
  document.addEventListener('visibilitychange', sync, options);
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  reduceMotion.addEventListener('change', () => {
    paused = reduceMotion.matches;
    sync();
  }, options);
  canvas.addEventListener('keydown', (event) => {
    if (event.code !== 'Space') return;
    event.preventDefault();
    if (event.repeat) return;
    paused = !paused;
    sync();
  }, options);
  const intro = host.closest('section')!;
  intro.addEventListener(
    'pointermove',
    (e) => {
      if (paused || view.dragging || e.pointerType === 'touch') return;
      const rect = host.getBoundingClientRect();
      targetX = clamp(((e.clientX - rect.left) / rect.width) * 2 - 0.8, -1, 1);
      targetY = clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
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
    if (!paused && t - notice > 1.8) notice = t;
  }
  canvas.addEventListener(
    'pointerup',
    () => {
      if (view.tapped) greet();
    },
    options,
  );
  intro.querySelectorAll('a').forEach((link) => {
    link.addEventListener('focus', greet, options);
    link.addEventListener('pointerenter', greet, options);
  });
  try {
    if (
      context.isContextLost() ||
      !meshes.length ||
      meshes.some((mesh) => !(mesh.material as MeshStandardMaterial).map)
    ) {
      throw Error('Sophia could not be displayed');
    }
    resize();
    host.dataset.ready = '';
    visibility.observe(host);
    size.observe(host);
  } catch (error) {
    dispose();
    throw error;
  }
  return dispose;
}
