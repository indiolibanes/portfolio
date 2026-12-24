// The first eleven seconds are the observing routine of #401. After it she takes a note,
// follows a shooting star and stretches before going back to the eyepiece.
export const cycleSeconds = 24;
export const wishStart = 15.4,
  wishEnd = 19.2;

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
  const blink = 0.9 * Math.max(...[3, 9.75, 15.2, 23.3].map((at) => pulse(phase, at, 0.006)));
  const write = gesture(phase, 11, 11.9, 14.4, 15.3);
  const wish = gesture(phase, wishStart, 16.2, 18.4, wishEnd);
  // The head tracks the star across the sky, from behind her towards the Moon.
  const follow = smootherstep((phase - 16) / 2.4);
  const stretch = gesture(phase, 19.5, 20.7, 21.9, 23.1);

  return {
    joints: {
      Head: [
        0.014 * Math.sin(seconds * 1.7) + 0.012 * focus + lookHead[0] * look +
          0.68 * write + (-0.34 + 0.12 * follow) * wish - 0.2 * stretch,
        0.006 * Math.cos(seconds * 1.5) + lookHead[1] * look - 0.34 * write + (-0.55 + 0.45 * follow) * wish,
      ],
      Neck: [0.008 * breath + lookNeck[0] * look + 0.14 * write - 0.1 * wish, lookNeck[1] * look - 0.12 * wish],
      LeftArm: [pointArm[0] * point + 0.015 * breath, pointArm[1] * point, pointArm[2] * point],
      LeftForeArm: [pointForearm * point],
      EarR01: [0.034 * Math.sin(seconds * 2) + 0.15 * pulse(phase, 1.6, 0.014) + 0.1 * look + 0.22 * wish - 0.3 * stretch],
      EarL01: [0.042 * Math.sin(seconds * 1.8 + 0.4) + 0.1 * look + 0.22 * wish - 0.3 * stretch],
      Tail01: [
        0.035 * Math.sin(seconds * 1.1) - 0.16 * stretch,
        0.07 * Math.sin(seconds * 0.9) + 0.22 * wish * Math.sin(seconds * 7),
      ],
      Tail02: [0.05 * Math.sin(seconds * 1.1 - 0.6), 0.05 * Math.sin(seconds * 0.9 - 0.5)],
      Tail03: [0.07 * Math.sin(seconds * 1.1 - 1.2), 0.06 * Math.sin(seconds * 0.9 - 1)],
    },
    // Weights for the arm targets and props the scene adds on top of the joint offsets.
    acting: { write, wish, stretch },
    morphs: {
      Blink_L: Math.max(blink, 0.95 * stretch),
      Blink_R: Math.max(blink, 0.95 * stretch),
      Eyes_Happy: Math.max(0.75 * point, 0.8 * wish),
      Smile_Soft: Math.max(0.85 * point, 0.9 * wish, 0.5 * stretch),
      Brow_Curious: Math.max(0.6 * look * (1 - point), 0.7 * wish, 0.4 * write),
    },
  };
}
