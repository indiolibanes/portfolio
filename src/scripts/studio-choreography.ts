// Sophia's three numbers, as plain data. No Three.js here, so the dancing can be tested without a renderer.
//
// A pose is a flat list of numbers. Feet are offsets (metres) from where they stand at rest; hands are
// positions relative to their shoulder in arm lengths, as [outwards, up, forwards].
import { glideFrame, glideStride, glideBeats, glideTurning, ease } from './studio-glide.ts';

export interface Pose {
  x: number; y: number; z: number; yaw: number;
  hipX: number; hipY: number; hipZ: number; hipPitch: number; hipYaw: number; hipRoll: number;
  chestPitch: number; chestYaw: number; chestRoll: number;
  headPitch: number; headYaw: number; headRoll: number; look: number;
  lx: number; ly: number; lz: number; lp: number; lyaw: number; lk: number;
  rx: number; ry: number; rz: number; rp: number; ryaw: number; rk: number;
  lao: number; lau: number; laf: number; lw: number; le: number;
  rao: number; rau: number; raf: number; rw: number; re: number;
  tail: number; tailUp: number;
  smile: number; blink: number; brow: number;
}
export type Act = 'ballet' | 'jazz' | 'moonwalk';

export const standing: Pose = {
  x: 0, y: 0, z: 0, yaw: 0,
  hipX: 0, hipY: -0.003, hipZ: 0, hipPitch: 0, hipYaw: 0, hipRoll: 0,
  chestPitch: 0, chestYaw: 0, chestRoll: 0,
  headPitch: 0, headYaw: 0, headRoll: 0, look: 0,
  lx: 0, ly: 0, lz: 0, lp: 0, lyaw: 0.12, lk: 0,
  rx: 0, ry: 0, rz: 0, rp: 0, ryaw: -0.12, rk: 0,
  lao: 0.6, lau: -0.72, laf: 0.24, lw: 0, le: 0,
  rao: 0.6, rau: -0.72, raf: 0.24, rw: 0, re: 0,
  tail: 0, tailUp: 0,
  smile: 0.35, blink: 0, brow: 0,
};

type Key = [number, Partial<Pose>];
const channels = Object.keys(standing) as (keyof Pose)[];

// Monotone cubic interpolation: motion flows through keys, and a value held between two keys stays
// exactly still, so planted feet never creep.
function track(keys: Key[], length: number) {
  const frames: [number, Pose][] = [[0, standing]];
  let previous = standing;
  for (const [t, change] of keys) {
    previous = { ...previous, ...change };
    if (t === 0) frames[0] = [0, previous];
    else frames.push([t, previous]);
  }
  frames.push([length, standing]);
  const slopes = frames.map(([t, pose], i) => {
    const slope = {} as Record<keyof Pose, number>;
    for (const c of channels) {
      if (i === 0 || i === frames.length - 1) {
        slope[c] = 0;
        continue;
      }
      const [t0, a] = frames[i - 1],
        [t1, b] = frames[i + 1];
      const before = (pose[c] - a[c]) / (t - t0),
        after = (b[c] - pose[c]) / (t1 - t);
      slope[c] = before * after <= 0 ? 0 : (2 * before * after) / (before + after);
    }
    return slope;
  });
  return (time: number): Pose => {
    const t = Math.max(0, Math.min(length, time));
    let i = 0;
    while (i < frames.length - 2 && frames[i + 1][0] <= t) i++;
    const [t0, a] = frames[i],
      [t1, b] = frames[i + 1];
    const h = t1 - t0,
      s = (t - t0) / h,
      s2 = s * s,
      s3 = s2 * s;
    const out = {} as Pose;
    for (const c of channels) {
      out[c] =
        (2 * s3 - 3 * s2 + 1) * a[c] + (s3 - 2 * s2 + s) * h * slopes[i][c] +
        (-2 * s3 + 3 * s2) * b[c] + (s3 - s2) * h * slopes[i + 1][c];
    }
    return out;
  };
}

