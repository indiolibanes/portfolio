import {
  BufferGeometry,
  Float32BufferAttribute,
  Mesh,
  MeshStandardMaterial,
  DoubleSide,
  SphereGeometry,
  Group,
  OctahedronGeometry,
  type Object3D,
} from 'three';

// Elliptical cross sections fitted in Sophia v1.4's bind space.
// [height, half width, depth, forward offset]. Attach before the first pose.
type Ring = [number, number, number, number];
export function dressSophia(fox: Object3D) {
  const coat = new Group();
  const indigo = 0x303776,
    gold = 0xf8bf58,
    red = 0xb32b41;
  function panel(rows: Ring[], color: number, pleat = 0) {
    const vertices: number[] = [],
      indices: number[] = [];
    const count = 96;
    rows.forEach(([y, w, d, z], i) => {
      for (let n = 0; n < count; n++) {
        const a = (n * Math.PI * 2) / count;
        const fold = 1 + pleat * Math.cos(12 * a) * Math.max(0, (0.41 - y) / 0.2);
        vertices.push(-0.175 + w * Math.sin(a) * fold, y, z + d * Math.cos(a) * fold);
        if (!i) continue;
        const k = (i - 1) * count + n,
          l = (i - 1) * count + ((n + 1) % count);
        indices.push(k, l, k + count, k + count, l, l + count);
      }
    });
    const shape = new BufferGeometry();
    shape.setAttribute('position', new Float32BufferAttribute(vertices, 3));
    shape.setIndex(indices);
    shape.computeVertexNormals();
    coat.add(new Mesh(shape, new MeshStandardMaterial({ color, side: DoubleSide, roughness: 0.68 })));
  }
  panel(
    [
      [0.205, 0.208, 0.166, 0.135],
      [0.25, 0.199, 0.155, 0.135],
      [0.325, 0.168, 0.131, 0.136],
      [0.39, 0.122, 0.111, 0.147],
      [0.422, 0.106, 0.111, 0.166],
      [0.49, 0.115, 0.118, 0.168],
      [0.54, 0.105, 0.11, 0.158],
      [0.565, 0.087, 0.084, 0.15],
    ],
    indigo,
    0.045,
  );
  panel(
    [
      [0.203, 0.21, 0.168, 0.135],
      [0.216, 0.208, 0.166, 0.135],
    ],
    gold,
    0.045,
  );
  panel(
    [
      [0.23, 0.206, 0.164, 0.135],
      [0.235, 0.205, 0.163, 0.135],
    ],
    gold,
    0.045,
  );
  panel(
    [
      [0.383, 0.132, 0.118, 0.147],
      [0.407, 0.12, 0.116, 0.159],
      [0.418, 0.114, 0.115, 0.164],
    ],
    red,
  );
  panel(
    [
      [0.415, 0.115, 0.117, 0.164],
      [0.423, 0.112, 0.116, 0.166],
    ],
    gold,
  );
  panel(
    [
      [0.506, 0.113, 0.12, 0.163],
      [0.535, 0.138, 0.127, 0.15],
      [0.559, 0.114, 0.115, 0.15],
      [0.579, 0.085, 0.092, 0.15],
    ],
    red,
  );
  panel(
    [
      [0.504, 0.116, 0.122, 0.163],
      [0.513, 0.121, 0.125, 0.16],
    ],
    gold,
  );
  function jewel(y: number, z: number, r: number) {
    const pin = new Mesh(
      new SphereGeometry(r, 16, 12),
      new MeshStandardMaterial({ color: gold, metalness: 0.18, roughness: 0.35 }),
    );
    pin.position.set(-0.175, y, z);
    pin.scale.z = 0.55;
    coat.add(pin);
  }
  // Faceted clasp and a small repeating star motif above the pleated hem.
  function star(x: number, y: number, z: number, r: number, rotation: number) {
    const gem = new Mesh(
      new OctahedronGeometry(r),
      new MeshStandardMaterial({ color: gold, roughness: 0.4 }),
    );
    gem.position.set(x, y, z);
    gem.scale.set(0.68, 1, 0.38);
    gem.rotation.y = rotation;
    coat.add(gem);
  }
  star(-0.175, 0.527, 0.29, 0.033, 0);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    star(-0.175 + 0.204 * Math.sin(a), 0.27, 0.135 + 0.158 * Math.cos(a), 0.014, a);
  }
  jewel(0.475, 0.286, 0.009);
  jewel(0.446, 0.283, 0.009);
  jewel(0.4, 0.273, 0.015);
  fox.getObjectByName('mixamorigSpine2')!.attach(coat);
  return () =>
    coat.traverse((obj) => {
      if (obj instanceof Mesh) {
        obj.geometry.dispose();
        obj.material.dispose();
      }
    });
}
