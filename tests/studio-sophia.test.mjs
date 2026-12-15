import { studioCamera } from '../src/scripts/studio-camera.ts';
import { jazzSteps } from '../src/scripts/studio-steps.ts';
import { AnimationMixer, Box3, Matrix4, OrthographicCamera, Vector3 } from 'three';
import { dressSophia } from '../src/scripts/studio-costume.ts';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import test from 'node:test';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ConvexHull } from 'three/addons/math/ConvexHull.js';
import { fitFlightWave } from '../scenes/passage/wave.mjs';

test('Studio Sophia retains weighted joints and usable expressions after export', async () => {
  const base = new URL('../public/assets/characters/sophia/studio/', import.meta.url);
  const packed = readFileSync(new URL('sophia-v14.glb.gz', base));
  const bytes = gunzipSync(packed);
  const json = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)));
  assert.equal(json.images[0].uri, 'sophia-v14.jpg');
  const texture = readFileSync(new URL(json.images[0].uri, base));
  assert.ok(texture.length + packed.length < 2 * 1024 * 1024);
  assert.equal(json.skins[0].joints.length, 90);
  // Decode geometry through the actual runtime loader without browser image APIs.
  const loader = new GLTFLoader();
  loader.register((parser) => ({
    name: 'skipImageDecode',
    loadTexture: async () => null,
  }));
  const { scene } = await loader.parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    '',
  );
  const weighted = new Set();
  const moving = new Set();
  scene.traverse((mesh) => {
    if (!mesh.isSkinnedMesh) return;
    const { skinIndex, skinWeight } = mesh.geometry.attributes;
    for (let i = 0; i < skinWeight.count; i++)
      for (let j = 0; j < 4; j++) {
        if (skinWeight.getComponent(i, j) > 0)
          weighted.add(mesh.skeleton.bones[skinIndex.getComponent(i, j)].name);
      }
    for (const [name, i] of Object.entries(mesh.morphTargetDictionary)) {
      if (mesh.geometry.morphAttributes.position[i].array.some((v) => v !== 0)) moving.add(name);
    }
  });
  assert.deepEqual(moving, new Set(['Smile', 'BrowRaise', 'Blink_Both', 'Wind_Chest_6mm']));
  for (const joint of [
    'mixamorigHead',
    'mixamorigNeck',
    'mixamorigSpine2',
    ...['L', 'R'].flatMap((side) => ['POC_Eye_' + side, 'POC_EarBase_' + side]),
    ...Array.from({ length: 6 }, (_, i) => 'POC_Tail_0' + (i + 1)),
  ]) {
    assert.ok(weighted.has(joint), joint);
  }

  const poster = readFileSync(new URL('sophia-jazz.webp', base));
  assert.equal(poster.toString('ascii', 8, 12), 'WEBP');
  assert.ok(poster.length < 150 * 1024);
  scene.updateMatrixWorld(true);
  const costume = dressSophia(scene);
  let hiddenStars = 0;
  scene.traverse((node) => {
    if (node.material?.name === 'Sophia_ForeheadStar_Glow' && !node.visible) hiddenStars++;
  });
  assert.equal(hiddenStars, 1);
  for (const [outfit, moonwalk] of [['Jazz', false], ['Moonwalk', true]]) {
    costume.select(moonwalk);
    let triangles = 0;
    let batches = 0;
    scene.traverseVisible((node) => {
      if (!node.isMesh || node.isSkinnedMesh) return;
      assert.ok(node.geometry.attributes.position.array.every(Number.isFinite));
      triangles += node.geometry.index.count / 3;
      batches++;
    });
    assert.ok(batches <= 16 && triangles >= 18000 && triangles < 45000,
      outfit + ': ' + batches + ' batches and ' + triangles + ' triangles');
  }
  const head = scene.getObjectByName('mixamorigHead');
  const jewel = head.children.find((child) => child.isGroup);
  assert.ok(jewel?.children[0].isMesh);

  costume.dispose();
  assert.equal(jewel.parent, null);
  const steps = jazzSteps(scene);
  const feet = ['Left', 'Right'].map((side) => scene.getObjectByName('mixamorig' + side + 'Foot'));
  const rest = feet.map((foot) => foot.getWorldPosition(new Vector3()));
  const position = (i) => feet[i].getWorldPosition(new Vector3());
  for (let i = 0; i < 8; i++) {
    const support = [1, 0, 0, 1, 0, 1, 1, 0][i];
    steps(i / 8);
    const planted = position(support);
    steps((i + 0.5) / 8);
    assert.ok(position(support).distanceTo(planted) < 0.005);
    assert.ok(position(1 - support).y > rest[1 - support].y + 0.035);
    if (i === 1 || i === 5) assert.ok(Math.abs(scene.position.x) > 0.07);
  }
  steps(1);
  const restTurn = scene.quaternion.clone();
  for (let i = 0; i < 8; i++) {
    const phase = 0.14 + 0.72 * (((i % 4) + 0.5) / 4);
    steps((Math.floor(i / 4) + phase) / 2, true);
    const support = i % 2;
    assert.ok(position(support).y > position(1 - support).y + 0.025, 'heel lift');
    assert.ok(Math.abs(position(1 - support).y - rest[1 - support].y) < 0.004, 'sliding sole');
    assert.ok(scene.quaternion.angleTo(restTurn) > 1.2);
  }
  steps(0.5, true);
  // The glide is centred on her mark: it starts to the left and ends to the right, so the tail stays in frame.
  assert.ok(position(0).x > rest[0].x + 0.08);
  steps(0.08, true);
  assert.ok(scene.position.x < -0.1);
  steps(1, true);
  assert.ok(scene.quaternion.angleTo(restTurn) < 1e-6);
  feet.forEach((_, i) => assert.ok(position(i).distanceTo(rest[i]) < 1e-6));

  // Fluidity at 60 fps: the body keeps gliding between steps and no foot jumps from one frame to the next.
  const frames = 360;
  const samples = [];
  for (let k = 0; k <= frames; k++) {
    const state = steps(k / frames, true);
    samples.push({ body: scene.position.x, feet: feet.map((_, i) => position(i).clone()), state });
  }
  const cruise = (4 * 0.067) / ((4 - 0.6) * 0.54) / 60;
  for (let k = Math.ceil(0.17 * frames); k < Math.floor(0.33 * frames); k++) {
    const speed = Math.abs(samples[k + 1].body - samples[k].body);
    assert.ok(Math.abs(speed - cruise) < 0.12 * cruise, 'body speed at frame ' + k + ': ' + speed + ' vs ' + cruise);
  }
  const worst = { speed: [0, 0], jerk: [0, 0], speedAt: [0, 0], jerkAt: [0, 0] };
  for (let k = 1; k < frames; k++) {
    feet.forEach((_, i) => {
      const before = samples[k].feet[i].clone().sub(samples[k - 1].feet[i]);
      const after = samples[k + 1].feet[i].clone().sub(samples[k].feet[i]);
      const jerk = after.clone().sub(before).length();
      if (after.length() > worst.speed[i]) [worst.speed[i], worst.speedAt[i]] = [after.length(), k];
      if (jerk > worst.jerk[i]) [worst.jerk[i], worst.jerkAt[i]] = [jerk, k];
    });
    assert.ok(Math.abs(samples[k].state.arms) <= 1 && Math.abs(samples[k].state.turn) <= 1.31 + 1e-9);
  }
  const report = JSON.stringify(worst);
  assert.ok(Math.max(...worst.speed) < 0.02, 'a foot moves too fast in one frame ' + report);
  assert.ok(Math.max(...worst.jerk) < 0.005, 'a foot jerks between frames ' + report);
  // The arms swing against the steps: opposite extremes on neighbouring beats.
  assert.ok(Math.sign(samples[Math.round(0.16 * frames)].state.arms) !== Math.sign(samples[Math.round(0.25 * frames)].state.arms));
});

