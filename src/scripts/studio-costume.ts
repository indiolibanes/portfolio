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
  [0.325, 0.149, 0.132, 0.136],
  [0.37, 0.135, 0.116, 0.143],
  [0.401, 0.114, 0.11, 0.153],
  [0.422, 0.108, 0.111, 0.166],
  [0.49, 0.116, 0.119, 0.168],
  [0.54, 0.106, 0.111, 0.158],
  [0.565, 0.087, 0.084, 0.15],
];
function dress(a: number, y: number, extra = 0, jazz = false): Point {
  let i = 1;
  while (i < profile.length - 1 && profile[i][0] < y) i++;
  const p = profile[i - 1],
    q = profile[i];
  const t = (y - p[0]) / (q[0] - p[0]);
  const measure = (row: number[], index: number) =>
    jazz && index === 1 && row[0] === 0.325 ? 0.164 : row[index];
  const mix = (n: number) => measure(p, n) + t * (measure(q, n) - measure(p, n));
  const fold = extra + (jazz ? 0.007 : 0.001) * Math.cos(20 * a) * Math.max(0, (0.37 - y) / 0.16);
  return [-0.175 + (mix(1) + fold) * Math.sin(a), y, mix(3) + (mix(2) + fold) * Math.cos(a)];
}
// Use the existing skin weights as a pattern so sleeves, trousers and
// the left glove follow the animated joints without a second skeleton.
function tailor(mesh: SkinnedMesh, moonwalk: { value: boolean }) {
  const { position, skinIndex, skinWeight } = mesh.geometry.attributes;
  const regions = mesh.skeleton.bones.map((b) =>
    /Arm|Hand/.test(b.name) ? 1 : /Leg|Hips/.test(b.name) ? 2 : 0,
  );
  const pattern = new Float32Array(position.count * 4),
    point = new Vector3();
  for (let i = 0; i < position.count; i++) {
    mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld);
    const side = point.x + 0.175;
    pattern[4 * i + 2] = Math.abs(side) - point.y + 0.23;
    pattern[4 * i + 3] = side;
    for (let j = 0; j < 4; j++) {
      const region = regions[skinIndex.getComponent(i, j)];
      if (region) pattern[4 * i + region - 1] += skinWeight.getComponent(i, j);
    }
  }
  mesh.geometry.setAttribute('pattern', new Float32BufferAttribute(pattern, 4));
  const material = mesh.material as MeshStandardMaterial;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.studioMoonwalk = moonwalk;
    shader.vertexShader =
      'attribute vec4 pattern; varying vec4 vSuit; varying vec3 vCloth;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvSuit=pattern;vCloth=position;',
      );
    shader.fragmentShader =
      'uniform bool studioMoonwalk; varying vec4 vSuit; varying vec3 vCloth;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
 if(!studioMoonwalk) {
   float cuff=vSuit.z+.022;
   if(vSuit.x>.35 && cuff>0.0) {
     bool band=cuff<.008 || (cuff>.016 && cuff<.020);
     diffuseColor.rgb=band ? vec3(.96,.56,.16) : vec3(.009,.075,.086);
   }
 }else if(vSuit.y>.45 || (vSuit.x>.32 && vSuit.z<.015)){
 diffuseColor.rgb=vec3(.92,.90,.87);
 if(vSuit.x>.32 && vSuit.z>-.001) diffuseColor.rgb=vec3(.43,.016,.03);
 }else if(vSuit.x>.32 && vSuit.w>0.){
 float weave=.90+.10*sin(740.*(vCloth.y-vCloth.x));
 float sequin=fract(sin(dot(floor(vCloth*170.),vec3(12.9898,78.233,37.719)))*43758.5453);
 diffuseColor.rgb=mix(vec3(.27,.30,.34)*weave,vec3(.66,.70,.75),step(.68,sequin));
 }`,
      )
      // Sequins: a scattering of small mirror cells that catch the key light as the glove moves.
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
 if(studioMoonwalk && !(vSuit.y>.45 || (vSuit.x>.32 && vSuit.z<.015)) && vSuit.x>.32 && vSuit.w>0.){
 float glint=step(.68,fract(sin(dot(floor(vCloth*170.),vec3(12.9898,78.233,37.719)))*43758.5453));
 roughnessFactor=mix(.56,.28,glint);
 metalnessFactor=mix(.16,.52,glint);
 }`,
      );
  };
}
function shoe(fox: Object3D, left: boolean, moonwalk: boolean) {
  const group = new Group();
  const leather = fabric(group, moonwalk ? 0x080815 : 0x101c32, 0.21, 0.27);
  const trim = fabric(group, moonwalk ? 0xfffcf3 : 0xf3bd69, 0.34, 0.32);
  const x = left ? -0.064 : -0.278,
    dir = left ? 1 : -1;
  const piping = fabric(group, 0xb0112b, 0.12, 0.4);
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
  surface(piping, 1, 2);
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
  if (moonwalk) {
    // The ribbed sock starts inside the shoe collar and follows the same foot
    // pivot as the heel rises. Its upper edge is tucked under the shin's cuff.
    trim.grid(48, 8, (u, v) => {
      const a = tau * u;
      const knit = 0.00065 * Math.cos(24 * a);
      return [
        x - dir * (0.015 + 0.010 * v) + (0.041 + 0.005 * v + knit) * Math.sin(a),
        0.096 + 0.083 * v,
        0.137 + 0.007 * v + (0.053 + 0.006 * v + knit) * Math.cos(a),
      ];
    });
  }
  const release = [leather.finish(), trim.finish(), piping.finish()];
  fox.getObjectByName(left ? 'mixamorigLeftFoot' : 'mixamorigRightFoot')!.attach(group);
  return {
    group,
    dispose() {
      group.removeFromParent();
      release.forEach((fn) => fn());
    },
  };
}

