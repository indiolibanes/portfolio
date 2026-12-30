// Sophia in her lab coat: she walks to the whiteboard, writes each formula, comes back and points
// at them. The timeline says where she should be; springs and a distance-driven walk cycle get her there.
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
const formulas = [
  'e^{iπ} + 1 = 0',
  '∫ e^{−x²} dx = √π',
  '∇·E = ρ/ε_{0}',
  'iℏ ∂ψ/∂t = Ĥψ',
  'H = −Σ p_{i} log_{2} p_{i}',
  'P(A|B) = P(B|A) P(A) / P(B)',
];
const inks = ['#24206b', '#8a1232', '#0b5a5f'];
// The board in the scene (metres) and on its canvas (pixels).
const wallWidth = 1.05, wallHeight = 0.66, wallX = centreX - 0.85, wallY = 0.55;
const pxWidth = 1100, pxHeight = 690, textLeft = 60;
const baseline = (i: number) => 120 + i * 94;
const worldX = (px: number) => wallX + (px / pxWidth - 0.5) * wallWidth;
const worldY = (py: number) => wallY + (0.5 - py / pxHeight) * wallHeight;
// How far to the left of her body the marker writes.
const reach = 0.28;

function board() {
  const canvas = document.createElement('canvas');
  canvas.width = pxWidth;
  canvas.height = pxHeight;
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
  // so those two are drawn by hand. Returns where the line ends.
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
    return x;
  };
  const ends = formulas.map((text, i) => write(text, textLeft, baseline(i)));
  /** `written` counts finished lines plus the fraction of the next one. */
  const draw = (written: number, alpha: number) => {
    pen.globalAlpha = 1;
    pen.fillStyle = '#c9c4d8';
    pen.fillRect(0, 0, pxWidth, pxHeight);
    pen.fillStyle = '#fbfaff';
    pen.fillRect(20, 20, pxWidth - 40, pxHeight - 40);
    pen.globalAlpha = alpha;
    formulas.forEach((text, i) => {
      const part = Math.min(1, Math.max(0, written - i));
      if (!part) return;
      pen.save();
      pen.beginPath();
      pen.rect(textLeft - 10, baseline(i) - 80, (ends[i] - textLeft + 20) * part, 112);
      pen.clip();
      pen.fillStyle = inks[i % 3];
      write(text, textLeft, baseline(i));
      pen.restore();
    });
    texture.needsUpdate = true;
  };
  return { texture, draw, ends };
}

type Kind = 'wait' | 'walk' | 'write' | 'explain' | 'point' | 'rest' | 'wipe';
interface Beat { kind: Kind; line: number; start: number; length: number; from: number; to: number }

// Just left of her home spot, within the pointer's reach of the board.
const home = -0.06;