// Both arms in one ballet position.
const arms = (l: [number, number, number], r = l, le = 0, re = le): Partial<Pose> => ({
  lao: l[0], lau: l[1], laf: l[2], rao: r[0], rau: r[1], raf: r[2], le, re,
});
const brasBas: [number, number, number] = [0.36, -0.64, 0.68];
const first: [number, number, number] = [0.02, -0.34, 0.84];
const second: [number, number, number] = [0.93, -0.1, 0.26];
// Her head is large: the high position frames it instead of closing above it.
const high: [number, number, number] = [0.9, 0.55, 0.2];
// First position: heels together, feet turned out.
const turnout: Partial<Pose> = { lx: -0.028, rx: 0.028, lyaw: 0.62, ryaw: -0.62 };
const flat: Partial<Pose> = { lx: -0.028, rx: 0.028, ly: 0, ry: 0, lz: 0, rz: 0, lp: 0, rp: 0, lyaw: 0.62, ryaw: -0.62, lk: 0, rk: 0, hipX: 0, hipY: -0.003 };

const spinStart = 6.5,
  spinEnd = 8.5,
  turns = 2;
const jumps = [11.35, 11.9, 12.45],
  airtime = 0.34;

const balletKeys = track(
  [
    [0.45, { ...turnout, ...arms(brasBas, brasBas, 0.3) }],
    [0.75, { ...arms(brasBas, brasBas, 0.3), headRoll: 0.06 }],
    // Port de bras: first, then open to second.
    [1.2, { ...arms(first), headRoll: 0.16, headPitch: 0.1, smile: 0.5 }],
    [2.0, { ...arms(second), headRoll: -0.08, headPitch: -0.05 }],
    // Demi-plié, then relevé with the arms framing her face.
    [2.55, { ...flat, hipY: -0.045, ...arms(first), headRoll: 0 }],
    [3.3, { ...flat, lp: 0.95, rp: 0.95, lx: -0.04, rx: 0.04, ...arms(high), headPitch: -0.12, smile: 0.7 }],
    [3.75, { ...flat, lp: 0.95, rp: 0.95, lx: -0.04, rx: 0.04, ...arms(high) }],
    // Tendu à la seconde, right then left.
    [4.15, { ...flat, ...arms(second), headPitch: 0 }],
    [4.55, { ...flat, rx: -0.085, rz: 0.04, rp: 0.42, hipX: 0.024, headYaw: -0.35, headRoll: -0.14, look: -1, hipRoll: -0.04 }],
    [4.95, { ...flat, headYaw: 0, look: 0, headRoll: 0, hipRoll: 0 }],
    [5.35, { ...flat, lx: 0.085, lz: 0.04, lp: 0.42, hipX: -0.024, headYaw: 0.35, headRoll: 0.14, look: 1, hipRoll: 0.04 }],
    [5.75, { ...flat, headYaw: 0, look: 0, headRoll: 0, hipRoll: 0 }],
    // Preparation: a foot behind, one arm forward.
    [6.2, { ...flat, rz: -0.05, hipY: -0.05, ...arms(first, second), brow: 0.25 }],
    // Pirouette: retiré on a high relevé.
    [spinStart + 0.15, { lx: -0.075, lp: 1.0, lyaw: 0.2, rx: 0.1, ry: 0.1, rz: 0.055, rp: 1.15, ryaw: -0.9, rk: 0.35, hipX: -0.012, hipY: 0.004, ...arms(first, first, 0.35), smile: 0.6 }],
    [spinEnd - 0.25, { lx: -0.075, lp: 1.0, rx: 0.1, ry: 0.1, rz: 0.055, rp: 1.15, ryaw: -0.9, rk: 0.35, ...arms(first, first, 0.35) }],
    [spinEnd + 0.1, { ...flat, rz: -0.055, hipY: -0.04, ...arms(second), brow: 0, smile: 0.85 }],
    // Arabesque in three-quarter profile.
    [9.3, { ...flat, yaw: -1.05, lx: -0.04, rx: 0.02, hipY: -0.025 }],
    [9.95, {
      yaw: -1.05, rx: 0.075, rp: 0.9, ryaw: -0.15, lx: -0.04, ly: 0.135, lz: -0.14, lp: 1.2, lyaw: 0.25, hipY: 0.004,
      hipPitch: 0.3, chestPitch: -0.08, ...arms([0.25, 0.25, 0.95], [0.9, 0.05, -0.35]), headPitch: -0.3, headYaw: 0.45, tail: 0.5, tailUp: 0.25, smile: 0.7,
    }],
    [10.55, {
      yaw: -1.05, rx: 0.075, rp: 0.9, lx: -0.04, ly: 0.145, lz: -0.14, lp: 1.2, hipPitch: 0.33, ...arms([0.25, 0.32, 0.93], [0.9, 0.12, -0.4]), headPitch: -0.34,
    }],
    // Back to the front for three small sautés.
    [11.1, { ...flat, yaw: 0, hipPitch: 0, chestPitch: 0, hipY: -0.045, headPitch: 0, headYaw: 0, tail: 0, tailUp: 0, ...arms(brasBas, brasBas, 0.3) }],
    [11.6, { ...arms(first), lx: -0.05, rx: 0.05 }],
    [12.15, { ...arms(second), lx: -0.02, rx: 0.02 }],
    [12.7, { ...arms(high), lx: -0.05, rx: 0.05 }],
    // Révérence.
    [13.05, { ...flat, hipY: -0.02, ...arms(second) }],
    [13.7, {
      ...flat, rx: 0.075, rz: -0.085, rp: 0.8, ryaw: -0.3, hipY: -0.058, chestPitch: 0.2, headPitch: 0.34, headRoll: 0.18,
      ...arms([0.85, -0.45, 0.3]), lw: 0.35, rw: 0.35, smile: 1, blink: 0.75, tailUp: 0.15,
    }],
    [14.4, {
      ...flat, rx: 0.075, rz: -0.085, rp: 0.8, ryaw: -0.3, hipY: -0.062, chestPitch: 0.22, headPitch: 0.36,
      ...arms([0.88, -0.48, 0.3]), blink: 0.75,
    }],
  ],
  15.2,
);

