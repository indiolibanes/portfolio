// Skirts that move on their own: the tutu is a ring of damped springs, the flapper fringe a set of
// hanging chains. Both follow the pelvis, lag behind it, swing on turns and settle when she stops.
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Vector3,
  type Object3D,
} from 'three';
import { centreX } from './studio-wardrobe.ts';

const tau = 2 * Math.PI;
const step = 1 / 90;

// The legs as thick segments, so a kick pushes the skirt instead of passing through it.
function legColliders(fox: Object3D) {
  const bone = (name: string) => fox.getObjectByName('mixamorig' + name)!;
  const parts = ['Left', 'Right'].flatMap((side) => [
    { from: bone(side + 'UpLeg'), to: bone(side + 'Leg'), radius: 0.068 },
    { from: bone(side + 'Leg'), to: bone(side + 'Foot'), radius: 0.05 },
  ]);
  const ends = parts.map(() => [new Vector3(), new Vector3()]);
  const line = new Vector3(),
    out = new Vector3();
  return {
    read() {
      parts.forEach((part, i) => {
        part.from.getWorldPosition(ends[i][0]);
        part.to.getWorldPosition(ends[i][1]);
      });
    },
    push(p: Vector3) {
      parts.forEach((part, i) => {
        const [a, b] = ends[i];
        line.subVectors(b, a);
        const t = Math.max(0, Math.min(1, out.subVectors(p, a).dot(line) / line.lengthSq()));
        out.subVectors(p, a).addScaledVector(line, -t);
        const d = out.length();
        if (d < part.radius && d > 1e-5) p.addScaledVector(out, (part.radius - d) / d);
      });
    },
  };
}

// Where a rest-pose point is now, carried by the pelvis.
function anchor(fox: Object3D) {
  fox.updateMatrixWorld(true);
  const hips = fox.getObjectByName('mixamorigHips')!;
  const inverse = new Matrix4().copy(hips.matrixWorld).invert();
  const matrix = new Matrix4();
  return () => matrix.multiplyMatrices(hips.matrixWorld, inverse);
}

const ring = (angle: number, y: number, rx: number, rz: number) =>
  new Vector3(centreX + rx * Math.sin(angle), y, 0.152 + rz * Math.cos(angle));

