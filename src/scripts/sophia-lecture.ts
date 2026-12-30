// Sophia in her lab coat, explaining the formulas on the whiteboard behind her.
import {
  CanvasTexture, CylinderGeometry, DirectionalLight, HemisphereLight, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, OrthographicCamera, PlaneGeometry, Scene, SkinnedMesh, SRGBColorSpace,
  SphereGeometry, Vector3, WebGLRenderer,
} from 'three';
import { fetchStudioModel, parseStudioModel } from '../../scenes/studio-model.mjs';
import { createRig } from './studio-rig';
import { standing, type Pose } from './studio-choreography';
import { centreX, dressSophia } from './studio-wardrobe';

const model = '/assets/characters/sophia/studio/sophia-v14.glb.gz';
// Each line is chalked in turn while she points to it, then she explains it.
const formulas = [
  'e^{iπ} + 1 = 0',
  '∫ e^{−x²} dx = √π',
  '∇·E = ρ/ε_{0}',
  'iℏ ∂ψ/∂t = Ĥψ',
  'H = −Σ p_{i} log_{2} p_{i}',
  'P(A|B) = P(B|A) P(A) / P(B)',
];
const perLine = 3.2;

function board() {
  const canvas = document.createElement('canvas');
  canvas.width = 1100;
  canvas.height = 840;
  const pen = canvas.getContext('2d')!;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  const font = (size: number) => `${size}px Mynerve, "Cambria Math", "STIX Two Math", cursive`;
  const stroke = (...points: [number, number][]) => {
    pen.beginPath();
    points.forEach(([px, py], i) => (i ? pen.lineTo(px, py) : pen.moveTo(px, py)));
    pen.stroke();
  };
  // "^{…}" raises the braced part and "_{…}" lowers it. The handwriting font has no ∇ or ℏ,
  // so those two are drawn by hand.
  const write = (text: string, x: number, y: number) => {
    for (const piece of text.split(/([\^_]\{[^}]*\}|[∇ℏ])/)) {
      pen.strokeStyle = pen.fillStyle;
      pen.lineWidth = 4;
      pen.lineCap = pen.lineJoin = 'round';
      if (piece === '∇') {
        stroke([x + 4, y - 50], [x + 48, y - 52], [x + 25, y], [x + 4, y - 50]);
        x += 56;
      } else if (piece === 'ℏ') {
        pen.font = font(72);
        pen.fillText('h', x, y);
        stroke([x + 1, y - 37], [x + 30, y - 48]);
        x += pen.measureText('h').width;
      } else if (piece) {
        const shift = /^[\^_]\{/.test(piece) ? (piece[0] === '^' ? -30 : 14) : 0;
        const part = shift ? piece.slice(2, -1) : piece;
        pen.font = font(shift ? 46 : 72);
        pen.fillText(part, x, y + shift);
        x += pen.measureText(part).width;
      }
    }
  };
  const draw = (written: number) => {
    pen.fillStyle = '#c9c4d8';
    pen.fillRect(0, 0, 1100, 840);
    pen.fillStyle = '#fbfaff';
    pen.fillRect(20, 20, 1060, 800);
    formulas.forEach((text, i) => {
      const part = Math.min(1, Math.max(0, written - i));
      if (!part) return;
      const y = 140 + i * 128;
      pen.save();
      pen.beginPath();
      pen.rect(50, y - 100, 1010 * part, 135);
      pen.clip();
      pen.fillStyle = ['#24206b', '#8a1232', '#0b5a5f'][i % 3];
      write(text, 60, y);
      pen.restore();
    });
    texture.needsUpdate = true;
  };
  return { texture, draw };
}