test('The Studio path wave keeps both suit arms clear of the astronaut visor', async () => {
  const packed = readFileSync(new URL('../public/passage/astronaut-flight-v1.glb.gz', import.meta.url));
  const bytes = gunzipSync(packed);
  const loader = new GLTFLoader();
  loader.register(() => ({ name: 'skipImageDecode', loadTexture: async () => null }));
  const { scene, animations: [clip] } = await loader.parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '',
  );
  fitFlightWave(scene, clip);

  const dome = scene.getObjectByName('Helmet_Glass');
  const positions = dome.geometry.attributes.position;
  const points = Array.from({ length: positions.count }, (_, i) => new Vector3().fromBufferAttribute(positions, i));
  const hull = new ConvexHull().setFromPoints(points);
  const margin = 0.004;
  const { min, max } = new Box3().setFromPoints(points).expandByScalar(margin);
  const arms = ['L', 'R'].flatMap((side) =>
    ['UpperArm', 'Elbow', 'Forearm', 'Wrist', 'Glove'].map((part) => {
      const mesh = scene.getObjectByName('Suit_' + part + '_' + side);
      const points = Array.from({ length: mesh.geometry.attributes.position.count }, () => new Vector3());
      return { mesh, points };
    }),
  );
  // The visor is rigidly skinned to the head. Bring each posed suit triangle
  // into the visor's bind space so that one hull serves the full loop.
  const head = dome.geometry.attributes.skinIndex.getX(0);
  const toDome = new Matrix4();
  const meshToDome = new Matrix4();
  const mixer = new AnimationMixer(scene);
  mixer.clipAction(clip).play();
  for (let frame = 0; frame <= clip.duration * 60; frame++) {
    mixer.setTime(frame / 60);
    scene.updateMatrixWorld(true);
    toDome.copy(dome.matrixWorld)
      .multiply(dome.bindMatrixInverse)
      .multiply(dome.skeleton.bones[head].matrixWorld)
      .multiply(dome.skeleton.boneInverses[head])
      .multiply(dome.bindMatrix)
      .invert();
    for (const { mesh, points } of arms) {
      meshToDome.multiplyMatrices(toDome, mesh.matrixWorld);
      points.forEach((point, i) => mesh.getVertexPosition(i, point).applyMatrix4(meshToDome));
      const indices = mesh.geometry.index.array;
      for (let i = 0; i < indices.length; i += 3) {
        const a = points[indices[i]], b = points[indices[i + 1]], c = points[indices[i + 2]];
        if (
          Math.max(a.x, b.x, c.x) < min.x || Math.min(a.x, b.x, c.x) > max.x ||
          Math.max(a.y, b.y, c.y) < min.y || Math.min(a.y, b.y, c.y) > max.y ||
          Math.max(a.z, b.z, c.z) < min.z || Math.min(a.z, b.z, c.z) > max.z
        ) continue;
        assert.ok(hull.faces.some((face) =>
          face.distanceToPoint(a) > margin && face.distanceToPoint(b) > margin && face.distanceToPoint(c) > margin),
        mesh.name + ' near the visor at frame ' + frame);
      }
    }
  }
});

