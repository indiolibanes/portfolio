// Poses Sophia from plain numbers. Legs and arms are solved towards targets (two-bone IK), so the
// choreography is written as "where the foot or hand goes" and never as joint angles.
import { Matrix4, Quaternion, Vector3, type Object3D } from 'three';
import type { Pose } from './studio-choreography.ts';

const X = new Vector3(1, 0, 0),
  Y = new Vector3(0, 1, 0),
  Z = new Vector3(0, 0, 1);
// The vertical the whole body turns about.
export const axisCentre = new Vector3(-0.175, 0, 0.14);
// Sole under the ankle and ball of the paw ahead of it, in metres. Heel raises pivot on this point.
const soleDrop = 0.09,
  ball = 0.1;
/** Ankle offset that keeps the front of the paw on the floor while the heel is raised. */
export function onBall(pitch: number) {
  const p = Math.max(0, pitch);
  return {
    dy: ball * Math.sin(p) - soleDrop * (1 - Math.cos(p)),
    dz: ball * (1 - Math.cos(p)) + soleDrop * Math.sin(p),
  };
}

function basis(direction: Vector3, pole: Vector3, out: Quaternion) {
  const x = direction.clone().normalize();
  const y = pole.clone().addScaledVector(x, -pole.dot(x));
  if (y.lengthSq() < 1e-8) y.copy(Math.abs(x.z) < 0.9 ? Z : Y).addScaledVector(x, -(Math.abs(x.z) < 0.9 ? x.z : x.y));
  y.normalize();
  return out.setFromRotationMatrix(new Matrix4().makeBasis(x, y, x.clone().cross(y)));
}