export function tutu(fox: Object3D) {
  const columns = 120,
    rows = 6;
  const layers = [
    // waist height, rim height, rim radius x/z, waist colour, rim colour
    { top: 0.362, rim: 0.308, rx: 0.243, rz: 0.212, from: 0x5d63b8, to: 0xaab6f0, phase: 0.5 },
    { top: 0.374, rim: 0.34, rx: 0.254, rz: 0.22, from: 0x7a7fd0, to: 0xd8dcfb, phase: 0 },
    { top: 0.386, rim: 0.374, rx: 0.228, rz: 0.198, from: 0x9296dc, to: 0xfff3e2, phase: 0.25 },
  ];
  const control = 36;
  const positions = new Float32Array(layers.length * (columns + 1) * (rows + 1) * 3);
  const colours = new Float32Array(positions.length);
  const faces: number[] = [];
  const from = new Color(),
    to = new Color(),
    mix = new Color(),
    spangle = new Color(0xffd36e);
  layers.forEach((layer, l) => {
    from.setHex(layer.from);
    to.setHex(layer.to);
    for (let r = 0; r <= rows; r++)
      for (let c = 0; c <= columns; c++) {
        const i = l * (columns + 1) * (rows + 1) + r * (columns + 1) + c;
        mix.copy(from).lerp(to, r / rows);
        if (r > 1 && (c * 7 + r * 13 + l * 5) % 23 === 0) mix.copy(spangle);
        if (r === rows) mix.lerp(spangle, 0.55);
        mix.toArray(colours, 3 * i);
        if (r && c) faces.push(i - columns - 2, i - columns - 1, i - 1, i - 1, i - columns - 1, i);
      }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('color', new BufferAttribute(colours, 3));
  geometry.setIndex(faces);
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.06, side: DoubleSide, emissive: 0x23204a, emissiveIntensity: 0.5 });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;

  const carried = anchor(fox);
  const legs = legColliders(fox);
  const rims = layers.map((layer) =>
    Array.from({ length: control }, (_, i) => {
      const rest = ring((tau * i) / control, layer.rim, layer.rx, layer.rz);
      return { rest, position: rest.clone(), velocity: new Vector3(), target: rest.clone() };
    }),
  );
  let matrix = carried();
  const waist = new Vector3(),
    rim = new Vector3(),
    point = new Vector3(),
    up = new Vector3(),
    offset = new Vector3();

  function settle() {
    matrix = carried();
    for (const layer of rims)
      for (const node of layer) {
        node.position.copy(node.rest).applyMatrix4(matrix);
        node.velocity.set(0, 0, 0);
      }
  }
  function simulate() {
    for (const layer of rims) {
      for (const node of layer) {
        node.target.copy(node.rest).applyMatrix4(matrix);
        node.velocity.addScaledVector(offset.subVectors(node.target, node.position), 260 * step).multiplyScalar(1 - 9 * step);
        node.position.addScaledVector(node.velocity, step);
      }
      // Neighbours pull together, so the edge bends in waves rather than spikes.
      for (let i = 0; i < control; i++) {
        const node = layer[i],
          a = layer[(i + control - 1) % control],
          b = layer[(i + 1) % control];
        offset.subVectors(a.position, a.target).add(point.subVectors(b.position, b.target)).multiplyScalar(0.5);
        node.position.lerp(offset.add(node.target), 0.18);
        offset.subVectors(node.position, node.target).clampLength(0, 0.06);
        node.position.copy(node.target).add(offset);
        legs.push(node.position);
      }
    }
  }
  function write() {
    up.setFromMatrixColumn(matrix, 1).normalize();
    layers.forEach((layer, l) => {
      const nodes = rims[l];
      for (let c = 0; c <= columns; c++) {
        const u = c / columns,
          a = tau * u;
        const k = Math.floor(u * control) % control,
          f = u * control - Math.floor(u * control);
        rim.copy(nodes[k].position).lerp(nodes[(k + 1) % control].position, f);
        waist.copy(ring(a, layer.top, 0.094, 0.098)).applyMatrix4(matrix);
        const pleat = Math.cos((u * 30 + layer.phase) * tau);
        for (let r = 0; r <= rows; r++) {
          const t = r / rows;
          point.lerpVectors(waist, rim, t);
          // Arched out from the waist, with pleats opening towards the hem and a scalloped edge.
          point.addScaledVector(up, 0.022 * Math.sin(Math.PI * t) + 0.009 * t * pleat - (r === rows ? 0.005 * Math.abs(pleat) : 0));
          point.toArray(positions, 3 * (l * (columns + 1) * (rows + 1) + r * (columns + 1) + c));
        }
      }
    });
    geometry.attributes.position.needsUpdate = true;
    geometry.computeVertexNormals();
  }
  return {
    mesh,
    update(dt: number) {
      matrix = carried();
      legs.read();
      for (let t = 0; t < Math.min(dt, 0.08); t += step) simulate();
      write();
    },
    settle,
    dispose() {
      mesh.removeFromParent();
      geometry.dispose();
      material.dispose();
    },
  };
}