export async function mountLecture(host: HTMLElement, startPaused: boolean, context: WebGL2RenderingContext) {
  const canvas = host.querySelector('canvas')!;
  const { scene: fox } = await parseStudioModel(await fetchStudioModel(model), model.slice(0, model.lastIndexOf('/') + 1));
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.outputColorSpace = SRGBColorSpace;
  const scene = new Scene();
  const camera = new OrthographicCamera(-1.04, 1.04, 0.65, -0.65, 0.1, 10);
  camera.position.set(centreX - 0.38, 0.54, 3);
  const key = new DirectionalLight(0xfff0d0, 2);
  key.position.set(-1, 4, 3);
  scene.add(fox, new HemisphereLight(0xffffff, 0xd9d0ff, 1.7), key);

  // The canvas cannot use the web font until it has loaded.
  await document.fonts.load('72px Mynerve', formulas.join('')).catch(() => {});
  const chalk = board();
  const wall = new Mesh(new PlaneGeometry(1.05, 0.8), new MeshBasicMaterial({ map: chalk.texture }));
  wall.position.set(centreX - 0.85, 0.62, -0.45);
  scene.add(wall);

  const meshes: SkinnedMesh[] = [];
  fox.traverse((node) => {
    if (node instanceof SkinnedMesh) {
      node.frustumCulled = false;
      meshes.push(node);
    }
  });
  const rig = createRig(fox);
  const costume = dressSophia(fox, 'scientist');
  const stick = new Mesh(new CylinderGeometry(0.004, 0.006, 0.3, 8), new MeshStandardMaterial({ color: 0x6b4a2b }));
  const tip = new Mesh(new SphereGeometry(0.01, 12, 8), new MeshStandardMaterial({ color: 0xf6c65a, emissive: 0x6b4a10 }));
  scene.add(stick, tip);
  const hand = fox.getObjectByName('mixamorigRightHand')!;
  const elbow = fox.getObjectByName('mixamorigRightForeArm')!;
  const from = new Vector3(), along = new Vector3(), up = new Vector3(0, 1, 0);

  let t = 0, last = 0, frame = 0, onScreen = false, paused = startPaused, disposed = false, shown = -1;
  const events = new AbortController();
  const ease = (v: number) => v * v * (3 - 2 * v);

  function step(dt: number) {
    t += dt;
    const time = t % (formulas.length * perLine + 3);
    const line = Math.min(formulas.length - 1, Math.floor(time / perLine));
    const local = time - line * perLine;
    // Paused, the whole board is already written.
    const written = paused ? formulas.length : line + Math.min(1, local / 1.3);
    if (Math.abs(written - shown) > 0.01) chalk.draw((shown = written));
    // Point while the line is written, then turn to the reader to explain it.
    const explain = paused ? 1 : ease(Math.min(1, Math.max(0, (local - 1.5) / 0.5)));
    const breath = Math.sin(1.62 * t);
    const high = 0.5 - line * 0.14;
    const pose: Pose = {
      ...standing,
      hipY: standing.hipY + 0.0025 * (breath - 1),
      yaw: -0.12 * (1 - explain),
      rao: 0.95, rau: high, raf: -0.08,
      lao: 0.45 + 0.3 * explain, lau: -0.6 + 0.35 * explain, laf: 0.35 + 0.3 * explain,
      headYaw: -0.45 * (1 - explain), headPitch: -0.12 * high * (1 - explain), look: -(1 - explain),
      headRoll: 0.08 * explain * Math.sin(1.3 * t),
      brow: 0.6 * explain, smile: 0.4 + 0.4 * explain,
    };
    rig.apply(pose, { ear: 0.03 * Math.sin(2 * t), tailLag: 0, tailLift: 0, time: t });
    hand.getWorldPosition(from);
    along.copy(from).sub(elbow.getWorldPosition(new Vector3())).normalize();
    stick.position.copy(from).addScaledVector(along, 0.14);
    stick.quaternion.setFromUnitVectors(up, along);
    tip.position.copy(from).addScaledVector(along, 0.29);
    const blink = Math.exp(-((((t % 4.1) - 3.9) / 0.067) ** 2));
    for (const mesh of meshes) {
      const keys = mesh.morphTargetDictionary, values = mesh.morphTargetInfluences;
      if (!keys || !values) continue;
      values[keys.Blink_Both] = blink;
      values[keys.Smile] = pose.smile * 0.84;
      values[keys.BrowRaise] = pose.brow * 0.52;
    }
    renderer.render(scene, camera);
  }
  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    if (last && now - last < 14) return;
    step(last ? Math.min(0.08, (now - last) / 1000) : 0);
    last = now;
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = 0;
    if (!paused && onScreen && !document.hidden && !disposed) frame = requestAnimationFrame(tick);
  }
  function resize() {
    const width = Math.min(1400, Math.round(host.clientWidth * Math.min(2, devicePixelRatio)));
    renderer.setSize(width, Math.round(width * 0.625), false);
    step(0);
  }
  const visibility = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    sync();
  });
  const size = new ResizeObserver(resize);
  function dispose() {
    if (disposed) return;
    disposed = true;
    sync();
    visibility.disconnect();
    size.disconnect();
    events.abort();
    delete host.dataset.ready;
    host.dataset.static = '';
    costume.dispose();
    chalk.texture.dispose();
    renderer.dispose();
  }
  canvas.addEventListener('webglcontextlost', dispose, { signal: events.signal });
  document.addEventListener('visibilitychange', sync, { signal: events.signal });
  resize();
  host.dataset.ready = '';
  visibility.observe(host);
  size.observe(host);
  return dispose;
}
