import { AnimationMixer, MathUtils, Matrix4, Quaternion, Vector3 } from 'three';

// The left shoulder sits closer to the visor in this rig. Keep the wave
// compact there and let the other forearm carry more of the gesture.
const arms = [
  {
    side: 'Left', down: 0.054, outward: 0.03, roll: -0.15, pitch: -0.21,
    sleeve: 0.77, sleeveOffset: 0.012, motion: [0.06, 0.45, 0.60],
  },
  {
    side: 'Right', down: 0.047, outward: -0.031, roll: 0.24, pitch: 0,
    sleeve: 0.83, sleeveOffset: 0, motion: [0.12, 0.56, 0.72],
  },
];

export function fitFlightWave(flight, clip) {
  const source = new AnimationMixer(flight);
  source.clipAction(clip).play();
  source.update(0);
  flight.updateMatrixWorld(true);

  const tracks = new Map(clip.tracks.map((track) => [track.name, track.values]));
  const flightRotation = flight.getWorldQuaternion(new Quaternion());
  const rotation = new Quaternion();
  for (const { side, down, outward, roll, pitch, sleeve, sleeveOffset, motion } of arms) {
    const arm = flight.getObjectByName('mixamorig' + side + 'Arm');
    const toJoint = arm.parent.getWorldQuaternion(new Quaternion()).invert().multiply(flightRotation);
    const offset = new Vector3(0, -down, outward).applyQuaternion(toJoint);
    const tilt = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1).applyQuaternion(toJoint), pitch)
      .multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0).applyQuaternion(toJoint), roll));
    const positions = tracks.get(arm.name + '.position');
    for (let i = 0; i < positions.length; i += 3) {
      positions[i] += offset.x;
      positions[i + 1] += offset.y;
      positions[i + 2] += offset.z;
    }
    // Shorten the authored arc while retaining its timing and wrist motion.
    for (const [joint, name] of ['Arm', 'ForeArm', 'Hand'].entries()) {
      const keys = tracks.get('mixamorig' + side + name + '.quaternion');
      const rest = new Quaternion().fromArray(keys);
      for (let i = 0; i < keys.length; i += 4) {
        rotation.fromArray(keys, i).slerp(rest, 1 - motion[joint]);
        if (joint === 0) rotation.premultiply(tilt);
        rotation.toArray(keys, i);
      }
    }

    // Take in the upper sleeve at the shoulder while retaining its length.
    const panel = flight.getObjectByName('Suit_UpperArm_' + side[0]);
    const index = panel.geometry.attributes.skinIndex.getX(0);
    const bind = new Matrix4().multiplyMatrices(panel.skeleton.boneInverses[index], panel.bindMatrix);
    const scale = new Matrix4().makeScale(sleeve, 1, sleeve).setPosition(0, sleeveOffset, 0);
    panel.geometry.applyMatrix4(bind.clone().invert().multiply(scale).multiply(bind));
  }
  source.stopAllAction();
}

export function flightStars(flight) {
  let tail, star;
  flight.traverse((object) => {
    if (object.material?.name === 'Sophia_TailConstellations_Glow') tail = object;
    if (object.material?.name === 'Sophia_ForeheadStar_Glow') star = object;
  });
  // Use the atlas as a mask so the two markings share the same warm gold.
  // Leave the blue fur between the tail stars lit by the scene.
  const brightness = { value: 1 };
  star.material.emissiveMap = null;
  for (const { material } of [tail, star]) {
    material.emissiveIntensity = 0;
    material.onBeforeCompile = (shader) => {
      shader.uniforms.starBrightness = brightness;
      shader.fragmentShader =
        'uniform float starBrightness;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `float marking = 1.0;
         #ifdef USE_EMISSIVEMAP
           marking = texture2D(emissiveMap, vEmissiveMapUv).r;
         #endif
         vec3 gold = vec3(1.0, 0.56, 0.105) * starBrightness;
         outgoingLight = mix(outgoingLight, gold, smoothstep(0.02, 0.55, marking));
         outgoingLight += gold * marking * 0.18;
         #include <opaque_fragment>`,
        );
    };
  }
  return (time) => {
    const t = time % 8;
    const lift = MathUtils.smoothstep(t, 2.45, 3.4) * (1 - MathUtils.smoothstep(t, 5.5, 6.4));
    const weights = tail.morphTargetInfluences;
    const mood = tail.morphTargetDictionary;
    const joy = (weights[mood.Smile] + weights[mood.Happy]) / 2;
    const flash = (0.5 + 0.5 * Math.cos(4 * Math.PI * t)) ** 3;
    brightness.value = 0.88 + joy * 0.55 + flash * (0.6 + lift * 3.5);
  };
}
