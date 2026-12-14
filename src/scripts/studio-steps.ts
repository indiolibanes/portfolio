import { Quaternion, Vector3, type Object3D } from 'three';
import { ease, glideFrame, glideStride, glideBeats, glideTurning } from './studio-glide.ts';

// What the upper body needs from the legs: a beat-locked arm swing (-1..1) and the body's turn about the vertical.
export interface StepState {
  arms: number;
  turn: number;
}
const still: StepState = { arms: 0, turn: 0 };

// Two-link solve in world space. Each step has one stationary supporting foot.
export function jazzSteps(fox: Object3D) {
  const origin = fox.position.clone();
  const legs = ['Left', 'Right'].map((side) => {
    const joints = ['UpLeg', 'Leg', 'Foot'].map((name) => fox.getObjectByName('mixamorig' + side + name)!);
    const rest = joints.map((j) => j.quaternion.clone());
    const [hip, knee, foot] = joints.map((j) => j.getWorldPosition(new Vector3()));
    const thigh = hip.distanceTo(knee),
      shin = knee.distanceTo(foot);
    const axes = [knee.clone().sub(hip).normalize(), foot.clone().sub(knee).normalize()];
    const initial = joints.map((j) => j.getWorldQuaternion(new Quaternion()));
    const parent = new Quaternion(),
      q = new Quaternion();
    const line = new Vector3(),
      bend = new Vector3(),
      target = new Vector3(),
      joint = new Vector3(),
      start = new Vector3();
    function apply(index: number) {
      const bone = joints[index];
      bone.parent!.getWorldQuaternion(parent);
      bone.quaternion.copy(parent.invert()).multiply(q).multiply(initial[index]);
    }
    return (dx: number, lift: number, kick: number, reset: boolean, pitch = -kick * 3) => {
      if (reset) {
        joints.forEach((j, i) => j.quaternion.copy(rest[i]));
        return;
      }
      joints[0].getWorldPosition(start);
      target.set(dx, lift, kick).add(foot);
      line.subVectors(target, start);
      const length = Math.min(line.length(), thigh + shin);
      line.normalize();
      const along = (thigh * thigh - shin * shin + length * length) / (2 * length);
      bend.set(0, 0, 1).addScaledVector(line, -line.z).normalize();
      joint
        .copy(line)
        .multiplyScalar(along)
        .addScaledVector(bend, Math.sqrt(Math.max(0, thigh * thigh - along * along)));
      q.setFromUnitVectors(axes[0], joint.normalize());
      apply(0);
      joint.multiplyScalar(thigh);
      q.setFromUnitVectors(axes[1], line.multiplyScalar(length).sub(joint).normalize());
      apply(1);
      q.setFromAxisAngle(line.set(1, 0, 0), pitch);
      apply(2);
    };
  });
  let active = false;
  // Turn around the body centre only after solving both legs in bind space.
  const pivot = new Vector3(-0.175, 0, 0.14),
    offset = new Vector3();
  const restTurn = fox.quaternion.clone();
  return (bar: number, glide = false): StepState => {
    if (active) fox.quaternion.copy(restTurn);
    if (bar >= 1 || bar <= 0) {
      if (active) {
        fox.position.copy(origin);
        legs.forEach((pose) => pose(0, 0, 0, true));
        active = false;
      }
      return still;
    }
    active = true;
    if (glide) {
      // The timing lives in studio-glide.ts: steady body speed, planted supporting toe, smooth sliding sole.
      const frame = glideFrame(bar);
      fox.position.copy(origin);
      fox.position.y -= frame.sink;
      legs.forEach((pose, i) => {
        const foot = frame.feet[i];
        pose(0, foot.lift, foot.roll + foot.slide, false, foot.heel);
      });
      fox.rotation.y = frame.direction * 1.31 * frame.turn;
      offset.copy(pivot).applyQuaternion(fox.quaternion);
      fox.position.add(pivot).sub(offset);
      // The glide runs towards the tail. Start it most of a travel to the other side so the tail stays in frame;
      // the shift eases in and out while she turns, when no sole is planted.
      const edge = glideTurning / 2;
      const centring = 0.65 * glideStride * glideBeats;
      fox.position.x += frame.travel - centring * ease(bar / edge) * ease((1 - bar) / edge);
      return { arms: frame.arms, turn: fox.rotation.y };
    }
    // Step together, return, then mirror the phrase. Ease in and out of each landing.
    const beat = bar * 8,
      i = Math.floor(beat),
      phase = beat - i;
    const sign = i < 4 ? 1 : -1;
    const step = i % 4;
    const mix = phase * phase * (3 - 2 * phase);
    const lift = Math.sin(Math.PI * phase) ** 2;
    const travel = sign * 0.108;
    const leading = [mix, 1, 1, 1 - mix][step],
      trailing = [0, mix, 1 - mix, 0][step];
    const weight = Math.sin(Math.PI * bar * 2);
    fox.position.copy(origin);
    fox.position.x += (travel * (leading + trailing)) / 2;
    fox.position.y -= 0.017 * weight * weight + 0.014 * lift;
    fox.position.z += 0.022 * weight;
    legs.forEach((pose, index) => {
      const lead = index === (sign > 0 ? 0 : 1);
      const up = lead === (step === 0 || step === 3) ? lift : 0;
      pose(travel * (lead ? leading : trailing), 0.048 * up, (step % 2 ? 0.09 : 0.046) * up, false);
    });
    return still;
  };
}