/** The lesson as a list of beats; `from` and `to` are how far she stands from her home spot. */
function lesson(ends: number[]) {
  const beats: Beat[] = [];
  // The lesson starts where it ends, so the loop has no jump.
  let at = 0, x = home;
  const add = (kind: Kind, line: number, length: number, to = x) => {
    beats.push({ kind, line, start: at, length, from: x, to });
    at += length;
    x = to;
  };
  const stand = (px: number) => worldX(px) + reach - centreX;
  const walk = (line: number, to: number) => add('walk', line, Math.max(0.6, Math.abs(to - x) / 0.6), to);
  add('wait', 0, 0.7);
  ends.forEach((end, i) => {
    walk(i, stand(textLeft));
    add('write', i, Math.min(2.6, Math.max(1.3, (end - textLeft) / 380)), stand(end));
    add('explain', i, 0.7);
  });
  walk(0, home);
  ends.forEach((_, i) => add('point', i, 1.3));
  const restStart = at;
  add('rest', 0, 2.4);
  add('wipe', 0, 0.8);
  return { beats, total: at, restStart };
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
  const wall = new Mesh(new PlaneGeometry(wallWidth, wallHeight), new MeshBasicMaterial({ map: chalk.texture }));
  wall.position.set(wallX, wallY, -0.45);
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
  const wood = new MeshStandardMaterial({ color: 0x6b4a2b });
  const gold = new MeshStandardMaterial({ color: 0xf6c65a, emissive: 0x6b4a10 });
  const ink = new MeshStandardMaterial({ color: 0x24206b });
  // Both are one metre long and stretched from her hand to the tip.
  const stick = new Mesh(new CylinderGeometry(0.004, 0.006, 1, 8), wood);
  const marker = new Mesh(new CylinderGeometry(0.009, 0.009, 1, 10), ink);
  const tip = new Mesh(new SphereGeometry(0.01, 12, 8), gold);
  scene.add(stick, marker, tip);
  const arm = rig.arms[1];
  const hand = arm.joints[2], shoulder = arm.joints[0];
  const up = new Vector3(0, 1, 0), elbowOut = new Vector3(-0.55, -0.7, -0.45).normalize();
  const along = new Vector3(), from = new Vector3(), goal = new Vector3(), base = new Vector3();
  const plan = lesson(chalk.ends);

  let t = 0, last = 0, frame = 0, onScreen = false, paused = startPaused, disposed = false, snap = true;
  let shown = -1, shownAlpha = -1, previousX = home, walked = 0, gait = 0, direction = -1;
  const events = new AbortController();
  const ease = (v: number) => v * v * (3 - 2 * v);
  const clamp = (v: number, low = 0, high = 1) => Math.min(high, Math.max(low, v));
  // Where the marker (or pointer) wants to be, relative to where she stands.
  const aim = new Vector3(), aimNow = new Vector3();
  const soft = { yaw: 0, headYaw: 0, headPitch: 0, look: 0, smile: 0.4, brow: 0, reachOut: 0, dip: 0, toes: 0 };

  function step(dt: number) {
    t += dt;
    if (paused) t = plan.restStart + 1;
    const time = t % plan.total;
    const beat = plan.beats.find((b) => time < b.start + b.length) ?? plan.beats[0];
    const local = clamp((time - beat.start) / beat.length);
    const { kind, line } = beat;
    const x = beat.from + (beat.to - beat.from) * (kind === 'write' ? local : ease(local));

    // The board: what is on it, and how faded while it is wiped.
    const lines = formulas.length;
    let written = kind === 'write' ? line + local : kind === 'explain' ? line + 1 : kind === 'walk' && beat.to !== home ? line : lines;
    if (kind === 'wait') written = 0;
    const alpha = kind === 'wipe' ? 1 - local : 1;
    if (Math.abs(written - shown) > 0.004 || Math.abs(alpha - shownAlpha) > 0.02) chalk.draw((shown = written), (shownAlpha = alpha));

    // What her body should be doing in this beat.
    const want = { yaw: 0, headYaw: 0, headPitch: 0, look: 0, smile: 0.5, brow: 0.1, reachOut: 0, dip: 0, toes: 0 };
    const nextWrite = kind === 'walk' && beat.to !== home;
    if (kind === 'write' || nextWrite) {
      const px = kind === 'write' ? textLeft + (chalk.ends[line] - textLeft) * local : textLeft;
      const scribble = kind === 'write' ? 0.014 * Math.sin(local * (chalk.ends[line] - textLeft) / 17) : 0;
      const y = worldY(baseline(line) - 24) + scribble;
      // Ahead of the line start while walking there, so the arm is up when she arrives.
      aim.set(worldX(px) - centreX - x, y, 0.06);
      if (kind === 'write') Object.assign(want, { yaw: -0.7, headYaw: -0.42, headPitch: -(y - 0.56) * 0.7, look: -1, smile: 0.35 });
      else Object.assign(want, { yaw: -1.15, headYaw: -0.1 });
      want.reachOut = kind === 'write' ? 1 : ease(clamp((local - 0.55) / 0.45));
      want.dip = want.reachOut * clamp((0.52 - y) / 0.2);
      want.toes = want.reachOut * clamp((y - 0.66) / 0.12);
    } else if (kind === 'walk') {
      Object.assign(want, { yaw: 1, headYaw: 0.1 });
    } else if (kind === 'explain') {
      Object.assign(want, { yaw: -0.1, headYaw: 0.12, smile: 0.85, brow: 0.6 });
    } else if (kind === 'point') {
      aim.set(worldX(chalk.ends[line]) - centreX - x + 0.02, worldY(baseline(line) - 24), 0.1);
      const tell = ease(clamp((local - 0.45) / 0.3));
      Object.assign(want, { yaw: -0.2 * (1 - tell), headYaw: -0.4 * (1 - tell), look: -(1 - tell), smile: 0.4 + 0.45 * tell, brow: 0.6 * tell, reachOut: 1 });
    } else if (kind === 'rest') {
      Object.assign(want, { smile: 0.95, brow: 0.3 });
    }

    // Ease every part towards it; the face and the hand react faster than the body turns.
    const follow = (rate: number) => (snap ? 1 : 1 - Math.exp(-rate * dt));
    for (const key of Object.keys(soft) as (keyof typeof soft)[]) {
      const rate = key === 'headYaw' || key === 'look' ? 9 : key === 'reachOut' ? 7 : 6;
      soft[key] += (want[key] - soft[key]) * follow(rate);
    }
    aimNow.lerp(aim, follow(kind === 'write' ? 22 : 8));

    // Walking: the step cycle advances with the distance covered, so her paws do not slide.
    const moved = snap ? 0 : x - previousX;
    previousX = x;
    if (Math.abs(moved) > 1e-5) direction = Math.sign(moved);
    walked += Math.abs(moved);
    const stride = 0.11;
    gait += (clamp(Math.abs(moved) / Math.max(dt, 1e-3) / 0.3) - gait) * follow(10);
    const phase = walked / (2 * stride);
    const foot = (offset: number) => {
      const u = (((phase + offset) % 1) + 1) % 1;
      const swing = u < 0.5 ? 0 : (u - 0.5) * 2;
      const forward = (swing ? -0.5 + ease(swing) : 0.5 - u * 2) * stride * gait * direction;
      return {
        x: forward * Math.cos(soft.yaw), z: forward * Math.sin(soft.yaw),
        y: 0.032 * Math.sin(Math.PI * swing) * gait, p: 0.35 * Math.sin(Math.PI * swing) * gait,
      };
    };
    const left = foot(0), right = foot(0.5);
    const breath = Math.sin(1.62 * t);
    const swingArm = Math.sin(phase * Math.PI * 2) * gait;
    const pose: Pose = {
      ...standing,
      yaw: soft.yaw,
      hipY: standing.hipY + 0.0025 * (breath - 1) - 0.007 * gait * Math.abs(Math.cos(phase * Math.PI * 2)) - 0.035 * soft.dip,
      hipRoll: 0.035 * swingArm,
      chestPitch: 0.14 * soft.dip - 0.04 * soft.toes + 0.05 * gait,
      chestRoll: -0.025 * swingArm,
      lx: left.x, lz: left.z, ly: left.y, lp: left.p + 0.75 * soft.toes,
      rx: right.x, rz: right.z, ry: right.y, rp: right.p + 0.75 * soft.toes,
      lao: 0.55 + 0.1 * soft.brow, lau: -0.72 + 0.3 * soft.brow, laf: 0.24 + 0.35 * swingArm + 0.3 * soft.brow,
      rao: 0.6 + 0.3 * soft.reachOut, rau: -0.72 + soft.reachOut * clamp((aimNow.y - 0.34) * 3, 0.2, 1.3), raf: 0.24 - 0.3 * swingArm * (1 - soft.reachOut),
      headYaw: soft.headYaw, headPitch: soft.headPitch, look: soft.look,
      headRoll: 0.07 * soft.brow * Math.sin(1.3 * t),
      brow: soft.brow, smile: soft.smile,
      tail: clamp(-direction * gait * 0.25, -0.3, 0.3),
    };
    rig.apply(pose, { ear: 0.03 * Math.sin(2 * t) + 0.05 * swingArm, tailLag: -direction * gait * 0.18, tailLift: 0.08 * gait, time: t });
    // The walk and the turn are moved by hand: her home spot plus the distance from it.
    fox.position.x += x;
    fox.updateMatrixWorld(true);

    // The right arm reaches from its relaxed pose to the marker or pointer target.
    const pointing = kind === 'point' || kind === 'rest';
    hand.getWorldPosition(from);
    shoulder.getWorldPosition(base);
    goal.set(aimNow.x + centreX + x, aimNow.y, aimNow.z);
    along.copy(goal).sub(base);
    const distance = along.length();
    along.normalize();
    const holding = pointing ? arm.length * 0.82 : clamp(distance - 0.085, 0.07, arm.length);
    goal.copy(base).addScaledVector(along, holding);
    const weight = ease(clamp(soft.reachOut));
    arm.solve(from.lerp(goal, weight), elbowOut);
    hand.getWorldPosition(from);
    goal.set(aimNow.x + centreX + x, aimNow.y, aimNow.z);
    along.copy(goal).sub(from);
    const length = pointing ? Math.min(0.27, along.length()) : clamp(along.length(), 0.06, 0.11);
    along.normalize();
    const tool = pointing ? stick : marker;
    stick.visible = tip.visible = pointing && weight > 0.5;
    marker.visible = !pointing && weight > 0.5;
    tool.scale.y = length;
    tool.position.copy(from).addScaledVector(along, length / 2);
    tool.quaternion.setFromUnitVectors(up, along);
    tip.position.copy(from).addScaledVector(along, length);
    ink.color.set(inks[line % 3]);

    const blink = Math.exp(-((((t % 4.1) - 3.9) / 0.067) ** 2));
    for (const mesh of meshes) {
      const keys = mesh.morphTargetDictionary, values = mesh.morphTargetInfluences;
      if (!keys || !values) continue;
      values[keys.Blink_Both] = blink;
      values[keys.Smile] = pose.smile * 0.84;
      values[keys.BrowRaise] = pose.brow * 0.52;
    }
    snap = false;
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
