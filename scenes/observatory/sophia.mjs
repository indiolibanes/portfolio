import { Euler, Quaternion, Vector3 } from 'three';
import { reach } from '../reach.mjs';
import { parseStudioModel } from '../studio-model.mjs';
import { sampleRoutine } from './routine.mjs';

export async function loadSophia(packed) {
  const { scene } = await parseStudioModel(packed);
  scene.updateMatrixWorld(true);

  const bone = (name) => scene.getObjectByName('mixamorig' + name);
  function poseJoint(name, pitch, yaw = 0, roll = 0) {
    const joint = bone(name);
    const rest = joint.quaternion.clone();
    const parentWorld = joint.parent.getWorldQuaternion(new Quaternion());
    const inverse = parentWorld.clone().invert();
    const euler = new Euler();
    const delta = new Quaternion();
    // Apply offsets relative to the captured parent orientation, without accumulating rotations.
    const apply = (x = 0, y = 0, z = 0) => {
      euler.set(pitch + x, yaw + y, roll + z, 'ZXY');
      delta.setFromEuler(euler);
      joint.quaternion.copy(inverse).multiply(delta).multiply(parentWorld).multiply(rest);
    };
    apply();
    return apply;
  }

  for (const side of ['Left', 'Right']) {
    poseJoint(side + 'UpLeg', -1.29, 0, side === 'Right' ? -0.08 : 0.08);
    poseJoint(side + 'Leg', 1.48);
    poseJoint(side + 'Foot', 0.08);
  }

  // Keep the order of the poses. A later joint can inherit a posed parent.
  const head = poseJoint('Head', -0.47);
  poseJoint('RightArm', -1.76, -0.24, 0.93);
  const leftArm = poseJoint('LeftArm', -0.41, 0, -0.67);
  poseJoint('RightForeArm', -1.09, 0.18);
  const leftForearm = poseJoint('LeftForeArm', -0.43);
  const tail1 = poseJoint('Tail01', -0.43, 0.24);
  const tail3 = poseJoint('Tail03', 0);
  const neck = poseJoint('Neck', 0);
  const rightEar = poseJoint('EarR01', 0);
  const leftEar = poseJoint('EarL01', 0);
  const tail2 = poseJoint('Tail02', 0);
  const joints = {
    Head: head,
    Neck: neck,
    LeftArm: leftArm,
    LeftForeArm: leftForearm,
    EarR01: rightEar,
    EarL01: leftEar,
    Tail01: tail1,
    Tail02: tail2,
    Tail03: tail3,
  };

  // The right arm is posed once; IK moves it only while she stretches, so put it back every frame.
  function poseJointRest(chain) {
    const rest = chain.map((joint) => joint.quaternion.clone());
    return () => chain.forEach((joint, i) => joint.quaternion.copy(rest[i]));
  }

  let expressionMesh;
  scene.traverse((node) => {
    if (node.isSkinnedMesh) {
      node.frustumCulled = false;
      expressionMesh = node;
    }
  });

  // Hand targets for the later part of the routine, over the pose the offsets leave.
  const arms = {
    Left: ['Arm', 'ForeArm', 'Hand'].map((part) => bone('Left' + part)),
    Right: ['Arm', 'ForeArm', 'Hand'].map((part) => bone('Right' + part)),
  };
  const restoreRight = poseJointRest(arms.Right);
  function towards(side, weight, target, pole) {
    if (weight <= 0) return;
    const chain = arms[side];
    const held = chain[2].getWorldPosition(new Vector3());
    reach(chain, held.lerp(target, weight), pole);
  }

  function pose(seconds) {
    const frame = sampleRoutine(seconds);
    restoreRight();
    for (const [name, offsets] of Object.entries(frame.joints)) joints[name](...offsets);
    const { write, wish, stretch } = frame.acting;
    if (write || wish || stretch) scene.updateMatrixWorld(true);
    // Scribbling: short strokes that creep along the line.
    const stroke = seconds % 1.3;
    // She writes with the near paw, so the viewer can follow the strokes.
    towards('Right', write, new Vector3(-0.185 + 0.004 * Math.cos(23 * seconds), 0.445 + 0.006 * Math.sin(17 * seconds), 0.255 + 0.04 * stroke), new Vector3(-1, -0.4, -0.3));
    towards('Left', wish, new Vector3(0.05, 0.6, 0.27), new Vector3(0.6, -1, -0.2));
    towards('Left', stretch, new Vector3(0.04, 0.62, 0.32), new Vector3(1, -0.7, 0.1));
    towards('Right', stretch, new Vector3(-0.25, 0.63, -0.03), new Vector3(-1, -0.7, 0.1));
    for (const [name, weight] of Object.entries(frame.morphs)) {
      const index = expressionMesh.morphTargetDictionary[name];
      if (index !== undefined) expressionMesh.morphTargetInfluences[index] = weight;
    }
  }

  return { scene, bone, pose, acting: (seconds) => sampleRoutine(seconds).acting };
}