export function createRig(fox: Object3D) {
  const origin = fox.position.clone(),
    originTurn = fox.quaternion.clone();
  fox.updateMatrixWorld(true);
  const joint = (name: string) => {
    const found = fox.getObjectByName(name);
    if (!found) throw Error('Missing Sophia joint ' + name);
    return found;
  };
  const restLocal: [Object3D, Quaternion, Vector3][] = [];
  fox.traverse((node) => {
    if (node !== fox) restLocal.push([node, node.quaternion.clone(), node.position.clone()]);
  });
  const worldPosition = (node: Object3D) => node.getWorldPosition(new Vector3());
  const worldTurn = (node: Object3D) => node.getWorldQuaternion(new Quaternion());
  const parentTurn = new Quaternion();
  function setWorld(node: Object3D, q: Quaternion) {
    node.parent!.getWorldQuaternion(parentTurn);
    node.quaternion.copy(parentTurn.invert()).multiply(q);
  }
  // Rotate a joint about the rig's own axes, on top of whatever it inherited.
  function turn(node: Object3D, pitch: number, yaw: number, roll: number) {
    if (!pitch && !yaw && !roll) return;
    const delta = new Quaternion()
      .setFromAxisAngle(Y, yaw)
      .multiply(new Quaternion().setFromAxisAngle(X, pitch))
      .multiply(new Quaternion().setFromAxisAngle(Z, roll));
    setWorld(node, delta.multiply(worldTurn(node)));
  }

  function chain(names: string[], restPole?: Vector3) {
    const joints = names.map(joint);
    const points = joints.map(worldPosition);
    const upper = points[1].clone().sub(points[0]),
      lower = points[2].clone().sub(points[1]);
    const pole =
      restPole ?? points[1].clone().sub(points[0].clone().add(points[2]).multiplyScalar(0.5)).normalize();
    const restUpper = basis(upper, pole, new Quaternion()).invert(),
      restLower = basis(lower, pole, new Quaternion()).invert();
    const rest = joints.map(worldTurn);
    const a = upper.length(),
      b = lower.length();
    const q = new Quaternion();
    return {
      joints,
      points,
      length: a + b,
      rest,
      /** Reach for `target` (world), bending towards `bend`. */
      solve(target: Vector3, bend: Vector3) {
        const start = worldPosition(joints[0]);
        const line = target.clone().sub(start);
        const length = Math.min(Math.max(line.length(), Math.abs(a - b) + 0.02), (a + b) * 0.9995);
        line.normalize();
        const along = (a * a - b * b + length * length) / (2 * length);
        const side = bend.clone().addScaledVector(line, -bend.dot(line)).normalize();
        const middle = line.clone().multiplyScalar(along).addScaledVector(side, Math.sqrt(Math.max(0, a * a - along * along)));
        const end = line.clone().multiplyScalar(length);
        setWorld(joints[0], basis(middle, bend, q).multiply(restUpper).multiply(rest[0]));
        setWorld(joints[1], basis(end.sub(middle), bend, q).multiply(restLower).multiply(rest[1]));
      },
    };
  }

  const hips = joint('mixamorigHips');
  const spine = ['mixamorigSpine', 'mixamorigSpine1', 'mixamorigSpine2'].map(joint);
  const chest = spine[2],
    chestRest = worldTurn(chest).invert();
  const neck = joint('mixamorigNeck'),
    head = joint('mixamorigHead');
  const sides = ['Left', 'Right'] as const;
  const legs = sides.map((side) => ({
    ...chain(['UpLeg', 'Leg', 'Foot'].map((n) => 'mixamorig' + side + n), Z),
    toe: joint('mixamorig' + side + 'ToeBase'),
    toeRest: worldTurn(joint('mixamorig' + side + 'ToeBase')),
  }));
  const arms = sides.map((side) => ({
    ...chain(['Arm', 'ForeArm', 'Hand'].map((n) => 'mixamorig' + side + n)),
    shoulder: joint('mixamorig' + side + 'Shoulder'),
    fingers: ['Index', 'Middle', 'Ring', 'Pinky'].flatMap((f) =>
      [1, 2].map((i) => joint('mixamorig' + side + 'Hand' + f + i)),
    ),
  }));
  const ears = ['L', 'R'].map((s) => joint('POC_EarBase_' + s));
  const eyes = ['L', 'R'].map((s) => joint('POC_Eye_' + s));
  // A glance slides each iris along its eyeball. Turning the bone would sink one side of it into the eye.
  const glances = eyes.map((eye, i) => {
    const at = worldPosition(eye);
    const moved = eye.parent!.worldToLocal(at.clone().add(new Vector3(0.0045, 0, 0.0045 * (i ? 0.62 : -0.76))));
    return moved.sub(eye.parent!.worldToLocal(at));
  });
  const tail = Array.from({ length: 6 }, (_, i) => joint('POC_Tail_0' + (i + 1)));
  const hipsRest = worldPosition(hips);

  function reset() {
    fox.position.copy(origin);
    fox.quaternion.copy(originTurn);
    for (const [node, q, p] of restLocal) {
      node.quaternion.copy(q);
      node.position.copy(p);
    }
    fox.updateMatrixWorld(true);
  }

  function apply(pose: Pose, extra: { ear: number; tailLag: number; tailLift: number; time: number }) {
    reset();
    const feet = [
      { x: pose.lx, y: pose.ly, z: pose.lz, pitch: pose.lp, yaw: pose.lyaw, knee: pose.lk },
      { x: pose.rx, y: pose.ry, z: pose.rz, pitch: pose.rp, yaw: pose.ryaw, knee: pose.rk },
    ];
    // A foot near the floor is planted: its heel pivots on the ball of the paw.
    const planted = feet.map((f) => 1 - Math.min(1, Math.max(0, f.y / 0.03)));
    const targets = feet.map((f, i) => {
      const lift = onBall(f.pitch);
      const ankle = legs[i].points[2];
      return new Vector3(
        ankle.x + f.x + Math.sin(f.yaw) * lift.dz * planted[i],
        ankle.y + f.y + lift.dy * planted[i],
        ankle.z + f.z + Math.cos(f.yaw) * lift.dz * planted[i],
      );
    });
    // The pelvis rises with a raised heel and is never held higher than the planted legs can reach.
    const weight = planted[0] + planted[1];
    const rise = weight ? (planted[0] * onBall(pose.lp).dy + planted[1] * onBall(pose.rp).dy) / weight : 0;
    const pelvis = new Vector3(hipsRest.x + pose.hipX, hipsRest.y + rise + pose.hipY, hipsRest.z + pose.hipZ);
    const hipTurn = new Quaternion()
      .setFromAxisAngle(Y, pose.hipYaw)
      .multiply(new Quaternion().setFromAxisAngle(X, pose.hipPitch))
      .multiply(new Quaternion().setFromAxisAngle(Z, pose.hipRoll));
    legs.forEach((leg, i) => {
      if (!planted[i]) return;
      const socket = leg.points[0].clone().sub(hipsRest).applyQuaternion(hipTurn).add(pelvis);
      const dx = targets[i].x - socket.x,
        dz = targets[i].z - socket.z;
      const top = targets[i].y + Math.sqrt(Math.max(0, (leg.length * 0.998) ** 2 - dx * dx - dz * dz));
      if (socket.y > top) pelvis.y -= (socket.y - top) * planted[i];
    });
    hips.position.copy(hips.parent!.worldToLocal(pelvis.clone()));
    turn(hips, pose.hipPitch, pose.hipYaw, pose.hipRoll);
    spine.forEach((bone) => turn(bone, pose.chestPitch / 3, pose.chestYaw / 3, pose.chestRoll / 3));

    legs.forEach((leg, i) => {
      const foot = feet[i];
      // Knees open sideways with turnout.
      const bend = new Vector3(Math.sin(foot.yaw + (i ? -1 : 1) * foot.knee), 0, Math.cos(foot.yaw + (i ? -1 : 1) * foot.knee));
      leg.solve(targets[i], bend);
      const yaw = new Quaternion().setFromAxisAngle(Y, foot.yaw);
      setWorld(leg.joints[2], yaw.clone().multiply(new Quaternion().setFromAxisAngle(X, foot.pitch)).multiply(leg.rest[2]));
      // Toes stay flat on the floor under a raised heel, and follow the foot in the air.
      const flat = planted[i] * Math.min(1, Math.max(0, foot.pitch / 0.3));
      const pointed = worldTurn(leg.toe);
      setWorld(leg.toe, pointed.slerp(yaw.multiply(leg.toeRest), flat));
    });

    const frame = worldTurn(chest).multiply(chestRest);
    arms.forEach((arm, i) => {
      const side = i ? -1 : 1;
      const hand = i ? [pose.rao, pose.rau, pose.raf] : [pose.lao, pose.lau, pose.laf];
      // Shrug towards a raised hand so the sleeve does not fold at the collar.
      turn(arm.shoulder, 0, 0, side * 0.35 * Math.max(0, hand[1]));
      const shoulder = worldPosition(arm.joints[0]);
      const target = new Vector3(side * hand[0], hand[1], hand[2]).multiplyScalar(arm.length).applyQuaternion(frame).add(shoulder);
      // Elbows point out and down; a raised arm keeps them under the hand.
      const elbow = i ? pose.re : pose.le;
      const bend = new Vector3(side * (0.55 + 0.3 * elbow), -0.55 + 0.35 * elbow, -0.65).applyQuaternion(frame);
      arm.solve(target, bend);
      const wrist = i ? pose.rw : pose.lw;
      if (wrist) turn(arm.joints[2], 0, 0, side * wrist);
      for (const finger of arm.fingers) turn(finger, 0, 0, -side * 0.22);
    });

    turn(neck, pose.headPitch * 0.4, pose.headYaw * 0.4, pose.headRoll * 0.4);
    turn(head, pose.headPitch * 0.6, pose.headYaw * 0.6, pose.headRoll * 0.6);
    eyes.forEach((eye, i) => eye.position.addScaledVector(glances[i], pose.look));
    ears.forEach((ear, i) => turn(ear, extra.ear * 0.4, 0, (i ? -1 : 1) * extra.ear * (i ? 0.8 : 1)));
    tail.forEach((bone, i) => {
      const t = i / 5;
      const wave = Math.sin(extra.time * 1.7 - i * 0.55) * (0.025 + 0.012 * i);
      turn(
        bone,
        0,
        (pose.tail * (0.6 - t * 0.3) + extra.tailLag * (0.25 + t)) / 3,
        (pose.tailUp + extra.tailLift * t) / 4 + wave,
      );
    });

    // Root motion last: turn about the body's own centre, then travel.
    if (pose.yaw) {
      const spin = new Quaternion().setFromAxisAngle(Y, pose.yaw);
      const offset = origin.clone().sub(axisCentre).applyQuaternion(spin).add(axisCentre);
      fox.position.copy(offset);
      fox.quaternion.copy(spin).multiply(originTurn);
    }
    fox.position.x += pose.x;
    fox.position.y += pose.y;
    fox.position.z += pose.z;
    fox.updateMatrixWorld(true);
  }

  return { apply, reset, hips, chest, head, legs, arms };
}