// A pressed trouser leg bridges the shin and ankle, covering the tapered fur.
function trousers(fox: Object3D, left: boolean) {
  const leg = new Group(),
    fabricLeg = fabric(leg, 0xfaf8ef, 0.04, 0.76);
  const dir = left ? 1 : -1;
  const cut = [
    [0.149, 0.061, 0.075, 0.149],
    [0.155, 0.064, 0.078, 0.15],
    [0.167, 0.066, 0.08, 0.153],
    [0.19, 0.068, 0.081, 0.159],
    [0.208, 0.063, 0.075, 0.164],
    [0.222, 0.052, 0.062, 0.165],
  ];
  fabricLeg.grid(72, cut.length - 1, (u, v) => {
    const [y, w, d, z] = cut[Math.round(v * (cut.length - 1))],
      a = tau * u;
    const crease = 0.003 * Math.pow(Math.abs(Math.cos(a)), 32);
    const heelClearance = 0.009 * (1 - v) * Math.max(0, -Math.cos(a));
    return [
      -0.173 + dir * (0.093 - 0.1 * (y - 0.1)) + w * Math.sin(a),
      y + heelClearance,
      z + (d + crease) * Math.cos(a),
    ];
  });
  const dispose = fabricLeg.finish();
  fox.getObjectByName(left ? 'mixamorigLeftLeg' : 'mixamorigRightLeg')!.attach(leg);
  return {
    group: leg,
    dispose() {
      leg.removeFromParent();
      dispose();
    },
  };
}
function jazzDress(fox: Object3D) {
  const gown = new Group();
  const contour = (angle: number, height: number, extra = 0) => dress(angle, height, extra, true);
  const velvet = fabric(gown, 0x09263c, 0.14, 0.64);
  const satin = fabric(gown, 0x09606a, 0.32, 0.36);
  const thread = fabric(gown, 0xf5bd69, 0.42, 0.34);
  const fringe = new Group();
  gown.add(fringe);
  const silk = fabric(fringe, 0x118182, 0.34, 0.35);
  const bronze = fabric(fringe, 0xd99a50, 0.44, 0.38);
  const neck = (a: number) => 0.538 + 0.02 * Math.abs(Math.sin(a));
  const waist = (a: number) => 0.35 + 0.039 * Math.abs(Math.sin(a));
  velvet.grid(160, 36, (u, v) => contour(tau * u, 0.182 + (neck(tau * u) - 0.182) * v));
  velvet.grid(80, 2, (u, v) => {
    const [x, , z] = contour(tau * u, 0.182);
    return [-0.175 + (x + 0.175) * v, 0.203 - 0.021 * v, 0.135 + (z - 0.135) * v];
  });
  function band(mat: typeof satin, line: (a: number) => number, width: number, offset: number) {
    mat.grid(160, 4, (u, v) => contour(tau * u, line(tau * u) + width * v, offset));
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
        contour(side + angle * (0.23 + 0.77 * v) + 0.028 * (u - 0.5), 0.378 + (neck(angle) - 0.408) * v, 0.003),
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
        return contour(
          a,
          y,
          0.009 + 0.013 * (1 - tier) + 0.009 * drop + 0.002 * Math.sin(Math.PI * (u * 2 + drop)),
        );
      });
    }
  }
  const release = [velvet, satin, thread, silk, bronze].map((cloth) =>
    cloth.finish(cloth === velvet || cloth === silk || cloth === bronze),
  );
  const skirts: Mesh[] = [];
  gown.traverse((node) => {
    if (node instanceof Mesh && node.morphTargetInfluences?.length) skirts.push(node);
  });
  fox.getObjectByName('mixamorigSpine2')!.attach(gown);
  return {
    group: gown,
    move(swing: number, bounce: number, bar: number) {
      const flare = bar >= 1 ? 0 : 0.6 * Math.sin(8 * Math.PI * bar) ** 2 + 0.4 * Math.sin(4 * Math.PI * bar) ** 2;
      for (const panel of skirts) panel.morphTargetInfluences![0] = flare;
      fringe.rotation.z = 0.023 * swing;
      fringe.position.set(0.008 * swing, 0.004 * swing + 0.002 * bounce, 0);
    },
    dispose() {
      gown.removeFromParent();
      release.forEach((fn) => fn());
    },
  };
}