function ballet(t: number): Pose {
  const pose = balletKeys(t);
  if (t > spinStart && t < spinEnd) {
    const u = (t - spinStart) / (spinEnd - spinStart);
    const angle = ease(u) * turns * 2 * Math.PI;
    pose.yaw += angle;
    // Spotting: the head stays to the front as long as it can, then whips round.
    const facing = Math.atan2(Math.sin(angle), Math.cos(angle));
    const hold = 1 - ease((Math.abs(facing) - 0.85) / 1.4);
    pose.headYaw -= facing * hold;
  }
  for (const start of jumps) {
    const u = (t - start) / airtime;
    if (u <= 0 || u >= 1) continue;
    const air = 4 * u * (1 - u);
    pose.y += 0.085 * air;
    const point = Math.min(1, air * 1.6);
    pose.lp += (1.0 - pose.lp) * point;
    pose.rp += (1.0 - pose.rp) * point;
    pose.ly += 0.031 * point;
    pose.ry += 0.031 * point;
    pose.hipY += (0 - pose.hipY) * point;
  }
  return pose;
}

// Charleston: kick forward, step through, kick back, with the knees swivelling on every beat.
const beat = 0.44,
  kicksFrom = 1.2,
  kicks = 12;
const jazzKeys = track(
  [
    [0, {}],
    [0.45, { ...arms([0.75, -0.2, 0.55], [0.75, -0.2, 0.55]), hipY: -0.02, headRoll: 0.12, smile: 0.7 }],
    [1.2, { ...arms([0.75, -0.35, 0.55]), hipY: -0.02, headRoll: 0 }],
    [kicksFrom + kicks * beat, { ...arms([0.75, -0.35, 0.55]), hipY: -0.02 }],
    // Knees together, hands crossing over them.
    [7.0, { lx: -0.03, rx: 0.03, lyaw: -0.3, ryaw: 0.3, hipY: -0.055, chestPitch: 0.25, headPitch: -0.2, ...arms([-0.12, -0.72, 0.66]), brow: 0.5 }],
    [7.45, { lx: 0.02, rx: -0.02, lyaw: 0.6, ryaw: -0.6, ...arms([0.55, -0.62, 0.55]) }],
    [7.9, { lx: -0.03, rx: 0.03, lyaw: -0.3, ryaw: 0.3, ...arms([-0.12, -0.72, 0.66]) }],
    // Final pose: hip out, one hand to the sky, a wink.
    [8.55, {
      lx: 0.035, rx: -0.02, lyaw: 0.4, ryaw: -0.2, lp: 0.7, hipX: -0.028, hipY: -0.028, hipRoll: 0.09, chestPitch: -0.05, chestRoll: -0.08, headRoll: 0.2, headPitch: -0.05,
      ...arms([0.3, -0.5, 0.45], [0.88, 0.62, 0.25], 0.5, 0), rw: 0.4, smile: 1, blink: 0.6, brow: 0, tailUp: 0.2,
    }],
    [9.7, {
      lx: 0.035, rx: -0.02, lp: 0.7, hipX: -0.028, hipY: -0.028, hipRoll: 0.09,
      ...arms([0.3, -0.5, 0.45], [0.86, 0.66, 0.25], 0.5, 0), smile: 1,
    }],
  ],
  10.4,
);

