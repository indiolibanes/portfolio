import { Quaternion, Vector3, type Object3D } from 'three';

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
    return (dx: number, lift: number, kick: number, reset: boolean) => {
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
      q.setFromAxisAngle(line.set(1, 0, 0), -kick * 3);
      apply(2);
    };
  });
  let active = false;
  return (bar: number) => {
    if (bar >= 1 || bar <= 0) {
      if (active) {
        fox.position.copy(origin);
        legs.forEach((pose) => pose(0, 0, 0, true));
        active = false;
      }
      return;
    }
    active = true;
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
  };
}
