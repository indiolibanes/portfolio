import { studioCamera } from '../src/scripts/studio-camera.ts';
import { createRig, onBall } from '../src/scripts/studio-rig.ts';
import { acts, curtain, showAt, standing } from '../src/scripts/studio-choreography.ts';
import { tutu, fringe } from '../src/scripts/studio-cloth.ts';
import { AnimationMixer, Box3, Matrix4, OrthographicCamera, Vector3 } from 'three';
import { dressSophia } from '../src/scripts/studio-wardrobe.ts';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import test from 'node:test';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ConvexHull } from 'three/addons/math/ConvexHull.js';
import { fitFlightWave } from '../scenes/passage/wave.mjs';
import { flightGestures, gestureAt, gestureSeconds } from '../scenes/passage/gestures.mjs';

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

  const poster = readFileSync(new URL('sophia-ballet.webp', base));
  assert.equal(poster.toString('ascii', 8, 12), 'WEBP');
  assert.ok(poster.length < 150 * 1024);
});

async function loadSophia() {
  const bytes = gunzipSync(readFileSync(new URL('../public/assets/characters/sophia/studio/sophia-v14.glb.gz', import.meta.url)));
  const loader = new GLTFLoader();
  loader.register(() => ({ name: 'skipImageDecode', loadTexture: async () => null }));
  const { scene } = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
  scene.updateMatrixWorld(true);
  return scene;
}
const still = { ear: 0, tailLag: 0, tailLift: 0, time: 0 };

test('each act has its own costume, cut from her body and bound to her skeleton', async () => {
  const scene = await loadSophia();
  const rig = createRig(scene);
  const costume = dressSophia(scene);
  let hiddenStars = 0;
  scene.traverse((node) => {
    if (node.material?.name === 'Sophia_ForeheadStar_Glow' && !node.visible) hiddenStars++;
  });
  assert.equal(hiddenStars, 1);
  const names = acts.map((act) => act.name);
  assert.deepEqual(names, ['ballet', 'jazz', 'moonwalk']);
  for (const name of names) {
    costume.select(name);
    let triangles = 0;
    let batches = 0;
    for (const piece of costume.outfits[name]) {
      piece.traverse((node) => {
        if (!node.isMesh) return;
        assert.ok(node.geometry.attributes.position.array.every(Number.isFinite));
        triangles += node.geometry.index.count / 3;
        batches++;
      });
    }
    assert.ok(batches <= 16 && triangles > 4000 && triangles < 45000, name + ': ' + batches + ' batches and ' + triangles + ' triangles');
    for (const other of names) for (const piece of costume.outfits[other]) assert.equal(piece.visible, other === name);
  }

  // A garment follows the limb it covers: lifting a hand moves the jacket sleeve with it.
  const jacket = costume.outfits.moonwalk.find((piece) => piece.name === 'jacket');
  const corner = new Vector3();
  const positions = () => Array.from({ length: jacket.geometry.attributes.position.count }, (_, i) => jacket.getVertexPosition(i, corner).clone());
  rig.apply(standing, still);
  const before = positions();
  rig.apply({ ...standing, rao: 0.8, rau: 0.6, raf: 0.2 }, still);
  const moved = positions().filter((p, i) => p.distanceTo(before[i]) > 0.08).length;
  assert.ok(moved > 40, 'sleeve vertices moved: ' + moved);

  const head = scene.getObjectByName('mixamorigHead');
  assert.ok(head.children.filter((child) => child.isGroup).length >= 3, 'tiara, feather and fedora are worn on the head');
  costume.dispose();
  assert.equal(head.children.filter((child) => child.isGroup).length, 0);
});

test('every act starts and ends standing, stays on the floor and never jumps between frames', async () => {
  const scene = await loadSophia();
  const rig = createRig(scene);
  const feet = ['Left', 'Right'].map((side) => scene.getObjectByName('mixamorig' + side + 'Foot'));
  const hands = ['Left', 'Right'].map((side) => scene.getObjectByName('mixamorig' + side + 'Hand'));
  const world = (node) => node.getWorldPosition(new Vector3());
  rig.apply(standing, still);
  const floor = feet.map((foot) => world(foot).y);
  for (const act of acts) {
    for (const t of [0, act.length]) {
      for (const [channel, value] of Object.entries(act.pose(t))) {
        assert.ok(Math.abs(value - standing[channel]) < 1e-6 || (channel === 'yaw' && Math.abs(Math.sin(value / 2)) < 1e-6),
          act.name + ' does not stand at ' + t + ': ' + channel + ' ' + value);
      }
    }
    let previous;
    for (let frame = 0; frame <= Math.round(act.length * 60); frame++) {
      const pose = act.pose(frame / 60);
      assert.ok(Object.values(pose).every(Number.isFinite));
      rig.apply(pose, still);
      const now = [...feet, ...hands].map(world);
      feet.forEach((_, i) => assert.ok(now[i].y > floor[i] - 0.008, act.name + ' foot under the floor at ' + (frame / 60).toFixed(2) + ' ' + (floor[i] - now[i].y)));
      if (previous) {
        now.forEach((p, i) => assert.ok(p.distanceTo(previous[i]) < 0.075,
          act.name + ' jumps at ' + (frame / 60).toFixed(2) + ' limb ' + i + ': ' + p.distanceTo(previous[i])));
      }
      previous = now;
    }
  }
});