function jazz(t: number): Pose {
  const pose = jazzKeys(t);
  // Shimmy during the opening.
  const shimmy = ease((t - 0.35) / 0.3) * ease((1.25 - t) / 0.3);
  pose.chestYaw += 0.2 * shimmy * Math.sin(2 * Math.PI * 5.5 * t);
  const n = (t - kicksFrom) / beat;
  if (n <= 0 || n >= kicks) return pose;
  const fade = ease(n / 0.8) * ease((kicks - n) / 0.8);
  const step = Math.floor(n) % 4,
    f = n - Math.floor(n);
  const kick = Math.sin(Math.PI * f) ** 2 * fade;
  // Beats: right forward, right home, left back, left home. The second half of the dance mirrors it.
  const mirrored = Math.floor(n / 4) % 2 === 1;
  const front = step === 0 ? kick : step === 1 ? kick * 0.35 : 0,
    back = step === 2 ? kick : step === 3 ? kick * 0.35 : 0;
  const frontFoot = mirrored ? 'l' : 'r',
    backFoot = mirrored ? 'r' : 'l';
  pose[`${frontFoot}y`] += 0.075 * front;
  pose[`${frontFoot}z`] += 0.085 * front;
  pose[`${frontFoot}p`] += 0.55 * front;
  pose[`${backFoot}y`] += 0.085 * back;
  pose[`${backFoot}z`] -= 0.075 * back;
  pose[`${backFoot}p`] += 0.9 * back;
  const bounce = Math.cos(2 * Math.PI * n);
  pose.hipY -= 0.014 * (0.5 + 0.5 * bounce) * fade;
  const swivel = 0.34 * Math.cos(2 * Math.PI * n) * fade;
  pose.lyaw += swivel;
  pose.ryaw -= swivel;
  // Arms swing together against the kicking leg.
  const swing = Math.cos((Math.PI * (n - 0.5)) / 4) * fade;
  pose.laf += 0.5 * swing;
  pose.raf -= 0.5 * swing;
  pose.lau += 0.3 * swing;
  pose.rau -= 0.3 * swing;
  pose.chestYaw += 0.14 * swing;
  pose.headYaw -= 0.1 * swing;
  pose.headRoll += 0.07 * Math.sin(Math.PI * n) * fade;
  pose.hipRoll += 0.04 * Math.sin(Math.PI * n) * fade;
  return pose;
}

// Moonwalk: tip the hat, glide, spin, stand on the toes, point.
export const glideFrom = 1.7,
  glideLength = 6.2;
