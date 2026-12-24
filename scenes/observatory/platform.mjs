import {
  BufferGeometry,
  CircleGeometry,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Float32BufferAttribute,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Scene,
  Vector3,
} from 'three';
import { glow, surface, texture } from './textures.mjs';

const brass = 15378007;
const navy = 1647431;
const wood = 7419716;
const vector = (x, y, z) => new Vector3(x, y, z);

export function createPlatform(sophia) {
  const platform = new Scene();
  platform.add(sophia.scene);

  function rod(from, to, radius, color, topRadius = radius, roughness = 0.42) {
    const axis = to.clone().sub(from);
    const mesh = new Mesh(
      new CylinderGeometry(topRadius, radius, axis.length(), 48),
      new MeshStandardMaterial({ color, metalness: color === brass ? 0.38 : 0.14, roughness }),
    );
    mesh.position.lerpVectors(from, to, 0.5);
    mesh.quaternion.setFromUnitVectors(vector(0, 1, 0), axis.normalize());
    platform.add(mesh);
  }

  function column(x, y, z, height, radius, color, topRadius = radius) {
    rod(vector(x, y, z), vector(x, y + height, z), radius, color, topRadius);
  }

  // Stool legs and seat.
  for (const side of [-1, 1]) {
    for (const depth of [-1, 1]) {
      const x = -0.096 + side * 0.079;
      const z = 0.16 + depth * 0.08;
      rod(vector(x + side * 0.035, 0, z + depth * 0.036), vector(x, 0.263, z), 0.014, wood, 0.021);
      column(x + side * 0.034, 0.004, z + depth * 0.035, 0.023, 0.016, brass);
    }
  }
  column(-0.096, 0.24, 0.16, 0.04, 0.119, wood);
  column(-0.096, 0.268, 0.16, 0.012, 0.122, brass);
  column(-0.096, 0.28, 0.16, 0.022, 0.119, 10171468, 0.107);

  const eyepiece = vector(-0.176, 0.713, 0.245);
  const opticalAxis = vector(0, 0.46, 1).normalize();
  const alongTelescope = (distance) => eyepiece.clone().addScaledVector(opticalAxis, distance);
  function barrel(start, end, radius, color, topRadius) {
    rod(alongTelescope(start), alongTelescope(end), radius, color, topRadius, 0.28);
  }

  barrel(0, 0.042, 0.028, navy);
  barrel(0.026, 0.2, 0.022, brass);
  barrel(0.108, 0.4, 0.043, navy, 0.059);
  barrel(0.39, 0.53, 0.07, 3299728, 0.08);
  for (const [start, end, radius] of [
    [0.01, 0.02, 0.03],
    [0.074, 0.09, 0.029],
    [0.098, 0.126, 0.047],
    [0.163, 0.17, 0.048],
    [0.34, 0.35, 0.06],
    [0.38, 0.403, 0.072],
    [0.48, 0.49, 0.081],
    [0.51, 0.535, 0.086],
  ])
    barrel(start, end, radius, brass);
  barrel(0.534, 0.54, 0.073, 7986431);

  const pivot = alongTelescope(0.315);
  const tripod = pivot.clone().add(vector(0, -0.128, 0));
  rod(tripod, pivot, 0.022, brass);
  rod(pivot.clone().add(vector(-0.07, 0, 0)), pivot.clone().add(vector(0.07, 0, 0)), 0.034, brass);
  rod(pivot.clone().add(vector(-0.08, 0, 0)), pivot.clone().add(vector(-0.069, 0, 0)), 0.021, navy);
  column(tripod.x, tripod.y - 0.04, tripod.z, 0.059, 0.052, navy);
  for (let leg = 0; leg < 3; leg++) {
    const angle = (2 * Math.PI * leg) / 3 + 0.83;
    const foot = vector(tripod.x + 0.215 * Math.cos(angle), 0, tripod.z + 0.215 * Math.sin(angle));
    const alongLeg = (distance) => foot.clone().lerp(tripod, distance);
    rod(foot, tripod, 0.012, wood, 0.019);
    for (const band of [0, 0.28, 0.9]) rod(alongLeg(band), alongLeg(band + 0.045), 0.016 + 0.005 * band, brass);
  }

  platform.add(new HemisphereLight(16772607, 13020159, 1.67));
  const key = new DirectionalLight(16772037, 2);
  key.position.set(-2, 3, 4);
  const rim = new DirectionalLight(9875199, 2.5);
  rim.position.set(2, 3, -2);
  platform.add(key, rim);

  addSkirt(platform);
  const fingers = sophia.bone('RightHandIndex3').getWorldPosition(vector(0, 0, 0));
  rod(tripod.clone().add(vector(-0.045, 0, 0)), fingers, 0.009, brass);
  rod(
    fingers.clone().add(vector(0, -0.035, -0.018)),
    fingers.clone().add(vector(0, 0.035, 0.018)),
    0.016,
    navy,
  );

  const notebook = createNotebook();
  notebook.position.set(-0.185, 0.412, 0.3);
  // Tipped towards the opening view, or a flat book would be seen edge on.
  notebook.lookAt(-0.9, 0.95, 0.5);
  notebook.visible = false;
  platform.add(notebook);

  const deck = vector(-0.104, 0, 0.3);
  column(deck.x, -0.094, deck.z, 0.013, 0.66, brass, 0.68);
  column(deck.x, -0.081, deck.z, 0.067, 0.68, 1514041, 0.714);
  column(deck.x, -0.014, deck.z, 0.013, 0.714, brass);
  const dial = new Mesh(new CircleGeometry(0.712, 128), new MeshBasicMaterial({ map: makeDial() }));
  dial.rotation.x = -Math.PI / 2;
  dial.position.copy(deck);
  platform.add(dial);

  for (const [x, z, radius] of [
    [-0.096, 0.16, 0.24],
    [-0.176, 0.52, 0.23],
    [-0.04, -0.16, 0.22],
  ]) {
    const shade = surface(128);
    glow(shade, 64, 64, 64, '#050315ef');
    const shadow = new Mesh(
      new PlaneGeometry(2 * radius, 2 * radius),
      new MeshBasicMaterial({ map: texture(shade), transparent: true, depthWrite: false }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(x, 0.001, z);
    platform.add(shadow);
  }
  return { platform, alongTelescope, notebook };
}

// An open field notebook, with the night's observations.
function createNotebook() {
  const page = surface(256);
  page.fillStyle = '#f6ead0';
  page.fillRect(0, 0, 256, 256);
  page.strokeStyle = '#4a4070';
  page.lineWidth = 5;
  for (let line = 40; line < 236; line += 26) {
    page.beginPath();
    for (let x = 18; x < 112; x += 6) page.lineTo(x, line + 3 * Math.sin(x * 0.7 + line));
    page.stroke();
  }
  // A sketch of the Moon on the facing page.
  page.beginPath();
  page.arc(190, 100, 44, 0, Math.PI * 2);
  page.stroke();
  for (const [x, y, r] of [[176, 86, 11], [205, 116, 7], [196, 78, 5]]) {
    page.beginPath();
    page.arc(x, y, r, 0, Math.PI * 2);
    page.stroke();
  }
  page.fillStyle = '#c69758';
  page.fillRect(126, 0, 4, 256);

  const book = new Mesh(new PlaneGeometry(0.15, 0.1), new MeshStandardMaterial({ map: texture(page), side: DoubleSide, roughness: 0.85 }));
  const cover = new Mesh(new PlaneGeometry(0.162, 0.112), new MeshStandardMaterial({ color: 0x8a2438, side: DoubleSide }));
  cover.position.z = -0.003;
  book.add(cover);
  return book;
}

function addSkirt(platform) {
  // Rings of the seated skirt: elevation, x radius, z radius, z center.
  const rings = [
    [0.408, 0.071, 0.068, 0.167],
    [0.399, 0.098, 0.14, 0.21],
    [0.389, 0.118, 0.165, 0.219],
    [0.356, 0.135, 0.186, 0.22],
    [0.295, 0.14, 0.183, 0.222],
    [0.249, 0.141, 0.18, 0.221],
    [0.233, 0.143, 0.18, 0.22],
    [0.225, 0.144, 0.181, 0.22],
    [0.211, 0.146, 0.18, 0.22],
    [0.201, 0.145, 0.18, 0.22],
  ];
  for (const [start, end, color] of [
    [0, 5, 16772571],
    [5, 6, 9706551],
    [6, 7, brass],
    [7, 8, 9706551],
    [8, 9, brass],
  ]) {
    const positions = [];
    const indices = [];
    for (let ring = start; ring <= end; ring++) {
      const [height, radiusX, radiusZ, centerZ] = rings[ring];
      for (let segment = 0; segment <= 128; segment++) {
        const angle = (2 * Math.PI * segment) / 128;
        const pleat = 1 + 0.035 * Math.sin(angle * 14) * Math.min(1, ring / 4);
        const vertex = positions.length / 3;
        positions.push(
          -0.096 + radiusX * Math.sin(angle) * pleat,
          height + Math.cos(angle * 7) * ring * 9e-4,
          centerZ + radiusZ * Math.cos(angle) * pleat,
        );
        if (segment && ring > start)
          indices.push(vertex - 130, vertex - 1, vertex, vertex - 130, vertex, vertex - 129);
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    platform.add(new Mesh(geometry, new MeshStandardMaterial({ color, side: DoubleSide })));
  }
}

function makeDial() {
  const dial = surface(1024);
  dial.fillStyle = '#202048';
  dial.fillRect(0, 0, 1024, 1024);
  dial.translate(512, 512);
  for (const radius of [499, 461, 448, 405, 238, 229, 88]) {
    dial.strokeStyle = '#c69758';
    dial.lineWidth = radius === 448 ? 5 : 1.6;
    dial.beginPath();
    dial.arc(0, 0, radius, 0, Math.PI * 2);
    dial.stroke();
  }
  dial.fillStyle = '#fcd595';
  for (let degree = 0; degree < 360; degree++) {
    dial.rotate(Math.PI / 180);
    dial.fillRect(-1, 463, 2, degree % 5 ? 10 : degree % 10 ? 18 : 30);
  }
  for (let ray = 0; ray < 16; ray++) {
    dial.rotate(Math.PI / 8);
    dial.beginPath();
    dial.moveTo(-33, 58);
    dial.lineTo(0, ray % 2 ? 172 : ray % 4 ? 295 : 365);
    dial.lineTo(33, 58);
    dial.fillStyle = ray % 2 ? '#705676' : '#ae8055';
    dial.fill();
  }
  return texture(dial);
}
