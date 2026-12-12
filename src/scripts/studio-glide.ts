// Timing of Sophia's moonwalk, as plain numbers. No Three.js here, so the choreography can be tested without a renderer.
//
// Two ideas keep the glide fluid:
//  - the body travels at a steady speed (it only eases in and out at the ends of a phrase), so it never stops between steps;
//  - each foot is placed in the world: the supporting toe stays where it was planted, the sliding sole travels from the
//    last plant to the next one with a smooth start and stop. Both feet therefore hand over at zero speed relative to the floor.
export const glideStride = 0.067;
export const glideBeats = 4;
// Fraction of a phrase spent turning to profile, and back to the front, at either end.
export const glideTurning = 0.14;
// Beats over which the body accelerates and brakes.
const ramp = 0.6;
// Heel: how high it rises (radians), over how many beats it rises and falls, and how early it starts to peel.
export const glideHeel = 0.52;
const peel = 0.45,
  early = 0.18;

const clamp = (n: number, low = 0, high = 1) => Math.max(low, Math.min(high, n));
// Smootherstep: speed and acceleration both start and end at zero, so nothing kinks where a movement begins or ends.
export const ease = (n: number) => {
  const x = clamp(n);
  return x * x * x * (x * (6 * x - 15) + 10);
};
const area = (s: number) => s ** 3 - s ** 4 / 2;

// Distance covered after u beats: constant speed between two smooth ramps, 4 strides in all.
export function glideTravel(u: number) {
  const x = clamp(u, 0, glideBeats),
    whole = glideBeats - ramp;
  const raw =
    x < ramp
      ? ramp * area(x / ramp)
      : x <= glideBeats - ramp
        ? ramp / 2 + (x - ramp)
        : whole - ramp * area((glideBeats - x) / ramp);
  return (glideStride * glideBeats * raw) / whole;
}
// Where the foot planted on beat k stays: the body is over it in the middle of that beat.
const plant = (k: number) => glideTravel(k + 0.5);

// Heel angle of one foot. It peels as the foot arrives, holds while it supports, and lowers as it starts to slide,
// so the two heels cross-fade instead of both dropping to the floor on every beat.
function heel(foot: number, u: number) {
  let angle = 0;
  for (let k = foot; k < glideBeats; k += 2) {
    const from = k === 0 ? 0 : k - early,
      to = k === glideBeats - 1 ? glideBeats : k + 1 + early;
    angle = Math.max(angle, ease((u - from) / peel) * ease((to - u) / peel));
  }
  return glideHeel * angle;
}

export interface GlideFoot {
  // Raise the ankle and push it forward so the toe, not the heel, stays on the floor.
  lift: number;
  roll: number;
  // Forward offset of the foot in the body's frame (metres).
  slide: number;
  heel: number;
}
export interface GlideFrame {
  // +1 / -1 turn direction, and the turn itself as a 0..1 envelope.
  direction: number;
  turn: number;
  // Travel along x, in metres.
  travel: number;
  // How far the body sinks (metres).
  sink: number;
  // Beats elapsed (0..4) and the arm swing they drive (-1..1), already faded in and out with the travel.
  count: number;
  arms: number;
  feet: [GlideFoot, GlideFoot];
}

// bar: 0..1 over the whole dance, two phrases of four slides with a half-turn between them.
export function glideFrame(bar: number): GlideFrame {
  const back = bar >= 0.5,
    phase = (bar % 0.5) * 2,
    direction = back ? 1 : -1;
  const turn = ease(phase / glideTurning) * ease((1 - phase) / glideTurning);
  const u = glideBeats * clamp((phase - glideTurning) / (1 - 2 * glideTurning));
  const beat = Math.min(glideBeats - 1, Math.floor(u)),
    f = u - beat;
  const body = glideTravel(u);
  const total = glideTravel(glideBeats);
  const feet = [0, 1].map((index): GlideFoot => {
    const support = beat % 2 === index;
    // Forward offset from the body: the supporting toe is held still on the floor while the body passes over it.
    const world = support ? plant(beat) : plant(beat - 1) + (plant(beat + 1) - plant(beat - 1)) * ease(f);
    const h = heel(index, u);
    // The toe box sits 12 cm ahead and 9.6 cm below the ankle.
    return {
      lift: 0.12 * Math.sin(h) - 0.096 * (1 - Math.cos(h)),
      roll: 0.096 * Math.sin(h) + 0.12 * (1 - Math.cos(h)),
      slide: (body - world) * turn,
      heel: h,
    };
  }) as [GlideFoot, GlideFoot];
  return {
    direction,
    turn,
    travel: back ? total - body : body,
    sink: 0.012 * turn + 0.008 * Math.sin(Math.PI * f) ** 2 * ease(u / 0.5) * ease((glideBeats - u) / 0.5),
    count: u,
    arms: Math.cos(Math.PI * u) * ease(u / 0.6) * ease((glideBeats - u) / 0.6),
    feet,
  };
}
