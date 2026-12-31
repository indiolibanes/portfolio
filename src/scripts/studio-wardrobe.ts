// Sophia's costumes. Each garment is cut from her own body mesh: the same skin weights (so it bends
// with her), smoothed over the fur and pushed out a little. Necklines, hems and cuffs are a signed
// distance stored per vertex, so the cut stays crisp on a coarse mesh. The fur under a garment is hidden.
import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Skeleton,
  SkinnedMesh,
  Vector3,
  type Object3D,
} from 'three';
import type { Act } from './studio-choreography.ts';

export const centreX = -0.175;

interface Weights { arm: number; fore: number; hand: number; thigh: number; shin: number; foot: number; hips: number; torso: number; head: number; tail: number }
type Cut = (p: Vector3, w: Weights) => number;

function region(name: string): keyof Weights {
  if (/Tail/.test(name)) return 'tail';
  if (/Hand/.test(name)) return 'hand';
  if (/ForeArm/.test(name)) return 'fore';
  if (/Shoulder|Spine/.test(name)) return 'torso';
  if (/Arm/.test(name)) return 'arm';
  if (/UpLeg/.test(name)) return 'thigh';
  if (/Foot|Toe/.test(name)) return 'foot';
  if (/Leg/.test(name)) return 'shin';
  if (/Hips|Root/.test(name)) return 'hips';
  return 'head';
}

// The body at rest, welded and smoothed once and shared by every garment.
function measure(body: SkinnedMesh) {
  const { position, skinIndex, skinWeight } = body.geometry.attributes;
  const count = position.count;
  const rest: Vector3[] = [],
    weights: Weights[] = [];
  const bones = body.skeleton.bones.map((bone) => region(bone.name));
  for (let i = 0; i < count; i++) {
    rest.push(body.getVertexPosition(i, new Vector3()).applyMatrix4(body.matrixWorld));
    const w: Weights = { arm: 0, fore: 0, hand: 0, thigh: 0, shin: 0, foot: 0, hips: 0, torso: 0, head: 0, tail: 0 };
    for (let j = 0; j < 4; j++) w[bones[skinIndex.getComponent(i, j)]] += skinWeight.getComponent(i, j);
    weights.push(w);
  }
  // Weld vertices split along texture seams, so smoothing does not tear the cloth.
  const ids = new Map<string, number>(),
    weld = new Int32Array(count),
    points: Vector3[] = [];
  rest.forEach((p, i) => {
    const key = Math.round(p.x * 4000) + ',' + Math.round(p.y * 4000) + ',' + Math.round(p.z * 4000);
    let id = ids.get(key);
    if (id === undefined) {
      ids.set(key, (id = points.length));
      points.push(p.clone());
    }
    weld[i] = id;
  });
  const index = body.geometry.index!;
  // Triangles are mirrored if the mesh is, so take the winding from the world transform.
  const mirrored = body.matrixWorld.determinant() < 0;
  const triangles = new Uint32Array(index.count);
  for (let i = 0; i < index.count; i += 3) {
    triangles[i] = index.getX(i);
    triangles[i + 1] = index.getX(i + (mirrored ? 2 : 1));
    triangles[i + 2] = index.getX(i + (mirrored ? 1 : 2));
  }
  const links: Set<number>[] = points.map(() => new Set());
  for (let i = 0; i < triangles.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      const a = weld[triangles[i + k]],
        b = weld[triangles[i + ((k + 1) % 3)]];
      if (a !== b) {
        links[a].add(b);
        links[b].add(a);
      }
    }
  }
  const neighbours = links.map((set) => Int32Array.from(set));
  // Taubin smoothing: removes tufts of fur without shrinking the limbs.
  let current = points;
  for (let pass = 0; pass < 36; pass++) {
    const step = pass % 2 ? -0.53 : 0.5;
    current = current.map((p, i) => {
      const near = neighbours[i];
      if (!near.length) return p;
      const mean = new Vector3();
      for (const n of near) mean.add(current[n]);
      return p.clone().lerp(mean.divideScalar(near.length), step);
    });
  }
  const normals = current.map(() => new Vector3());
  const ab = new Vector3(),
    ac = new Vector3();
  for (let i = 0; i < triangles.length; i += 3) {
    const [a, b, c] = [weld[triangles[i]], weld[triangles[i + 1]], weld[triangles[i + 2]]];
    ab.subVectors(current[b], current[a]);
    ac.subVectors(current[c], current[a]).cross(ab).negate();
    normals[a].add(ac);
    normals[b].add(ac);
    normals[c].add(ac);
  }
  normals.forEach((n) => n.normalize());
  return { rest, weights, weld, smooth: current, normals, triangles, skinIndex, skinWeight };
}
type Body = ReturnType<typeof measure>;