export function dressSophia(fox: Object3D) {
  const moonwalk = { value: false };
  const coat = new Group(),
    hatGroup = new Group(),
    jewel = new Group();
  const wool = fabric(coat, 0xfffaf1, 0.025, 0.69),
    lapel = fabric(coat, 0xe1def2, 0.08, 0.38);
  const shirt = fabric(coat, 0xc31030, 0.07, 0.58),
    trim = fabric(coat, 0x353047, 0.2, 0.45);
  const collar = (a: number) => 0.538 + 0.027 * Math.abs(Math.sin(a));
  wool.grid(144, 38, (u, v) => dress(tau * u, 0.305 + (collar(tau * u) - 0.305) * v, 0.005));
  // Red silk insert and two notched lapels.
  shirt.grid(48, 18, (u, v) => dress((u - 0.5) * (0.15 + 1.26 * v), 0.374 + v * 0.168, 0.009));
  // Raised shirt buttons and a folded collar keep the red panel legible at close range.
  for (let i = 0; i < 3; i++) {
    wool.grid(16, 8, (u, v) =>
      dress(
        0.029 * Math.sin(tau * u) * Math.sin(Math.PI * v),
        0.418 + i * 0.034 + 0.004 * Math.cos(Math.PI * v),
        0.014 - 0.004 * Math.cos(tau * u) * Math.sin(Math.PI * v),
      ),
    );
  }
  for (const side of [-1, 1]) {
    shirt.grid(16, 10, (u, v) =>
      dress(
        side * (0.1 + 0.42 * u + 0.16 * (1 - v)),
        0.497 + v * 0.046 + 0.015 * u * (1 - v),
        0.019 + 0.008 * Math.sin(Math.PI * u),
      ),
    );
    lapel.grid(12, 36, (u, v) => {
      const notch = v > 0.7 && v < 0.79 ? 0.14 : 0;
      return dress(
        side * (0.017 + 0.62 * v + u * (0.16 + 0.26 * v - notch)),
        0.374 + 0.173 * v,
        0.014 + 0.005 * Math.sin(Math.PI * u),
      );
    });
    trim.grid(20, 4, (u, v) => dress(side * (0.49 + u * 0.47), 0.342 + v * 0.005 + 0.009 * u, 0.009));
  }
  for (let i = 0; i < 2; i++) {
    trim.grid(24, 10, (u, v) =>
      dress(
        0.065 * Math.sin(tau * u) * Math.sin(Math.PI * v),
        0.349 + i * 0.028 + 0.008 * Math.cos(Math.PI * v),
        0.017 - 0.007 * Math.cos(tau * u) * Math.sin(Math.PI * v),
      ),
    );
  }
  const felt = fabric(hatGroup, 0xfffbef, 0, 0.8),
    ribbon = fabric(hatGroup, 0xd20d2f, 0.08, 0.43);
  function hat(u: number, y: number, r: number): Point {
    const a = tau * u,
      z = Math.cos(a) * r * 0.98;
    // Narrow the sides of the brim around the ear roots.
    const x = Math.sin(a) * r * (1 - 0.43 * Math.exp(-((z - 0.023) ** 2) / 0.006));
    return [-0.175 + x, y - 0.15 * x - 0.15 * z + 0.014 * Math.cos(2 * a) * r, 0.145 + z];
  }
  // Curled brim, tilted crown and satin hatband, fitted between the ears.
  felt.grid(144, 12, (u, v) => hat(u, 0.846 + 0.013 * v ** 3, 0.068 + 0.139 * v));
  felt.grid(144, 4, (u, v) => hat(u, 0.859 - v * 0.009, 0.207 + 0.002 * Math.sin(Math.PI * v)));
  felt.grid(144, 20, (u, v) => hat(u, 0.84 + 0.112 * v, 0.137 - 0.023 * v + 0.006 * Math.sin(Math.PI * v)));
  felt.grid(144, 12, (u, v) => hat(u, 0.952 + 0.016 * Math.sin(v * Math.PI) - 0.008 * v, 0.114 * (1 - v)));
  ribbon.grid(144, 5, (u, v) => hat(u, 0.855 + 0.031 * v, 0.14 - 0.003 * v));
  // A four-point cabochon follows the curvature of the forehead.
  // Hide only the old inset so its corners cannot protrude on head turns.
  fox.traverse((node) => {
    if (node instanceof SkinnedMesh && (node.material as MeshStandardMaterial).name.startsWith('tripo_mat'))
      tailor(node, moonwalk);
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
  const dispose = [wool, lapel, shirt, trim, felt, ribbon, gem].map((f) => f.finish());
  const jazz = jazzDress(fox);
  const jazzPieces = [jazz, shoe(fox, true, false), shoe(fox, false, false)];
  const moonwalkPieces = [shoe(fox, true, true), shoe(fox, false, true), trousers(fox, true), trousers(fox, false)];
  const head = fox.getObjectByName('mixamorigHead')!;
  head.attach(jewel);
  head.attach(hatGroup);
  fox.getObjectByName('mixamorigSpine2')!.attach(coat);
  function select(glide: boolean) {
    moonwalk.value = glide;
    coat.visible = hatGroup.visible = glide;
    for (const piece of jazzPieces) piece.group.visible = !glide;
    for (const piece of moonwalkPieces) piece.group.visible = glide;
  }
  select(false);
  return {
    select,
    move: jazz.move,
    dispose() {
      coat.removeFromParent();
      hatGroup.removeFromParent();
      jewel.removeFromParent();
      dispose.forEach((fn) => fn());
      for (const piece of [...jazzPieces, ...moonwalkPieces]) piece.dispose();
    },
  };
}
