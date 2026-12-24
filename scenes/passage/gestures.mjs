import { MathUtils, Quaternion, Vector3 } from 'three';

// What she does with her arms on the way past Saturn. The baked flight keeps the body, tail and face;
// this layers gestures over it, solving each arm towards a point in the ship's own frame.
export const gestureSeconds = 16;

// Hand targets are relative to the shoulder, in arm lengths: [forwards, up, outwards].
// The helmet is wide, so every gesture passes below or in front of the dome, never through it.
const hello = [0.12, -0.02, 0.97];
const reach = [0.55, -0.6, 0.2];
const trail = [-0.86, -0.42, 0.18];
const yonder = [-0.54, -0.15, 0.65];

// Each entry: start, end, then what the gesture asks for.
const script = [
  // The right arm is the near one from this angle, so it does the waving.
  { from: 1.2, to: 5.2, right: hello, wave: 1, yaw: 0.3, twist: 0.3 },
  // Superhero: one paw forward, the other trailing.
  { from: 5.9, to: 8.9, left: reach, right: trail, lean: 0.2, yaw: -0.1, elbow: [0.6, -1, 0.2] },
  { from: 9.5, to: 12.3, left: [-0.32, -0.3, 0.65], right: [-0.3, -0.04, 0.94], lean: -0.1, flutter: 1, yaw: 0.28, twist: 0.24 },
  { from: 12.9, to: 15.5, left: yonder, yaw: -0.1, chin: -0.2 },
];
const ease = (v) => MathUtils.smootherstep(v, 0, 1);
const fade = 0.7;

export function gestureAt(seconds) {
  const t = ((seconds % gestureSeconds) + gestureSeconds) % gestureSeconds;
  const state = { left: null, right: null, elbow: null, leftWeight: 0, rightWeight: 0, wave: 0, flutter: 0, twist: 0, lean: 0, yaw: 0, chin: 0 };
  for (const move of script) {
    const weight = ease((t - move.from) / fade) * ease((move.to - t) / fade);
    if (weight <= 0) continue;
    for (const side of ['left', 'right'])
      if (move[side]) [state[side], state[side + 'Weight']] = [move[side], weight];
    state.elbow = move.elbow ?? state.elbow;
    for (const key of ['wave', 'flutter', 'twist', 'lean', 'yaw', 'chin']) state[key] += (move[key] ?? 0) * weight;
  }
  return state;
}

export function flightGestures(flight) {
  const bone = (name) => {
    const found = flight.getObjectByName('mixamorig' + name);
    if (!found) throw Error('Missing flight joint ' + name);
    return found;
  };
  const arms = ['Left', 'Right'].map((side) => ({
    side: side.toLowerCase(),
    out: side === 'Left' ? 1 : -1,
    joints: ['Arm', 'ForeArm', 'Hand'].map((part) => bone(side + part)),
  }));
  const spine = bone('Spine2'),
    neck = bone('Neck'),
    head = bone('Head');
  // The mixer only rewrites a joint when its value changes, so keep the baked pose to start from.
  const touched = [spine, neck, head, ...arms.flatMap((arm) => arm.joints)];
  const baked = touched.map((node) => node.quaternion.clone());
  const parent = new Quaternion(),
    ship = new Quaternion(),
    turn = new Quaternion();
  const x = new Vector3(1, 0, 0),
    y = new Vector3(0, 1, 0),
    z = new Vector3(0, 0, 1);

  function rotate(node, delta) {
    node.parent.getWorldQuaternion(parent);
    const world = node.getWorldQuaternion(new Quaternion()).premultiply(delta);
    node.quaternion.copy(parent.invert()).multiply(world);
    node.updateMatrixWorld(true);
  }
  // Positive angles follow the ship's own axes, whichever way the scene has turned it.
  const about = (axis, angle) => turn.setFromAxisAngle(axis.clone().applyQuaternion(ship), angle).clone();
  const aim = (node, from, to) => rotate(node, new Quaternion().setFromUnitVectors(from.normalize(), to.normalize()));

  function solve([upper, lower, hand], target, pole) {
    const a = upper.getWorldPosition(new Vector3()),
      b = lower.getWorldPosition(new Vector3()),
      c = hand.getWorldPosition(new Vector3());
    const first = b.distanceTo(a),
      second = c.distanceTo(b);
    const line = target.clone().sub(a);
    const length = MathUtils.clamp(line.length(), Math.abs(first - second) + 0.01, (first + second) * 0.999);
    line.normalize();
    const along = (first * first - second * second + length * length) / (2 * length);
    const side = pole.clone().addScaledVector(line, -pole.dot(line)).normalize();
    const elbow = a.clone().addScaledVector(line, along).addScaledVector(side, Math.sqrt(Math.max(0, first * first - along * along)));
    aim(upper, b.sub(a), elbow.clone().sub(a));
    lower.getWorldPosition(b);
    hand.getWorldPosition(c);
    aim(lower, c.sub(b), a.clone().addScaledVector(line, length).sub(b));
  }

  return {
    restore() {
      touched.forEach((node, i) => node.quaternion.copy(baked[i]));
    },
    apply(time) {
      touched.forEach((node, i) => baked[i].copy(node.quaternion));
      const state = gestureAt(time);
      flight.updateMatrixWorld(true);
      flight.getWorldQuaternion(ship);
      // She faces -X: leaning forward turns about +Z, and a positive yaw looks towards the viewer.
      if (state.lean) rotate(spine, about(z, state.lean));
      // Opening the shoulders to the viewer spreads both arms across the picture.
      if (state.twist) rotate(spine, about(y, state.twist));
      for (const [node, share] of [[neck, 0.4], [head, 0.6]]) {
        if (state.yaw) rotate(node, about(y, state.yaw * share));
        if (state.chin) rotate(node, about(z, state.chin * share));
      }
      for (const arm of arms) {
        const weight = state[arm.side + 'Weight'];
        if (weight <= 0) continue;
        const [upper, lower, hand] = arm.joints;
        const shoulder = upper.getWorldPosition(new Vector3());
        const held = hand.getWorldPosition(new Vector3());
        const length =
          shoulder.distanceTo(lower.getWorldPosition(new Vector3())) + lower.getWorldPosition(new Vector3()).distanceTo(held);
        const [forward, up, out] = state[arm.side];
        const flutter = state.flutter * 0.07 * Math.sin(13 * time + (arm.out > 0 ? 0 : 1.9));
        const wave = arm.side === 'right' ? state.wave * Math.sin(8.4 * time) : 0;
        const target = new Vector3(-(forward + 0.1 * wave), up + flutter + 0.3 * wave, arm.out * (out - 0.06 * Math.abs(wave)))
          .multiplyScalar(length)
          .applyQuaternion(turn.setFromAxisAngle(y, state.twist))
          .applyQuaternion(ship)
          .add(shoulder);
        // The left shoulder sits closer to the visor, so that elbow bends down and out.
        const [px, py, pz] = (arm.out > 0 && state.elbow) || [0.25, -1, 0.35 * arm.out];
        const pole = new Vector3(px, py, pz).applyQuaternion(ship);
        solve(arm.joints, held.lerp(target, weight), pole);
        if (wave) rotate(hand, about(x, 0.55 * Math.sin(8.4 * time + 0.9) * weight));
      }
    },
  };
}
