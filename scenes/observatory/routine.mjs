export const cycleSeconds = 11;

// The #401 pose offsets, in radians. These are applied in the model's bind space.
const lookHead = [-0.3, -0.14];
const lookNeck = [-0.35, -0.06];
const pointArm = [-1.8, 1.1, 0.8];
const pointForearm = 0.5;

function smootherstep(value) {
  const x = Math.max(0, Math.min(1, value));
  return x * x * x * (x * (6 * x - 15) + 10);
}

function gesture(time, start, peak, release, end) {
  return smootherstep((time - start) / (peak - start)) * smootherstep((end - time) / (end - release));
}

function pulse(time, center, variance) {
  return Math.exp(-((time - center) ** 2) / variance);
}

export function sampleRoutine(seconds) {
  const phase = seconds % cycleSeconds;
  const look = gesture(phase, 4.4, 5.3, 8.7, 9.6);
  const point = gesture(phase, 5.1, 6.1, 7.7, 8.7);
  const focus = gesture(phase, 0.4, 1, 3.7, 4.3) * Math.sin(seconds * 2.3);
  const breath = Math.sin(seconds * 1.8);
  const blink = 0.9 * Math.max(pulse(phase, 3, 0.006), pulse(phase, 9.75, 0.006));

  return {
    joints: {
      Head: [
        0.014 * Math.sin(seconds * 1.7) + 0.012 * focus + lookHead[0] * look,
        0.006 * Math.cos(seconds * 1.5) + lookHead[1] * look,
      ],
      Neck: [0.008 * breath + lookNeck[0] * look, lookNeck[1] * look],
      LeftArm: [pointArm[0] * point + 0.015 * breath, pointArm[1] * point, pointArm[2] * point],
      LeftForeArm: [pointForearm * point],
      EarR01: [0.034 * Math.sin(seconds * 2) + 0.15 * pulse(phase, 1.6, 0.014) + 0.1 * look],
      EarL01: [0.042 * Math.sin(seconds * 1.8 + 0.4) + 0.1 * look],
      Tail01: [0.035 * Math.sin(seconds * 1.1), 0.07 * Math.sin(seconds * 0.9)],
      Tail02: [0.05 * Math.sin(seconds * 1.1 - 0.6), 0.05 * Math.sin(seconds * 0.9 - 0.5)],
      Tail03: [0.07 * Math.sin(seconds * 1.1 - 1.2), 0.06 * Math.sin(seconds * 0.9 - 1)],
    },
    morphs: {
      Blink_L: blink,
      Blink_R: blink,
      Eyes_Happy: 0.75 * point,
      Smile_Soft: 0.85 * point,
      Brow_Curious: 0.6 * look * (1 - point),
    },
  };
}
