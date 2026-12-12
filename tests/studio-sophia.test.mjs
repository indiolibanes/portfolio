import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import test from 'node:test';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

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
});