test('Studio camera crosses the poles continuously and returns after a full diagonal turn', () => {
  const canvas = Object.assign(new EventTarget(), {
    clientWidth: 560,
    clientHeight: 520,
    setPointerCapture() {},
    focus() {},
  });
  const host = { querySelector: () => canvas };
  const camera = new OrthographicCamera(-0.7, 0.7, 0.65, -0.65, 0.1, 10);
  const events = new AbortController();
  studioCamera(host, camera, () => {}, events.signal);
  const drag = (name, x, y) =>
    canvas.dispatchEvent(
      Object.assign(new Event(name), {
        button: 0,
        pointerId: 1,
        clientX: x,
        clientY: y,
      }),
    );
  for (const dx of [0, 14]) {
    drag('pointerdown', 0, 0);
    for (let i = 1; i <= 40; i++) {
      const previous = camera.quaternion.clone();
      drag('pointermove', dx * i, 13 * i);
      assert.ok(camera.quaternion.angleTo(previous) < 0.25);
      if (i === 10) assert.ok(camera.position.y > 3);
      if (i === 30) assert.ok(camera.position.y < -2);
    }
    assert.ok(camera.quaternion.angleTo(new OrthographicCamera().quaternion) < 1e-6);
    drag('pointerup', dx * 40, 520);
  }
  events.abort();
});
