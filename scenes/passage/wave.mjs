import { MathUtils, Matrix4, Quaternion, Vector3 } from 'three';

// The suit panels have one rigid joint each. Fit them around the joint's
// longitudinal Y axis in bind space, keeping the original skin and atlas.
function fit(panel, x, y, z) {
  const { skinIndex } = panel.geometry.attributes;
  const joint = panel.skeleton.boneInverses[skinIndex.getX(0)];
  const transform = new Matrix4().multiplyMatrices(joint, panel.bindMatrix);
  const scale = new Matrix4().makeScale(x, y, z);
  panel.geometry.applyMatrix4(transform.clone().invert().multiply(scale).multiply(transform));
  panel.geometry.computeBoundingSphere();
}

export function flightWave(flight) {
  const find = (name) => flight.getObjectByName(name);
  for (const part of ['Chest', 'ChestPlate']) fit(find('Suit_' + part), 0.66, 0.9, 1);
  const arms = ['Left', 'Right'].map((side, index) => {
    const joint = (name) => find('mixamorig' + side + name);
    const panel = (name) => find('Suit_' + name + '_' + side[0]);
    fit(panel('UpperArm'), 0.52, 1.35, 0.68);
    fit(panel('Forearm'), 0.78, 1.35, 0.85);
    fit(panel('Glove'), 0.88, 2.65, 0.78);
    fit(panel('Thigh'), 0.73, 1, 0.85);
    return { arm: joint('Arm'), elbow: joint('ForeArm'), hand: joint('Hand'), sign: index ? -1 : 1 };
  });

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
  const up = new Vector3(0, 1, 0);
  const direction = new Vector3();
  const parentRotation = new Quaternion();
  const basis = new Quaternion();
  const point = new Vector3();

  function pose(bone, x, y, z) {
    bone.parent.getWorldQuaternion(parentRotation).invert();
    direction.set(x, y, z).normalize().applyQuaternion(basis);
    bone.quaternion.setFromUnitVectors(up, direction).premultiply(parentRotation);
    bone.updateWorldMatrix(false, false);
  }

  return (time) => {
    const t = time % 8;
    const lift = MathUtils.smoothstep(t, 2.45, 3.4) * (1 - MathUtils.smoothstep(t, 5.5, 6.4));
    const sway = lift * Math.sin((t - 3.4) * Math.PI * 2);
    flight.getWorldQuaternion(basis);
    for (const { arm, elbow, hand, sign } of arms) {
      // Sweep sideways below the collar before raising the wrists.
      point.set(-0.21, 0.64, -0.1 + sign * 0.115);
      arm.position.copy(arm.parent.worldToLocal(flight.localToWorld(point)));
      elbow.position.set(0, 0.158, 0);
      hand.position.set(0, 0.132, 0);
      pose(arm, -0.15 - lift * 0.53, -0.85 + lift * 0.64, sign * (0.44 + lift * 0.56));
      pose(elbow, -0.92 + lift * 0.09, -0.1 + lift * 0.9, sign * (0.2 + lift * 0.64 + sway * 0.2));
      pose(hand, -0.9 + lift * 0.38 + sway * 0.22, 0.1 + lift * 0.89, sign * (0.2 + sway * 0.52));
    }
    const weights = tail.morphTargetInfluences;
    const mood = tail.morphTargetDictionary;
    const joy = (weights[mood.Smile] + weights[mood.Happy]) / 2;
    const flash = (0.5 + 0.5 * Math.cos(4 * Math.PI * t)) ** 3;
    brightness.value = 0.88 + joy * 0.55 + flash * (0.6 + lift * 3.5);
  };
}