test('the ballet rises onto the toes, turns twice and takes to the air', async () => {
  const scene = await loadSophia();
  const rig = createRig(scene);
  const left = scene.getObjectByName('mixamorigLeftFoot');
  const toe = scene.getObjectByName('mixamorigLeftToeBase');
  const world = (node) => node.getWorldPosition(new Vector3());
  rig.apply(standing, still);
  const rest = { foot: world(left), toe: world(toe) };
  const [ballet] = acts;
  rig.apply(ballet.pose(3.5), still);
  assert.ok(world(left).y > rest.foot.y + 0.032, 'heel raised in relevé');
  assert.ok(Math.abs(world(toe).y - rest.toe.y) < 0.012, 'toes stay down in relevé');
  assert.ok(onBall(0.95).dy > 0.04);
  let turned = 0;
  let previous = ballet.pose(6.4).yaw;
  for (let t = 6.4; t <= 8.6; t += 1 / 60) {
    const yaw = ballet.pose(t).yaw;
    turned += Math.atan2(Math.sin(yaw - previous), Math.cos(yaw - previous));
    previous = yaw;
  }
  assert.ok(Math.abs(turned - 4 * Math.PI) < 0.05, 'pirouette turn ' + turned);
  for (const t of [11.52, 12.07, 12.62]) assert.ok(ballet.pose(t).y > 0.07, 'sauté at ' + t);
});

test('the moonwalk keeps the supporting toe planted while the other sole slides', async () => {
  const scene = await loadSophia();
  const rig = createRig(scene);
  const toes = ['Left', 'Right'].map((side) => scene.getObjectByName('mixamorig' + side + 'ToeBase'));
  const moonwalk = acts[2];
  // Phases 0.3 to 0.7 of each beat are free of the hand-over between feet.
  for (const phrase of [0, 1]) {
    for (let beat = 0; beat < 4; beat++) {
      const at = (f) => {
        const bar = (phrase + 0.14 + 0.72 * ((beat + f) / 4)) / 2;
        rig.apply(moonwalk.pose(1.7 + bar * 6.2), still);
        return toes.map((toe) => toe.getWorldPosition(new Vector3()));
      };
      const start = at(0.3),
        end = at(0.7);
      const support = beat % 2;
      assert.ok(start[support].distanceTo(end[support]) < 0.012, 'support toe moved ' + start[support].distanceTo(end[support]));
      assert.ok(start[1 - support].distanceTo(end[1 - support]) > 0.02, 'sliding sole did not slide');
    }
  }
});

test('the curtain is shut whenever the costume changes, and the acts repeat in order', () => {
  let act = 'ballet';
  const order = [act];
  for (let t = 0; t < 90; t += 1 / 60) {
    const show = showAt(t);
    if (show.act.name === act) continue;
    assert.ok(show.closure > 0.99, 'curtain open at a costume change: ' + show.closure);
    order.push((act = show.act.name));
  }
  assert.deepEqual(order.slice(0, 4), ['ballet', 'jazz', 'moonwalk', 'ballet']);
  assert.ok(curtain.close + curtain.closed + curtain.open < 2);
});

test('the skirts hang from her hips, move with a turn and settle again', async () => {
  const scene = await loadSophia();
  const rig = createRig(scene);
  rig.apply(standing, still);
  for (const skirt of [tutu(scene), fringe(scene)]) {
    rig.apply(standing, still);
    skirt.settle();
    skirt.update(0);
    const position = skirt.mesh.geometry.attributes.position;
    const rest = Float32Array.from(position.array);
    let swing = 0;
    for (let frame = 0; frame < 60; frame++) {
      rig.apply({ ...standing, yaw: frame * 0.15 }, still);
      skirt.update(1 / 60);
    }
    assert.ok(position.array.every(Number.isFinite));
    for (let i = 0; i < 40; i++) {
      rig.apply(standing, still);
      for (let j = 0; j < 6; j++) skirt.update(1 / 60);
    }
    for (let i = 0; i < rest.length; i++) swing = Math.max(swing, Math.abs(position.array[i] - rest[i]));
    assert.ok(swing < 0.045, 'skirt did not settle: ' + swing);
    skirt.dispose();
  }
});

test('The flight gestures keep both suit arms clear of the astronaut visor', async () => {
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
  const gestures = flightGestures(scene);
  const glove = scene.getObjectByName('mixamorigRightHand');
  const travelled = new Box3();
  for (let frame = 0; frame <= gestureSeconds * 30; frame++) {
    gestures.restore();
    mixer.update(frame ? 1 / 30 : 0);
    gestures.apply(mixer.time);
    scene.updateMatrixWorld(true);
    travelled.expandByPoint(glove.getWorldPosition(new Vector3()));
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
  // The arms really go somewhere, and the loop closes with both of them back at rest.
  assert.ok(travelled.getSize(new Vector3()).length() > 0.18, 'right paw barely moved');
  for (const state of [gestureAt(0), gestureAt(gestureSeconds)]) assert.equal(state.leftWeight + state.rightWeight, 0);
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
