import { NodeIO } from '@gltf-transform/core';
import { KHRMaterialsEmissiveStrength, KHRMaterialsUnlit } from '@gltf-transform/extensions';
import { prune, resample, dedup } from '@gltf-transform/functions';
import sharp from 'sharp';
import { roundFloats } from './round-floats.mjs';
import { gzipSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
const io = new NodeIO().registerExtensions([KHRMaterialsEmissiveStrength, KHRMaterialsUnlit]);
const doc = await io.read(process.argv[2]);
const root = doc.getRoot();
const [flight, ...other] = root.listAnimations();
if (flight.getName() !== root.getExtras().SophiaFlightR2.defaultAnimation)
  throw Error('Unexpected flight');
// Both versions have the same default clip. Only the astronaut rig has these parts.
const nodes = new Map(root.listNodes().map((node) => [node.getName(), node]));
const skin = nodes.get('Sophia_Blush.001')?.getSkin();
for (const name of ['Suit_Chest', 'Suit_Glove_L', 'Suit_Glove_R', 'Helmet_Glass', 'Helmet_Ring']) {
  if (!skin || nodes.get(name)?.getSkin() !== skin) throw Error('Missing astronaut skin on ' + name);
}
for (const clip of other) clip.dispose();
for (const channel of flight.listChannels()) {
  if (channel.getTargetPath() !== 'weights') continue;
  const node = channel.getTargetNode(),
    mesh = node.getMesh(),
    sampler = channel.getSampler();
  const weights = sampler.getOutput(),
    values = weights.getArray(),
    count = values.length / sampler.getInput().getCount();
  const used = Array.from({ length: count }, (_, i) =>
    values.some((v, k) => k % count === i && v !== 0),
  );
  console.log(node.getName(), used.filter(Boolean).length);
  if (!used.some(Boolean) || used.every(Boolean)) continue;
  const keep = (_, i) => used[i % count];
  for (const p of mesh.listPrimitives())
    p.listTargets().forEach((t, i) => {
      if (!used[i]) p.removeTarget(t);
    });
  mesh.setWeights(mesh.getWeights().filter(keep));
  node.setWeights(node.getWeights().filter(keep));
  mesh.setExtras({ targetNames: mesh.getExtras().targetNames.filter(keep) });
  weights.setArray(values.filter(keep));
}
await doc.transform(resample(), prune(), dedup());
for (const tex of root.listTextures()) {
  const img = sharp(tex.getImage()).resize(1024, 1024, { fit: 'inside', withoutEnlargement: true });
  const alpha = (await img.metadata()).hasAlpha && !(await img.stats()).isOpaque;
  tex
    .setImage(await (alpha ? img.png({ palette: true }) : img.jpeg({ quality: 88 })).toBuffer())
    .setMimeType(alpha ? 'image/png' : 'image/jpeg');
  console.log(tex.getName(), tex.getImage().length);
}
writeFileSync('public/passage/astronaut-flight-v1.glb.gz', gzipSync(roundFloats(await io.writeBinary(doc)), { level: 9 }));
