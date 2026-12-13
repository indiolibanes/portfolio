import { Euler, Quaternion } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { sampleRoutine } from './routine.mjs';

export async function loadSophia(modelElement) {
  const packed = Uint8Array.from(atob(modelElement.textContent), (character) => character.charCodeAt(0));
  const stream = new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'));
  const glb = await new Response(stream).arrayBuffer();
  const { scene } = await new GLTFLoader().parseAsync(glb, '');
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

  let expressionMesh;
  scene.traverse((node) => {
    if (node.isSkinnedMesh) {
      node.frustumCulled = false;
      expressionMesh = node;
    }
  });

  function pose(seconds) {
    const frame = sampleRoutine(seconds);
    for (const [name, offsets] of Object.entries(frame.joints)) joints[name](...offsets);
    for (const [name, weight] of Object.entries(frame.morphs)) {
      const index = expressionMesh.morphTargetDictionary[name];
      if (index !== undefined) expressionMesh.morphTargetInfluences[index] = weight;
    }
  }

  return { scene, bone, pose };
}