const hat: [number, number, number] = [0.5, 0.62, 0.62];
const low: [number, number, number] = [0.45, -0.8, 0.12];
const moonKeys = track(
  [
    [0.25, { lx: -0.02, rx: 0.02, ...arms(low) }],
    [0.55, { lp: 0.9, lk: -0.35, hipX: -0.016, hipRoll: -0.05, ...arms(low, hat, 0, 0.6), headPitch: 0.3, headRoll: -0.06, smile: 0.2, blink: 0.45 }],
    [1.3, { lp: 0.9, lk: -0.35, hipX: -0.016, ...arms(low, hat, 0, 0.6), headPitch: 0.32, blink: 0.45 }],
    [glideFrom, { lp: 0, lk: 0, lx: 0, rx: 0, hipX: 0, hipRoll: 0, ...arms(low), headPitch: 0.05, blink: 0 }],
    [glideFrom + glideLength, { ...arms(low), headPitch: 0.05 }],
    // Coat spin.
    [8.25, { lx: -0.03, rx: 0.03, ...arms([0.2, -0.45, 0.6]), hipY: -0.025, headPitch: 0.1 }],
    [9.25, { lx: -0.03, rx: 0.03, ...arms([0.85, -0.3, 0.2]), hipY: -0.01 }],
    // Toe stand, hand on the brim.
    [9.65, { lx: -0.015, rx: 0.015, lp: 1.3, rp: 1.3, lk: -0.2, rk: -0.2, hipY: -0.03, ...arms([0.8, -0.35, 0.3], hat, 0, 0.6), headPitch: 0.34, blink: 0.45 }],
    [10.7, { lx: -0.015, rx: 0.015, lp: 1.3, rp: 1.3, hipY: -0.032, ...arms([0.85, -0.3, 0.3], hat, 0, 0.6), headPitch: 0.34, blink: 0.45 }],
    // The point.
    [11.2, {
      lx: 0.03, rx: -0.035, lp: 0, rp: 0, lk: 0, rk: 0, lyaw: 0.45, ryaw: -0.5, hipX: 0.02, hipY: -0.03, hipRoll: -0.08, chestRoll: 0.07, chestYaw: -0.18,
      ...arms([0.55, -0.82, 0.1], [0.78, 0.66, 0.5]), headPitch: -0.12, headYaw: -0.3, headRoll: -0.1, blink: 0, smile: 0.9, brow: 0.45,
    }],
    [12.3, {
      lx: 0.03, rx: -0.035, lyaw: 0.45, ryaw: -0.5, hipX: 0.02, hipY: -0.03, hipRoll: -0.08,
      ...arms([0.55, -0.82, 0.1], [0.74, 0.7, 0.5]), headPitch: -0.12, headYaw: -0.3, smile: 0.9,
    }],
  ],
  13,
);

function moonwalk(t: number): Pose {
  const pose = moonKeys(t);
  const bar = (t - glideFrom) / glideLength;
  if (bar > 0 && bar < 1) {
    // The timing lives in studio-glide.ts: steady body speed, planted supporting toe, smooth sliding sole.
    const frame = glideFrame(bar);
    const [left, right] = frame.feet;
    // The rig raises each ankle over the ball of the paw, so only the slide and the heel angle go in.
    pose.lz += left.slide;
    pose.rz += right.slide;
    pose.lp += left.heel;
    pose.rp += right.heel;
    pose.hipY -= frame.sink;
    pose.yaw += frame.direction * 1.31 * frame.turn;
    // The glide runs towards the tail. Start most of a travel to the other side so the tail stays in frame.
    const edge = glideTurning / 2;
    const centring = 0.65 * glideStride * glideBeats;
    pose.x += frame.travel - centring * ease(bar / edge) * ease((1 - bar) / edge);
    pose.laf += 0.5 * frame.arms;
    pose.raf -= 0.5 * frame.arms;
    pose.lau += 0.12 * Math.abs(frame.arms);
    pose.rau += 0.12 * Math.abs(frame.arms);
    pose.chestPitch += 0.1 * frame.turn;
    pose.headYaw -= frame.direction * 0.62 * frame.turn;
    pose.headPitch += 0.08 * Math.sin(frame.count * 2 * Math.PI) * frame.turn;
  }
  if (t > 8.25 && t < 9.25) pose.yaw += ease((t - 8.25) / 1) * 2 * Math.PI;
  return pose;
}

export const acts: { name: Act; length: number; pose: (t: number) => Pose }[] = [
  { name: 'ballet', length: 15.2, pose: ballet },
  { name: 'jazz', length: 10.4, pose: jazz },
  { name: 'moonwalk', length: 13, pose: moonwalk },
];

// The curtain closes after each act, holds while the costume changes, and opens on the next.
export const curtain = { close: 0.55, closed: 0.28, open: 0.65 };

export function showAt(time: number) {
  const gap = curtain.close + curtain.closed + curtain.open;
  const total = acts.reduce((sum, act) => sum + act.length + gap, 0);
  let t = Math.max(0, time) % total;
  let index = 0;
  while (t >= acts[index].length + gap) t -= acts[index++].length + gap;
  const rest = t - acts[index].length;
  const smooth = (v: number) => {
    const p = Math.max(0, Math.min(v, 1));
    return p * p * (3 - 2 * p);
  };
  const closure = smooth(rest / curtain.close) - smooth((rest - curtain.close - curtain.closed) / curtain.open);
  // Swap the costume while both panels are shut.
  const swapped = rest >= curtain.close + curtain.closed / 2;
  const next = swapped ? (index + 1) % acts.length : index;
  return { act: acts[next], index: next, time: swapped ? 0 : Math.min(t, acts[index].length), closure };
}
