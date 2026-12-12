import {
  BufferGeometry,
  Vector3,
  SkinnedMesh,
  Float32BufferAttribute,
  Mesh,
  MeshStandardMaterial,
  DoubleSide,
  Group,
  type Object3D,
} from 'three';

type Point = [number, number, number];
const tau = 2 * Math.PI;
// Batch all panels of a fabric into one draw call, including independent strands.
function fabric(parent: Group, color: number, metalness: number, roughness: number) {
  const points: number[] = [],
    faces: number[] = [];
  function grid(cols: number, rows: number, point: (u: number, v: number) => Point) {
    const stride = cols + 1;
    for (let row = 0; row <= rows; row++) {
      for (let col = 0; col <= cols; col++) {
        const i = points.length / 3;
        points.push(...point(col / cols, row / rows));
        if (row && col) faces.push(i - stride - 1, i - stride, i - 1, i - 1, i - stride, i);
      }
    }
  }
  function finish(flare = false) {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
    geometry.setIndex(faces);
    geometry.computeVertexNormals();
    if (flare) {
      // Give the knee room on kicks without widening the resting silhouette.
      const hem = geometry.attributes.position.clone();
      for (let i = 0; i < hem.count; i++) {
        const amount = Math.min(1, Math.max(0, (0.335 - hem.getY(i)) / 0.12));
        hem.setX(i, hem.getX(i) + (hem.getX(i) + 0.175) * 0.14 * amount);
        hem.setZ(i, hem.getZ(i) + Math.max(0, hem.getZ(i) - 0.135) * 0.67 * amount);
      }
      geometry.morphAttributes.position = [hem];
    }
    const material = new MeshStandardMaterial({ color, side: DoubleSide, metalness, roughness });
    parent.add(new Mesh(geometry, material));
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }
  return { grid, finish };
}