export function fringe(fox: Object3D) {
  const tiers = [
    { y: 0.364, rx: 0.103, rz: 0.108, length: 0.1, count: 62, offset: 0 },
    { y: 0.33, rx: 0.14, rz: 0.13, length: 0.12, count: 74, offset: 0.5 },
  ];
  const nodes = 5;
  const colours = [new Color(0x14939a), new Color(0x0d6a78), new Color(0xe6a94f)];
  const strands = tiers.flatMap((tier) =>
    Array.from({ length: tier.count }, (_, i) => {
      const angle = (tau * (i + tier.offset)) / tier.count;
      const rest = Array.from({ length: nodes }, (_, n) => {
        const t = n / (nodes - 1);
        const flare = 1 + 0.3 * Math.sin((t * Math.PI) / 2);
        return ring(angle, tier.y - tier.length * t, tier.rx * flare, tier.rz * flare);
      });
      return {
        rest,
        angle,
        length: tier.length / (nodes - 1),
        now: rest.map((p) => p.clone()),
        before: rest.map((p) => p.clone()),
        colour: colours[i % 6 === 0 ? 2 : i % 2],
      };
    }),
  );
  // The top tier sits on a short skirt band, so no fur shows between the strands.
  const band = { columns: 96, rows: 4 };
  const bandStart = strands.length * nodes * 2;
  const total = bandStart + (band.columns + 1) * (band.rows + 1);
  const positions = new Float32Array(total * 3),
    colour = new Float32Array(total * 3),
    faces: number[] = [];
  strands.forEach((strand, s) => {
    for (let n = 0; n < nodes; n++) {
      const i = (s * nodes + n) * 2;
      const shade = strand.colour.clone();
      if (n === nodes - 1) shade.lerp(colours[2], 0.8);
      shade.toArray(colour, 3 * i);
      shade.toArray(colour, 3 * i + 3);
      if (n) faces.push(i - 2, i - 1, i, i, i - 1, i + 1);
    }
  });
  for (let r = 0; r <= band.rows; r++)
    for (let c = 0; c <= band.columns; c++) {
      const i = bandStart + r * (band.columns + 1) + c;
      colours[r === 0 || r === band.rows ? 2 : 1].toArray(colour, 3 * i);
      if (r && c) faces.push(i - band.columns - 2, i - 1, i - band.columns - 1, i - 1, i, i - band.columns - 1);
    }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('color', new BufferAttribute(colour, 3));
  geometry.setIndex(faces);
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.36, side: DoubleSide });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;

  const carried = anchor(fox);
  const legs = legColliders(fox);
  let matrix = carried();
  const target = new Vector3(),
    moved = new Vector3(),
    side = new Vector3(),
    gravity = new Vector3(0, -5.5 * step * step, 0);

  function settle() {
    matrix = carried();
    for (const strand of strands)
      strand.rest.forEach((p, n) => {
        strand.now[n].copy(p).applyMatrix4(matrix);
        strand.before[n].copy(strand.now[n]);
      });
  }
  function simulate() {
    for (const strand of strands) {
      const { now, before, rest } = strand;
      now[0].copy(rest[0]).applyMatrix4(matrix);
      for (let n = 1; n < nodes; n++) {
        moved.subVectors(now[n], before[n]).multiplyScalar(0.94);
        before[n].copy(now[n]);
        now[n].add(moved).add(gravity);
        // A weak memory of the cut keeps the silhouette.
        target.copy(rest[n]).applyMatrix4(matrix);
        now[n].lerp(target, 0.016);
      }
      for (let n = 1; n < nodes; n++) {
        side.subVectors(now[n], now[n - 1]).setLength(strand.length);
        now[n].copy(now[n - 1]).add(side);
        legs.push(now[n]);
      }
    }
  }
  function write() {
    strands.forEach((strand, s) => {
      side.set(Math.cos(strand.angle), 0, -Math.sin(strand.angle)).transformDirection(matrix).multiplyScalar(0.0034);
      strand.now.forEach((p, n) => {
        const i = (s * nodes + n) * 6;
        positions[i] = p.x - side.x;
        positions[i + 1] = p.y - side.y;
        positions[i + 2] = p.z - side.z;
        positions[i + 3] = p.x + side.x;
        positions[i + 4] = p.y + side.y;
        positions[i + 5] = p.z + side.z;
      });
    });
    for (let r = 0; r <= band.rows; r++)
      for (let c = 0; c <= band.columns; c++) {
        const t = r / band.rows,
          a = (tau * c) / band.columns;
        ring(a, 0.372 - 0.05 * t, 0.1 + 0.034 * t, 0.106 + 0.02 * t).applyMatrix4(matrix).toArray(positions, 3 * (bandStart + r * (band.columns + 1) + c));
      }
    geometry.attributes.position.needsUpdate = true;
    geometry.computeVertexNormals();
  }
  return {
    mesh,
    update(dt: number) {
      matrix = carried();
      legs.read();
      for (let t = 0; t < Math.min(dt, 0.08); t += step) simulate();
      write();
    },
    settle,
    dispose() {
      mesh.removeFromParent();
      geometry.dispose();
      material.dispose();
    },
  };
}