const pattern = /* glsl */ `
 float cell(vec3 p, float n){ return fract(sin(dot(floor(p*n),vec3(12.9898,78.233,37.719)))*43758.5453); }
 float dot4(vec2 p, float r){ return smoothstep(r, r*0.55, sqrt(abs(p.x*p.y))*1.9 + length(p)*0.45); }
`;
interface Fabric { name: string; color: number; roughness: number; metalness: number; glow?: number; paint?: string }

function cloth(fabric: Fabric) {
  const material = new MeshStandardMaterial({
    color: fabric.color,
    roughness: fabric.roughness,
    metalness: fabric.metalness,
    side: DoubleSide,
    emissive: fabric.glow ?? 0,
  });
  material.name = fabric.name;
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec3 restP; attribute float cut; varying vec3 vRest; varying float vCut;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest=restP;vCut=cut;');
    shader.fragmentShader =
      'varying vec3 vRest; varying float vCut; float gShine=0.0;\n' +
      pattern +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
 if(vCut<0.0) discard;
 vec3 p=vRest; float x=p.x-(${centreX}); float front=smoothstep(0.14,0.17,p.z);
 ${fabric.paint ?? ''}`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,0.24,gShine);',
        )
        .replace(
          '#include <metalnessmap_fragment>',
          '#include <metalnessmap_fragment>\n metalnessFactor=mix(metalnessFactor,0.55,gShine);',
        );
  };
  material.customProgramCacheKey = () => 'sophia-' + fabric.name;
  return material;
}

// Colours come from her palette. Linear-light values, as the shader expects.
const gold = 'vec3(0.83,0.43,0.07)';
const trim = (width: number, colour = gold) => `if(vCut<${width.toFixed(4)}){ diffuseColor.rgb=${colour}; gShine=1.0; }`;

interface Piece { fabric: Fabric; cut: Cut; lift: number; shape?: (p: Vector3, w: Weights, q: Vector3) => void; hides?: boolean }

const weighted = (value: number, limit: number) => (limit - value) * 0.08;
const armsOf = (w: Weights) => w.arm + w.fore + w.hand;
const legsOf = (w: Weights) => w.thigh + w.shin + w.foot;
const noTail = (w: Weights) => weighted(w.tail, 0.35);
const noHead = (w: Weights) => weighted(w.head, 0.5);
const shoeCut = (top: number): Cut => (p, w) => Math.min(top - p.y, (legsOf(w) - 0.5) * 0.08);

// Bodice shared by the ballet and jazz dresses: sweetheart neckline, open shoulders.
const bodice = (hem: number): Cut => (p, w) => {
  const dx = Math.abs(p.x - centreX);
  const neck = 0.518 - 0.022 * Math.exp(-((dx / 0.022) ** 2)) + 0.012 * Math.exp(-(((dx - 0.05) / 0.03) ** 2));
  return Math.min(neck - p.y, p.y - hem - Math.max(0, dx - 0.03) * 0.45, weighted(armsOf(w), 0.4), noTail(w), noHead(w));
};

// Straighten a limb: hold the cloth at least `radius` away from the bone it follows.
function sleeve(q: Vector3, a: Vector3, b: Vector3, radius: (t: number) => number) {
  const bone = b.clone().sub(a);
  const t = Math.max(0, Math.min(1, q.clone().sub(a).dot(bone) / bone.lengthSq()));
  const axis = a.clone().addScaledVector(bone, t);
  const out = q.clone().sub(axis);
  const r = out.length();
  if (r > 1e-5 && r < radius(t)) q.copy(axis).addScaledVector(out, radius(t) / r);
}

function ballet(at: (name: string) => Vector3): Piece[] {
  return [
    {
      lift: 0.008,
      cut: bodice(0.275),
      hides: true,
      fabric: {
        name: 'leotard', color: 0x2b2d72, roughness: 0.55, metalness: 0.12,
        paint: `
 float ray=abs(fract(atan(x,p.y-0.36)*5.5)-0.5);
 if(front>0.5 && p.y>0.405 && p.y<0.49 && ray<0.07){ diffuseColor.rgb=${gold}; gShine=1.0; }
 if(cell(p,150.0)>0.955){ diffuseColor.rgb=vec3(0.95,0.85,0.6); gShine=1.0; }
 if(abs(p.y-0.39)<0.009){ diffuseColor.rgb=${gold}; gShine=1.0; }
 ${trim(0.0065)}`,
      },
    },
    {
      lift: 0.003,
      cut: shoeCut(0.066),
      // Satin is laced snug: narrow the round paw and lengthen it to a point.
      shape: (p, _, q) => {
        const middle = at(p.x > centreX ? 'mixamorigLeftToeBase' : 'mixamorigRightToeBase').x;
        q.x = middle + (q.x - middle) * 0.84;
        if (p.z > 0.19) q.z += (p.z - 0.19) * 0.12;
      },
      hides: true,
      fabric: { name: 'pointe', color: 0xf7c3bd, roughness: 0.3, metalness: 0.08, paint: trim(0.004) },
    },
    {
      // Satin ribbons crossing up the ankle.
      lift: 0.005,
      cut: (p, w) => Math.min(p.y - 0.058, 0.162 - p.y, (legsOf(w) - 0.5) * 0.08),
      fabric: {
        name: 'ribbon', color: 0xf7c3bd, roughness: 0.3, metalness: 0.08,
        paint: `
 float leg=atan(p.z-0.158, abs(x)-0.078)/6.2831853;
 float a=abs(fract(leg*2.0+(p.y-0.058)*19.0)-0.5), b=abs(fract(leg*2.0-(p.y-0.058)*19.0)-0.5);
 if(min(a,b)>0.085 && p.y<0.152) discard;`,
      },
    },
  ];
}

function jazz(at: (name: string) => Vector3): Piece[] {
  const sides = ['Left', 'Right'].map((side) => {
    const end = at('mixamorig' + side + 'Hand');
    return { end, along: end.clone().sub(at('mixamorig' + side + 'ForeArm')).normalize() };
  });
  // Signed distance along the forearm from a point just above the paw.
  const wrist = (p: Vector3) => {
    const side = sides[p.x > centreX ? 0 : 1];
    return p.clone().sub(side.end).dot(side.along) + 0.008;
  };
  return [
    {
      lift: 0.008,
      cut: bodice(0.315),
      hides: true,
      fabric: {
        name: 'velvet', color: 0x0a4750, roughness: 0.6, metalness: 0.14,
        paint: `
 float fan=abs(fract(atan(x,p.y-0.335)*7.0)-0.5);
 if(p.y>0.385 && p.y<0.5-abs(x)*0.25 && fan<0.085){ diffuseColor.rgb=${gold}; gShine=1.0; }
 if(abs(p.y-0.374)<0.006 || abs(p.y-0.356)<0.0025){ diffuseColor.rgb=${gold}; gShine=1.0; }
 ${trim(0.006)}`,
      },
    },
    {
      // Beaded cuffs on both wrists.
      lift: 0.009,
      cut: (p, w) => Math.min(0.015 - Math.abs(wrist(p)), (w.fore + w.hand - 0.55) * 0.08),
      fabric: {
        name: 'cuffs', color: 0x0f6c76, roughness: 0.4, metalness: 0.3,
        paint: `if(cell(p,200.0)>0.72){ diffuseColor.rgb=vec3(0.95,0.8,0.45); gShine=1.0; } ${trim(0.005)}`,
      },
    },
    {
      lift: 0.007,
      cut: shoeCut(0.082),
      hides: true,
      fabric: {
        name: 'maryjane', color: 0x171c3d, roughness: 0.25, metalness: 0.25,
        paint: `if(abs(p.y-0.063)<0.0045){ diffuseColor.rgb=${gold}; gShine=1.0; } ${trim(0.004)}`,
      },
    },
    {
      // A band round the forehead, passing under the ears.
      lift: 0.006,
      cut: (p, w) => Math.min(0.0125 - Math.abs(p.y - (0.752 + (p.z - 0.2) * 0.16)), (w.head - 0.6) * 0.08),
      fabric: {
        name: 'headband', color: 0x0a4750, roughness: 0.4, metalness: 0.2,
        paint: `if(cell(p,190.0)>0.8){ diffuseColor.rgb=vec3(0.95,0.8,0.45); gShine=1.0; } ${trim(0.0035)}`,
      },
    },
  ];
}

function moonwalk(body: Body, at: (name: string) => Vector3): Piece[] {
  const bone = (side: string, name: string) => at('mixamorig' + side + name);
  const arm = (p: Vector3, w: Weights, q: Vector3) => {
    if (w.arm + w.fore < 0.5) return;
    const side = p.x > centreX ? 'Left' : 'Right';
    if (w.arm > w.fore) sleeve(q, bone(side, 'Arm'), bone(side, 'ForeArm'), (t) => 0.04 - 0.004 * t);
    else sleeve(q, bone(side, 'ForeArm'), bone(side, 'Hand'), (t) => 0.036 - 0.004 * t);
  };
  const leg = (p: Vector3, w: Weights, q: Vector3) => {
    if (w.thigh + w.shin < 0.5) return;
    const side = p.x > centreX ? 'Left' : 'Right';
    if (w.thigh > w.shin) sleeve(q, bone(side, 'UpLeg'), bone(side, 'Leg'), (t) => 0.066 - 0.016 * t);
    else sleeve(q, bone(side, 'Leg'), bone(side, 'Foot'), () => 0.05);
  };
  const jacketCut: Cut = (p, w) =>
    Math.min(p.y - 0.322 + Math.min(0, p.z - 0.15) * -0.05, 0.558 - p.y, weighted(w.hand, 0.5), weighted(legsOf(w), 0.55), noTail(w), weighted(w.head, 0.65));
  return [
    {
      lift: 0.013,
      cut: jacketCut,
      shape: arm,
      hides: true,
      fabric: {
        name: 'jacket', color: 0xfbf6ec, roughness: 0.66, metalness: 0.03,
        paint: `
 float open=(p.y-0.395)*0.42; float body=step(abs(x),0.075);
 if(front*body>0.5){
   if(p.y>0.395 && abs(x)<open){ diffuseColor.rgb=vec3(0.45,0.012,0.028);
     if(abs(x)<0.0065 && p.y<0.53){ diffuseColor.rgb=vec3(0.015,0.015,0.03); gShine=0.35; } }
   else if(p.y>0.385 && abs(x)<open+0.022-step(abs(p.y-0.49),0.004)*0.009){ diffuseColor.rgb*=0.86; }
   if(p.y>0.385 && abs(abs(x)-(open+0.023))<0.0022) diffuseColor.rgb=vec3(0.25,0.23,0.27);
   if(p.y<0.392 && abs(x)<0.0018) diffuseColor.rgb=vec3(0.3,0.28,0.32);
   if(length(vec2(x-0.012,p.y-0.372))<0.0065 || length(vec2(x-0.012,p.y-0.345))<0.0065){ diffuseColor.rgb=${gold}; gShine=1.0; }
   if(abs(p.y-0.375)<0.0025 && abs(abs(x)-0.048)<0.017) diffuseColor.rgb=vec3(0.3,0.28,0.32);
 }
 ${trim(0.0022, 'vec3(0.55,0.52,0.55)')}`,
      },
    },
    {
      lift: 0.009,
      cut: (p, w) => Math.min(0.348 - p.y, p.y - 0.093, (w.hips + w.torso + w.thigh + w.shin + w.foot - 0.55) * 0.08, noTail(w)),
      shape: leg,
      hides: true,
      fabric: {
        name: 'trousers', color: 0xf6f1e8, roughness: 0.7, metalness: 0.02,
        paint: `
 if(front>0.5 && abs(abs(x)-0.08)<0.0022 && p.y<0.3) diffuseColor.rgb*=1.12;
 if(p.y>0.326 && abs(x)<0.105) diffuseColor.rgb=vec3(0.02,0.02,0.035);
 ${trim(0.0025, 'vec3(0.6,0.57,0.6)')}`,
      },
    },
    {
      lift: 0.005,
      cut: (p, w) => Math.min(p.y - 0.06, 0.104 - p.y, (legsOf(w) - 0.5) * 0.08),
      hides: true,
      fabric: {
        name: 'sock', color: 0xffffff, roughness: 0.5, metalness: 0.05,
        paint: 'diffuseColor.rgb*=0.9+0.1*step(0.5,fract(atan(x,p.z-0.15)*24.0));',
      },
    },
    {
      lift: 0.008,
      cut: shoeCut(0.066),
      // Loafers reach a little past the paw.
      shape: (p, _, q) => {
        if (p.z > 0.19) q.z += (p.z - 0.19) * 0.16;
      },
      hides: true,
      fabric: {
        name: 'loafer', color: 0x0b0b12, roughness: 0.18, metalness: 0.3,
        paint: `if(abs(p.y-0.058)<0.0035 && p.z>0.2){ diffuseColor.rgb=vec3(0.8,0.8,0.85); gShine=1.0; } ${trim(0.003, 'vec3(0.25,0.25,0.3)')}`,
      },
    },
    {
      // The single sequinned glove.
      lift: 0.007,
      cut: (p, w) => (p.x < centreX ? (w.hand - 0.45) * 0.08 : -1),
      hides: true,
      fabric: {
        name: 'sequins', color: 0xe4ebfa, glow: 0x39435e, roughness: 0.34, metalness: 0.45,
        paint: 'float s=cell(p,210.0); diffuseColor.rgb*=0.82+0.5*s; gShine=step(0.7,s);',
      },
    },
  ];
}

// The front of her forehead at (x, y), read from the smoothed head, so jewellery sits on the fur.
function headFront({ smooth, weld, weights, triangles }: Body) {
  const faces: Vector3[][] = [];
  for (let i = 0; i < triangles.length; i += 3) {
    const corners = [triangles[i], triangles[i + 1], triangles[i + 2]];
    if (corners.every((c) => weights[c].head > 0.6 && smooth[weld[c]].z > 0.17)) faces.push(corners.map((c) => smooth[weld[c]]));
  }
  return (x: number, y: number) => {
    let front = -Infinity;
    for (const [a, b, c] of faces) {
      const d = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y);
      if (Math.abs(d) < 1e-9) continue;
      const u = ((b.y - c.y) * (x - c.x) + (c.x - b.x) * (y - c.y)) / d,
        v = ((c.y - a.y) * (x - c.x) + (a.x - c.x) * (y - c.y)) / d,
        w = 1 - u - v;
      if (u >= 0 && v >= 0 && w >= 0) front = Math.max(front, u * a.z + v * b.z + w * c.z);
    }
    return front > -Infinity ? front : 0.24;
  };
}

// A surface swept from a function of (u, v), used for the hat, the jewel and the feather.
export function sheet(cols: number, rows: number, point: (u: number, v: number) => [number, number, number], colour: number, roughness: number, metalness: number) {
  const positions: number[] = [],
    faces: number[] = [];
  for (let row = 0; row <= rows; row++)
    for (let col = 0; col <= cols; col++) {
      const i = positions.length / 3;
      positions.push(...point(col / cols, row / rows));
      if (row && col) faces.push(i - cols - 2, i - cols - 1, i - 1, i - 1, i - cols - 1, i);
    }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return new Mesh(geometry, new MeshStandardMaterial({ color: colour, roughness, metalness, side: DoubleSide }));
}

const tau = 2 * Math.PI;
function fedora() {
  const hat = new Group();
  const at = (u: number, y: number, r: number): [number, number, number] => {
    const a = tau * u,
      z = Math.cos(a) * r * 0.98;
    // Narrow the sides of the brim around the ear roots.
    const x = Math.sin(a) * r * (1 - 0.43 * Math.exp(-((z - 0.023) ** 2) / 0.006));
    return [centreX + x, y - 0.15 * x - 0.15 * z + 0.014 * Math.cos(2 * a) * r, 0.145 + z];
  };
  const felt = 0xfffbef;
  hat.add(
    sheet(72, 8, (u, v) => at(u, 0.846 + 0.013 * v ** 3, 0.068 + 0.139 * v), felt, 0.8, 0),
    sheet(72, 3, (u, v) => at(u, 0.859 - v * 0.009, 0.207 + 0.002 * Math.sin(Math.PI * v)), felt, 0.8, 0),
    sheet(72, 10, (u, v) => at(u, 0.84 + 0.112 * v, 0.137 - 0.023 * v + 0.006 * Math.sin(Math.PI * v)), felt, 0.8, 0),
    sheet(72, 6, (u, v) => at(u, 0.952 + 0.016 * Math.sin(v * Math.PI) - 0.008 * v, 0.114 * (1 - v)), felt, 0.8, 0),
    sheet(72, 3, (u, v) => at(u, 0.855 + 0.031 * v, 0.14 - 0.003 * v), 0x15162c, 0.45, 0.1),
  );
  return hat;
}

type Front = ReturnType<typeof headFront>;
function jewel(front: Front, x: number, y: number, radius: number, colour: number) {
  const z = front(x, y) + 0.013;
  return sheet(16, 3, (u, v) => {
    const a = tau * u;
    return [x + radius * v * Math.cos(a), y + radius * 1.25 * v * Math.sin(a), z + 0.009 * (1 - v * v)];
  }, colour, 0.16, 0.5);
}

// A small crown: a band over the brow rising in five points, the middle one holding her star.
function tiara(front: Front) {
  const crown = new Group();
  const height = (u: number) => {
    const near = 1 - Math.abs(2 * u - 1);
    return 0.012 + 0.042 * near ** 1.5 * (0.3 + 0.7 * Math.abs(Math.cos((2 * u - 1) * Math.PI * 2.5)));
  };
  crown.add(
    sheet(80, 3, (u, v) => {
      const x = centreX + (u - 0.5) * 0.13;
      const y = 0.797 - 0.026 * (2 * u - 1) ** 2 + v * height(u);
      return [x, y, front(x, y) + 0.01 + 0.004 * v];
    }, 0xf6c65a, 0.24, 0.58),
    jewel(front, centreX, 0.833, 0.008, 0xdcecff),
    jewel(front, centreX - 0.026, 0.807, 0.0055, 0x8fa4ee),
    jewel(front, centreX + 0.026, 0.807, 0.0055, 0x8fa4ee),
  );
  return crown;
}

// A curled ostrich feather standing over one ear, pinned to the headband by a jewel.
function feather(front: Front) {
  const plume = new Group();
  const root = new Vector3(centreX - 0.082, 0.766, front(centreX - 0.082, 0.766) + 0.014);
  const spine = (v: number) => new Vector3(root.x - 0.035 * Math.sin(v * 2.2) - 0.05 * v ** 3, root.y + 0.27 * v - 0.06 * v ** 3, root.z + 0.012 * v - 0.05 * v * v);
  for (const [colour, width, offset] of [[0xe8485c, 0.033, 0.002], [0xffd98a, 0.012, 0.009]] as const)
    plume.add(
      sheet(12, 30, (u, v) => {
        const p = spine(v);
        const barb = width * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.05)) ** 0.7 * (1 + 0.38 * Math.sin(v * 70 - Math.abs(u - 0.5) * 22));
        return [p.x + (u - 0.5) * barb * 2, p.y - Math.abs(u - 0.5) * barb * 0.9, p.z + offset + Math.abs(u - 0.5) * 0.012];
      }, colour, 0.72, 0.04),
    );
  plume.add(jewel(front, root.x, root.y, 0.017, 0xffc04a));
  return plume;
}

// Her forehead mark: a tall four-point star with a small one above and below, laid on the fur,
// in place of the inset star that pokes through on head turns.
function starJewel(front: (x: number, y: number) => number) {
  const mark = new Group();
  for (const [cy, width, height] of [
    [0.737, 0.025, 0.035],
    [0.783, 0.0085, 0.012],
    [0.689, 0.009, 0.013],
  ]) {
    // u runs around the star, v from its heart out to its concave edge.
    const star = (colour: number, from: number, to: number, lift: number) => {
      const mesh = sheet(48, 6, (u, v) => {
        const side = (u % 0.25) * 4;
        const corner = Math.floor(u * 4) * (tau / 4);
        const a = (1 - side) ** 2 + 0.26 * side * (1 - side),
          b = side ** 2 + 0.26 * side * (1 - side);
        const r = from + (to - from) * v;
        const x = centreX + width * r * (a * Math.cos(corner) - b * Math.sin(corner)),
          y = cy + height * r * (a * Math.sin(corner) + b * Math.cos(corner));
        return [x, y, front(x, y) + lift + 0.0016 * (1 - r)];
      }, colour, 0.3, 0.15);
      mesh.material.emissive.set(colour).multiplyScalar(0.22);
      return mesh;
    };
    mark.add(star(0xffc52e, 0, 0.8, 0.0025), star(0xd9740f, 0.8, 1, 0.0025));
  }
  return mark;
}

// The scientist's long lab coat with her red ribbon, for the lecture on the Sophia page.
function scientist(at: (name: string) => Vector3): Piece[] {
  const arm = (p: Vector3, w: Weights, q: Vector3) => {
    if (w.arm + w.fore < 0.5) return;
    const side = p.x > centreX ? 'Left' : 'Right';
    if (w.arm > w.fore) sleeve(q, at('mixamorig' + side + 'Arm'), at('mixamorig' + side + 'ForeArm'), (t) => 0.042 - 0.004 * t);
    else sleeve(q, at('mixamorig' + side + 'ForeArm'), at('mixamorig' + side + 'Hand'), (t) => 0.038 - 0.003 * t);
  };
  return [
    {
      lift: 0.013,
      // Buttoned at the chest and open below the waist, so the coat does not read as overalls.
      cut: (p, w) => {
        const opening = p.z > 0.1 && p.y < 0.36 ? Math.abs(p.x - centreX) - 0.006 - (0.36 - p.y) * 0.5 : 1;
        return Math.min(opening, p.y - 0.17, 0.556 - p.y, weighted(w.hand, 0.5), weighted(w.foot, 0.4), noTail(w), weighted(w.head, 0.65));
      },
      shape: arm,
      hides: true,
      fabric: {
        name: 'labcoat', color: 0xfbf7ef, roughness: 0.7, metalness: 0.02,
        paint: `
 float open=(p.y-0.405)*0.4; float body=step(abs(x),0.085);
 if(front*body>0.5){
   if(p.y>0.405 && abs(x)<open){ diffuseColor.rgb=vec3(0.86,0.82,0.76);
     if(abs(x)<0.007+max(0.0,0.47-p.y)*0.12 && p.y<0.51){ diffuseColor.rgb=vec3(0.55,0.015,0.03); } }
   if(p.y>0.4 && abs(abs(x)-(open+0.012))<0.004){ diffuseColor.rgb=${gold}; gShine=1.0; }
   if(length(vec2(x-0.014,p.y-0.37))<0.007 || length(vec2(x-0.014,p.y-0.395))<0.007){ diffuseColor.rgb=${gold}; gShine=1.0; }
   if(abs(x)<0.05 && abs(p.y-0.508)<abs(x)*0.42+0.005) diffuseColor.rgb=vec3(0.55,0.015,0.03);
   if(length(vec2(x,p.y-0.508))<0.011){ diffuseColor.rgb=${gold}; gShine=1.0; }
 }
 ${trim(0.006)}`,
      },
    },
  ];
}

// A monk's habit in coarse brown wool, long to the ankles, with wide sleeves and a knotted rope.
function scribe(at: (name: string) => Vector3): Piece[] {
  return [{
    lift: 0.017,
    cut: (p, w) => Math.min(0.556 - p.y, p.y - 0.085, weighted(w.hand, 0.48), weighted(w.foot, 0.4), noTail(w), weighted(w.head, 0.6)),
    hides: true,
    shape: (p, w, q) => {
      if (w.arm + w.fore < 0.48) return;
      const side = p.x > centreX ? 'Left' : 'Right';
      const upper = w.arm > w.fore;
      // The sleeve opens towards the wrist, like a bell.
      sleeve(q, at('mixamorig' + side + (upper ? 'Arm' : 'ForeArm')), at('mixamorig' + side + (upper ? 'ForeArm' : 'Hand')), (t) =>
        upper ? 0.046 + 0.004 * t : 0.048 + 0.016 * t * t);
    },
    fabric: {
      name: 'scribe-habit', color: 0x6e4630, roughness: 0.96, metalness: 0,
      paint: `
 float thread = sin(p.y*900.0)*sin(x*700.0+p.z*500.0);
 diffuseColor.rgb *= 0.9 + 0.1*thread + 0.12*sin(x*70.0+p.y*11.0);
 if(abs(p.y-0.335)<0.012) diffuseColor.rgb=vec3(0.42,0.3,0.15)*(0.75+0.25*sin(x*520.0+p.y*900.0+p.z*520.0));
 if(vCut<0.007) diffuseColor.rgb*=0.55;
`,
    },
  }];
}

// A monk's cowl with the hood lowered: a capelet over the shoulders, falling to a point behind.
function cowl() {
  const hood = new Group();
  const ring = (inner: number, outer: number, lift: number) => (u: number, v: number): [number, number, number] => {
    const a = tau * u;
    const back = Math.max(0, -Math.cos(a));
    const r = inner + (outer - inner) * v;
    return [
      centreX + Math.sin(a) * r * 1.16,
      0.548 + lift - 0.082 * v ** 1.4 - 0.07 * v * back ** 6 + 0.005 * Math.sin(a * 11) * v,
      0.138 + Math.cos(a) * r * 0.92,
    ];
  };
  hood.add(
    sheet(72, 8, ring(0.055, 0.15, 0), 0x6a4029, 0.97, 0),
    sheet(72, 4, ring(0.05, 0.092, 0.013), 0x855437, 0.97, 0),
  );
  return hood;
}

export function dressSophia(fox: Object3D, look: 'show' | 'scientist' | 'scribe' = 'show') {
  fox.updateMatrixWorld(true);
  let body: SkinnedMesh | undefined;
  fox.traverse((node) => {
    if (node instanceof SkinnedMesh && (node.material as MeshStandardMaterial).name.startsWith('tripo_mat')) body = node;
    if (node instanceof Mesh && (node.material as MeshStandardMaterial).name === 'Sophia_ForeheadStar_Glow') node.visible = false;
  });
  if (!body) throw Error('Missing Sophia body');
  const skin = body;
  const shape = measure(skin);
  const at = (name: string) => fox.getObjectByName(name)!.getWorldPosition(new Vector3());
  // Garments are built in the rest pose, so they get their own binding from that pose.
  const skeleton = new Skeleton(
    skin.skeleton.bones,
    skin.skeleton.bones.map((bone) => new Matrix4().copy(bone.matrixWorld).invert()),
  );
  const toFox = new Matrix4().copy(fox.matrixWorld).invert();
  const released: (() => void)[] = [];

  function tailor(piece: Piece) {
    const { rest, weights, weld, smooth, normals, triangles, skinIndex, skinWeight } = shape;
    const cuts = rest.map((p, i) => piece.cut(p, weights[i]));
    const remap = new Map<number, number>();
    const positions: number[] = [],
      restP: number[] = [],
      cut: number[] = [],
      joints: number[] = [],
      amounts: number[] = [],
      faces: number[] = [];
    const shaped = new Map<number, Vector3>();
    function vertex(i: number) {
      let out = remap.get(i);
      if (out !== undefined) return out;
      const id = weld[i];
      let q = shaped.get(id);
      if (!q) {
        q = smooth[id].clone().addScaledVector(normals[id], piece.lift);
        piece.shape?.(rest[i], weights[i], q);
        shaped.set(id, q);
      }
      remap.set(i, (out = positions.length / 3));
      positions.push(q.x, q.y, q.z);
      restP.push(rest[i].x, rest[i].y, rest[i].z);
      cut.push(Math.max(-0.02, Math.min(0.05, cuts[i])));
      for (let j = 0; j < 4; j++) {
        joints.push(skinIndex.getComponent(i, j));
        amounts.push(skinWeight.getComponent(i, j));
      }
      return out;
    }
    for (let i = 0; i < triangles.length; i += 3) {
      const [a, b, c] = [triangles[i], triangles[i + 1], triangles[i + 2]];
      if (Math.max(cuts[a], cuts[b], cuts[c]) > 0) faces.push(vertex(a), vertex(b), vertex(c));
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    geometry.setIndex(faces);
    geometry.computeVertexNormals();
    // Share normals across texture seams, which the split vertices would otherwise crease.
    const normal = geometry.attributes.normal as BufferAttribute;
    const sums = new Map<number, Vector3>();
    const source = [...remap.keys()];
    source.forEach((i, out) => {
      const sum = sums.get(weld[i]) ?? sums.set(weld[i], new Vector3()).get(weld[i])!;
      sum.add(new Vector3().fromBufferAttribute(normal, out));
    });
    source.forEach((i, out) => {
      const sum = sums.get(weld[i])!.clone().normalize();
      normal.setXYZ(out, sum.x, sum.y, sum.z);
    });
    geometry.applyMatrix4(toFox);
    geometry.setAttribute('restP', new Float32BufferAttribute(restP, 3));
    geometry.setAttribute('cut', new Float32BufferAttribute(cut, 1));
    geometry.setAttribute('skinIndex', new BufferAttribute(new Uint16Array(joints), 4));
    geometry.setAttribute('skinWeight', new Float32BufferAttribute(amounts, 4));
    const material = cloth(piece.fabric);
    const mesh = new SkinnedMesh(geometry, material);
    mesh.name = piece.fabric.name;
    mesh.frustumCulled = false;
    fox.add(mesh);
    mesh.updateMatrixWorld(true);
    mesh.bind(skeleton, mesh.matrixWorld);
    released.push(() => {
      mesh.removeFromParent();
      geometry.dispose();
      material.dispose();
    });
    return mesh;
  }

  // The scientist takes the first costume slot; she wears no stage jewellery.
  const lab = look !== 'show';
  const wardrobe: Record<Act, Piece[]> = lab
    ? { ballet: look === 'scribe' ? scribe(at) : scientist(at), jazz: [], moonwalk: [] }
    : { ballet: ballet(at), jazz: jazz(at), moonwalk: moonwalk(shape, at) };
  const names = Object.keys(wardrobe) as Act[];
  const outfits = {} as Record<Act, Object3D[]>;
  for (const name of names) outfits[name] = wardrobe[name].map(tailor);

  const head = fox.getObjectByName('mixamorigHead')!;
  function wear(piece: Object3D, on: Object3D) {
    fox.add(piece);
    piece.updateMatrixWorld(true);
    on.attach(piece);
    released.push(() => {
      piece.removeFromParent();
      piece.traverse((node) => {
        if (!(node instanceof Mesh)) return;
        node.geometry.dispose();
        node.material.dispose();
      });
    });
    return piece;
  }
  const front = headFront(shape);
  if (!lab) {
    outfits.ballet.push(wear(tiara(front), head));
    outfits.moonwalk.push(wear(fedora(), head));
    outfits.jazz.push(wear(feather(front), head));
  }
  const forehead = wear(starJewel(front), head);
  if (look === 'scribe') wear(cowl(), fox.getObjectByName('mixamorigSpine2')!);

  // Hide the fur an outfit covers, a little inside each edge.
  const hide = new Float32Array(shape.rest.length * 3);
  names.forEach((name, k) => {
    for (let i = 0; i < shape.rest.length; i++) {
      let covered = -1;
      for (const piece of wardrobe[name])
        if (piece.hides) covered = Math.max(covered, piece.cut(shape.rest[i], shape.weights[i]) - 0.012);
      hide[3 * i + k] = Math.max(-0.02, Math.min(0.02, covered));
    }
  });
  skin.geometry.setAttribute('hide', new BufferAttribute(hide, 3));
  const outfit = { value: 0 };
  const fur = skin.material as MeshStandardMaterial;
  fur.onBeforeCompile = (shader) => {
    shader.uniforms.outfit = outfit;
    shader.vertexShader =
      'attribute vec3 hide; uniform int outfit; varying float vHide;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvHide=hide[outfit];');
    shader.fragmentShader =
      'varying float vHide;\n' +
      shader.fragmentShader.replace('#include <map_fragment>', 'if(vHide>0.0) discard;\n#include <map_fragment>');
  };
  fur.customProgramCacheKey = () => 'sophia-fur';
  fur.needsUpdate = true;

  function select(act: Act) {
    outfit.value = names.indexOf(act);
    for (const name of names) for (const piece of outfits[name]) piece.visible = name === act;
  }
  select('ballet');
  return {
    select,
    outfits,
    jewel: forehead,
    dispose() {
      released.forEach((release) => release());
    },
  };
}