// Cross sections in v1.4 bind space, from hem to shoulders.
// Height, half width, depth, forward offset.
const profile = [
  [0.224, 0.193, 0.155, 0.135],
  [0.26, 0.186, 0.15, 0.135],
  [0.325, 0.164, 0.132, 0.136],
  [0.37, 0.135, 0.116, 0.143],
  [0.401, 0.114, 0.11, 0.153],
  [0.422, 0.108, 0.111, 0.166],
  [0.49, 0.116, 0.119, 0.168],
  [0.54, 0.106, 0.111, 0.158],
  [0.565, 0.087, 0.084, 0.15],
];
function dress(a: number, y: number, extra = 0): Point {
  let i = 1;
  while (i < profile.length - 1 && profile[i][0] < y) i++;
  const p = profile[i - 1],
    q = profile[i];
  const t = (y - p[0]) / (q[0] - p[0]);
  const mix = (n: number) => p[n] + t * (q[n] - p[n]);
  const fold = extra + 0.007 * Math.cos(20 * a) * Math.max(0, (0.37 - y) / 0.16);
  return [-0.175 + (mix(1) + fold) * Math.sin(a), y, mix(3) + (mix(2) + fold) * Math.cos(a)];
}
// Keep all finger weights and morphs. Dye the fitted glove and its two cuff
// stripes in bind space so they follow even the smallest finger joints.
function gloves(mesh: SkinnedMesh) {
  const { position, skinIndex, skinWeight } = mesh.geometry.attributes;
  const arm = mesh.skeleton.bones.map((bone) => /ForeArm|Hand/.test(bone.name));
  const cuff = new Float32Array(position.count);
  const p = new Vector3();
  for (let i = 0; i < position.count; i++) {
    let weight = 0;
    for (let j = 0; j < 4; j++)
      if (arm[skinIndex.getComponent(i, j)]) weight += skinWeight.getComponent(i, j);
    mesh.getVertexPosition(i, p).applyMatrix4(mesh.matrixWorld);
    cuff[i] = weight > 0.35 ? Math.abs(p.x + 0.175) - p.y + 0.252 : -0.1;
  }
  mesh.geometry.setAttribute('cuff', new Float32BufferAttribute(cuff, 1));
  const material = mesh.material as MeshStandardMaterial;
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute float cuff; varying float vCuff;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCuff=cuff;');
    shader.fragmentShader =
      'varying float vCuff;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
 if(vCuff>0.0){
   bool trim=vCuff<0.008 || (vCuff>0.016 && vCuff<0.020);
   diffuseColor.rgb=trim ? vec3(.96,.56,.16) : vec3(.009,.075,.086);
 }`,
      );
  };
}

function shoe(fox: Object3D, left: boolean) {
  const group = new Group();
  const leather = fabric(group, 0x101c32, 0.21, 0.27);
  const trim = fabric(group, 0xf3bd69, 0.34, 0.32);
  const x = left ? -0.064 : -0.278,
    dir = left ? 1 : -1;
  // A flat sole, rounded toe box, instep and ankle opening.
  const rings = [
    [-0.005, 0.001, 0.001, 0.186, 0],
    [-0.005, 0.071, 0.098, 0.186, 0],
    [0.006, 0.072, 0.099, 0.186, 0],
    [0.028, 0.072, 0.099, 0.186, 0],
    [0.047, 0.069, 0.096, 0.185, 0.002],
    [0.06, 0.061, 0.091, 0.177, 0.006],
    [0.077, 0.053, 0.077, 0.155, 0.011],
    [0.099, 0.048, 0.068, 0.137, 0.015],
    [0.104, 0.048, 0.068, 0.137, 0.015],
    [0.098, 0.04, 0.051, 0.137, 0.015],
  ];
  function surface(mat: typeof trim, start: number, end: number) {
    mat.grid(48, end - start, (u, v) => {
      const [y, w, d, z, offset] = rings[Math.round(start + (end - start) * v)];
      return [x - dir * offset + w * Math.sin(tau * u), y, z + d * Math.cos(tau * u)];
    });
  }
  surface(leather, 0, 1);
  surface(trim, 1, 2);
  surface(leather, 2, 7);
  surface(trim, 7, 9);
  // Crossed straps over the vamp.
  for (const direction of [-1, 1])
    trim.grid(3, 20, (u, v) => {
      const a = (v - 0.5) * 1.9;
      const t = 0.5 + direction * a * 0.36 + (u - 0.5) * 0.14;
      return [
        x - dir * (0.006 + 0.005 * t) + (0.063 - 0.008 * t) * Math.sin(a),
        0.06 + 0.017 * t,
        0.177 - 0.022 * t + (0.093 - 0.014 * t) * Math.cos(a),
      ];
    });
  const release = [leather.finish(), trim.finish()];
  fox.getObjectByName(left ? 'mixamorigLeftFoot' : 'mixamorigRightFoot')!.attach(group);
  return () => {
    group.removeFromParent();
    release.forEach((fn) => fn());
  };
}

export function dressSophia(fox: Object3D) {
  const gown = new Group(),
    jewel = new Group();
  const velvet = fabric(gown, 0x09263c, 0.14, 0.64);
  const satin = fabric(gown, 0x09606a, 0.32, 0.36);
  const thread = fabric(gown, 0xf5bd69, 0.42, 0.34);
  const fringe = new Group();
  gown.add(fringe);
  const silk = fabric(fringe, 0x118182, 0.34, 0.35);
  const bronze = fabric(fringe, 0xd99a50, 0.44, 0.38);
  const neck = (a: number) => 0.538 + 0.02 * Math.abs(Math.sin(a));
  const waist = (a: number) => 0.35 + 0.039 * Math.abs(Math.sin(a));
  velvet.grid(160, 36, (u, v) => dress(tau * u, 0.182 + (neck(tau * u) - 0.182) * v));
  velvet.grid(80, 2, (u, v) => {
    const [x, , z] = dress(tau * u, 0.182);
    return [-0.175 + (x + 0.175) * v, 0.203 - 0.021 * v, 0.135 + (z - 0.135) * v];
  });
  function band(mat: typeof satin, line: (a: number) => number, width: number, offset: number) {
    mat.grid(160, 4, (u, v) => dress(tau * u, line(tau * u) + width * v, offset));
  }
  band(satin, (a) => neck(a) - 0.024, 0.024, 0.002);
  band(thread, (a) => neck(a) - 0.005, 0.005, 0.004);
  band(thread, (a) => neck(a) - 0.025, 0.003, 0.004);
  band(satin, waist, 0.023, 0.004);
  band(thread, waist, 0.004, 0.006);
  band(thread, (a) => waist(a) + 0.021, 0.004, 0.006);
  // Faceted sunburst pin at the collar.
  thread.grid(16, 3, (u, v) => {
    const r = ((u * 16) % 2 ? 0.013 : 0.022) * v;
    const y = 0.511 + r * Math.sin(tau * u);
    return [-0.175 + r * Math.cos(tau * u), y, 0.301 - 0.014 * v - 0.38 * (y - 0.511)];
  });
  // Radiating gold embroidery follows the curved bodice on both sides.
  for (const side of [0, Math.PI]) {
    for (let n = -4; n <= 4; n++) {
      const angle = n * 0.235;
      thread.grid(2, 22, (u, v) =>
        dress(side + angle * (0.23 + 0.77 * v) + 0.028 * (u - 0.5), 0.378 + (neck(angle) - 0.408) * v, 0.003),
      );
    }
  }
  // Staggered bias-cut fringe. The top edges overlap the backing throughout the swing.
  for (let tier = 0; tier < 2; tier++) {
    for (let i = 0; i < 100; i++) {
      const mat = i % 5 === 0 ? bronze : silk;
      mat.grid(3, 9, (u, v) => {
        const drop = 1 - v;
        const a = (tau * (i + 0.5 * tier + 0.83 * u)) / 100 + 0.038 * drop;
        const y = waist(a) - 0.083 * tier - drop * (0.101 + 0.009 * Math.cos(a * 10));
        return dress(
          a,
          y,
          0.009 + 0.013 * (1 - tier) + 0.009 * drop + 0.002 * Math.sin(Math.PI * (u * 2 + drop)),
        );
      });
    }
  }
  // A four-point cabochon follows the curvature of the forehead.
  // Hide only the old inset so its corners cannot protrude on head turns.
  fox.traverse((node) => {
    if (node instanceof SkinnedMesh && (node.material as MeshStandardMaterial).name.startsWith('tripo_mat'))
      gloves(node);
    if (node instanceof Mesh && node.material.name === 'Sophia_ForeheadStar_Glow') node.visible = false;
  });
  const gem = fabric(jewel, 0xffad25, 0.19, 0.32);
  gem.grid(8, 3, (u, t) => {
    const v = Math.min(1, 1.5 * t);
    const a = tau * u,
      r = ((u * 8) % 2 ? 0.35 : 1) * v;
    const x = 0.031 * Math.cos(a) * r,
      y = 0.039 * Math.sin(a) * r;
    return [-0.175 + x, 0.742 + y, 0.32 - 0.4 * y - 0.011 * v - 3 * y * y - (t === 1 ? 0.019 : 0)];
  });
  const dispose = [velvet, satin, thread, silk, bronze, gem].map((f) =>
    f.finish(f === velvet || f === silk || f === bronze),
  );
  const skirts: Mesh[] = [];
  gown.traverse((node) => {
    if (node instanceof Mesh && node.morphTargetInfluences?.length) skirts.push(node);
  });
  dispose.push(shoe(fox, true), shoe(fox, false));
  fox.getObjectByName('mixamorigHead')!.attach(jewel);
  fox.getObjectByName('mixamorigSpine2')!.attach(gown);
  return {
    move(swing: number, bounce: number, bar: number) {
      const flare =
        bar >= 1 ? 0 : 0.6 * Math.sin(8 * Math.PI * bar) ** 2 + 0.4 * Math.sin(4 * Math.PI * bar) ** 2;
      for (const panel of skirts) panel.morphTargetInfluences![0] = flare;
      fringe.rotation.z = 0.023 * swing;
      fringe.position.set(0.008 * swing, 0.004 * swing + 0.002 * bounce, 0);
    },
    dispose() {
      gown.removeFromParent();
      jewel.removeFromParent();
      dispose.forEach((fn) => fn());
    },
  };
}
