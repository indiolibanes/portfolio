// Sophia as a swaggering money-bags, for the parked address. The model, rig and tailored clothes are the
// portfolio's own; this file only repaints them and adds the hat colours, the jewellery and the cash.
import {
  BoxGeometry, CanvasTexture, CircleGeometry, CylinderGeometry, DirectionalLight, DoubleSide, Group,
  HemisphereLight, InstancedMesh, Mesh, MeshStandardMaterial, Object3D, OctahedronGeometry,
  PerspectiveCamera, PlaneGeometry, Scene, SkinnedMesh, SRGBColorSpace, TorusGeometry, Vector3, WebGLRenderer,
} from 'three';
import { createRig } from '../../../src/scripts/studio-rig';
import { dressSophia } from '../../../src/scripts/studio-wardrobe';
import { standing, type Pose } from '../../../src/scripts/studio-choreography';
import { fetchStudioModel, parseStudioModel } from '../../../scenes/studio-model.mjs';

const canvas = document.querySelector('canvas')!;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const cx = -0.175;

const green = 0x1f6b3a;
const gold = new MeshStandardMaterial({ color: 0xf2bd3d, metalness: 0.75, roughness: 0.24, emissive: 0x3a2603 });
const diamond = new MeshStandardMaterial({ color: 0xf4fbff, metalness: 0.35, roughness: 0.08, emissive: 0x4a5a70, flatShading: true });

function note() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 112;
  const g = c.getContext('2d')!;
  g.fillStyle = '#cfe6b8'; g.fillRect(0, 0, 256, 112);
  g.strokeStyle = '#1d5a32'; g.lineWidth = 8; g.strokeRect(7, 7, 242, 98);
  g.lineWidth = 2; g.strokeRect(17, 17, 222, 78);
  g.fillStyle = '#1d5a32'; g.beginPath(); g.ellipse(128, 56, 34, 34, 0, 0, 7); g.fill();
  g.fillStyle = '#cfe6b8'; g.font = 'bold 48px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', 128, 59);
  g.fillStyle = '#1d5a32'; g.font = 'bold 22px Georgia';
  for (const [x, y] of [[40, 34], [216, 34], [40, 80], [216, 80]]) g.fillText('100', x, y);
  const texture = new CanvasTexture(c);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

// Turns the white stage suit into a green pinstripe one, with a white shirt and a green tie.
function tailorGreen(material: MeshStandardMaterial) {
  const base = material.onBeforeCompile.bind(material);
  const name = material.name;
  material.color.set(green);
  material.onBeforeCompile = (shader, renderer) => {
    base(shader, renderer);
    shader.fragmentShader = shader.fragmentShader
      .replace('vec3(0.45,0.012,0.028)', 'vec3(0.85,0.86,0.78)')
      .replace('vec3(0.015,0.015,0.03)', 'vec3(0.012,0.13,0.045)')
      .replace('#include <roughnessmap_fragment>',
        'if(diffuseColor.g>diffuseColor.r*2.0 && fract(x*62.0)>0.84) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.55,0.68,0.5),0.75);\n#include <roughnessmap_fragment>');
  };
  material.customProgramCacheKey = () => 'parked-' + name;
}

async function start() {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  const scene = new Scene();
  const camera = new PerspectiveCamera(24, 1, 0.1, 20);
  const key = new DirectionalLight(0xfff0cc, 2.3); key.position.set(-1.5, 3, 3);
  const rim = new DirectionalLight(0x9dff6a, 2.6); rim.position.set(2, 2, -3);
  scene.add(new HemisphereLight(0xfffaf0, 0x1d4a2a, 1.7), key, rim);

  const { scene: fox } = await parseStudioModel(await fetchStudioModel('/parked/sophia.glb.gz'), '/parked/');
  scene.add(fox);
  const meshes: SkinnedMesh[] = [];
  fox.traverse((node) => { if (node instanceof SkinnedMesh) { node.frustumCulled = false; meshes.push(node); } });
  const rig = createRig(fox);
  const costume = dressSophia(fox);
  costume.select('moonwalk');
  for (const piece of costume.outfits.moonwalk) {
    if (piece instanceof SkinnedMesh) {
      const material = piece.material as MeshStandardMaterial;
      if (material.name === 'jacket' || material.name === 'trousers') tailorGreen(material);
      if (material.name === 'loafer') material.color.set(0x8fbf7a);
      if (material.name === 'sequins') { material.color.set(0xffc94d); material.emissive.set(0x3a2500); }
      if (material.name === 'sock') material.color.set(0xd8e8c8);
    } else {
      // The fedora: green felt with a banknote band.
      const [...parts] = piece.children as Mesh[];
      parts.forEach((part, i) => {
        const material = part.material as MeshStandardMaterial;
        if (i === parts.length - 1) { material.color.set(0xcdbd72); material.metalness = 0.5; }
        else material.color.set(0x17592f);
      });
    }
  }

  const bill = new MeshStandardMaterial({ map: note(), side: DoubleSide, roughness: 0.8, emissive: 0x16240f });
  const billShape = new PlaneGeometry(0.17, 0.074);

  // The fan in her right hand.
  const fan = new Group();
  for (let i = 0; i < 9; i++) {
    const leaf = new Group();
    const paper = new Mesh(billShape, bill);
    paper.position.x = 0.075;
    leaf.add(paper);
    leaf.rotation.z = 0.15 + i * 0.29;
    leaf.position.z = i * 0.0022;
    fan.add(leaf);
  }
  scene.add(fan);

  // Chain and dollar pendant.
  const chain = new Group();
  const links = new Mesh(new TorusGeometry(0.072, 0.008, 8, 48), gold);
  links.scale.set(0.9, 1.25, 1);
  links.rotation.x = -0.3;
  const sign = new Group();
  for (const [y, start] of [[0.015, 0.4], [-0.015, 3.54]]) {
    const curl = new Mesh(new TorusGeometry(0.016, 0.0055, 8, 24, 4.3), gold);
    curl.position.y = y;
    curl.rotation.z = start;
    sign.add(curl);
  }
  sign.add(new Mesh(new CylinderGeometry(0.0035, 0.0035, 0.09, 8), gold));
  sign.position.set(0, -0.11, 0.035);
  chain.add(links, sign);
  scene.add(chain);

  const rings = [0, 1].map(() => {
    const ring = new Group();
    const band = new Mesh(new TorusGeometry(0.018, 0.006, 8, 24), gold);
    const stone = new Mesh(new OctahedronGeometry(0.014), diamond);
    stone.position.y = 0.022;
    ring.add(band, stone);
    scene.add(ring);
    return ring;
  });

  // Loot on the floor: wads, coins and a pocket watch.
  const paperSide = new MeshStandardMaterial({ color: 0xb9d6a0, roughness: 0.9 });
  const strap = new MeshStandardMaterial({ color: 0xf3ead0, roughness: 0.8 });
  const wad = (x: number, y: number, z: number, turn: number) => {
    const block = new Group();
    block.add(new Mesh(new BoxGeometry(0.19, 0.04, 0.09), [paperSide, paperSide, bill, bill, paperSide, paperSide]));
    block.add(new Mesh(new BoxGeometry(0.035, 0.043, 0.093), strap));
    block.position.set(cx + x, y, 0.15 + z);
    block.rotation.y = turn;
    scene.add(block);
  };
  [[-0.4, 3], [-0.26, 2], [0.27, 2], [0.42, 4]].forEach(([x, n], k) => {
    for (let i = 0; i < n; i++) wad(x, 0.022 + i * 0.043, 0.12 - 0.05 * (k % 2), (i % 2 ? 1 : -1) * 0.18);
  });
  const coin = new CylinderGeometry(0.03, 0.03, 0.009, 24);
  for (let i = 0; i < 46; i++) {
    const piece = new Mesh(coin, gold);
    const side = i % 2 ? 1 : -1;
    piece.position.set(cx + side * (0.12 + ((i * 37) % 29) / 90), 0.006 + (i % 3) * 0.008, 0.22 + ((i * 17) % 23) / 100);
    piece.rotation.set(((i % 5) - 2) * 0.08, 0, ((i % 7) - 3) * 0.06);
    scene.add(piece);
  }
  const watch = new Group();
  watch.add(new Mesh(new TorusGeometry(0.058, 0.01, 10, 40), gold));
  watch.add(new Mesh(new CircleGeometry(0.056, 40), strap));
  const hand = new MeshStandardMaterial({ color: 0x222018 });
  for (const [angle, length] of [[0.9, 0.032], [-0.8, 0.045]]) {
    const needle = new Mesh(new BoxGeometry(0.005, length, 0.003), hand);
    needle.position.set(-Math.sin(angle) * length / 2, Math.cos(angle) * length / 2, 0.004);
    needle.rotation.z = angle;
    watch.add(needle);
  }
  watch.position.set(cx + 0.43, 0.24, 0.27);
  scene.add(watch);

  // Money thrown around.
  const count = 70;
  const rain = new InstancedMesh(billShape, bill, count);
  rain.frustumCulled = false;
  scene.add(rain);
  const dummy = new Object3D();
  const rand = (i: number, k: number) => { const s = Math.sin(i * 91.7 + k * 47.3) * 43758.5; return s - Math.floor(s); };
  function shower(t: number) {
    for (let i = 0; i < count; i++) {
      const fall = (rand(i, 1) + t * (0.055 + 0.07 * rand(i, 2))) % 1;
      const side = rand(i, 3) < 0.5 ? -1 : 1;
      // Kept to the sides or well behind, so the face stays clear.
      const behind = rand(i, 6) < 0.3;
      const x = behind ? (rand(i, 4) - 0.5) * 1.8 : side * (0.34 + rand(i, 4) * 0.75);
      dummy.position.set(cx + x + Math.sin(t * 1.3 + i) * 0.04, 1.45 - fall * 1.55, behind ? -0.55 : -0.3 + rand(i, 5) * 0.55);
      dummy.rotation.set(t * (0.6 + rand(i, 7)) + i, t * 0.5 + i * 2, rand(i, 8) * 6 + Math.sin(t + i) * 0.5);
      dummy.scale.setScalar(0.6 + 0.45 * rand(i, 9));
      dummy.updateMatrix();
      rain.setMatrixAt(i, dummy.matrix);
    }
    rain.instanceMatrix.needsUpdate = true;
  }

  const at = (name: string) => fox.getObjectByName(name)!.getWorldPosition(new Vector3());
  let pointerX = 0;
  addEventListener('pointermove', (event) => { pointerX = event.clientX / innerWidth - 0.5; });

  function draw(t: number) {
    const bounce = Math.sin(t * 2.1);
    const pose: Pose = {
      ...standing,
      hipX: 0.012, hipRoll: 0.06, chestRoll: -0.05, chestYaw: 0.06,
      headPitch: 0.09 + 0.02 * bounce, headYaw: -0.1 + 0.25 * pointerX, headRoll: -0.12,
      lx: 0.02, rx: -0.03, lyaw: 0.3, ryaw: -0.2,
      // Left paw up by the chest, showing off the ring.
      lao: 0.34, lau: -0.2, laf: 0.66, lw: -0.5, le: 0.2,
      // Right paw holds the fan out.
      rao: 0.62, rau: -0.3 + 0.035 * bounce, raf: 0.56, rw: 0.25 * Math.sin(t * 5), re: 0.15,
      smile: 1, brow: 0.9, blink: 0.45, tail: 0.25 * Math.sin(t * 0.9), tailUp: 0.15,
    };
    rig.apply(pose, { ear: 0.04 * Math.sin(2 * t), tailLag: 0, tailLift: 0, time: t });
    for (const mesh of meshes) {
      const keys = mesh.morphTargetDictionary, values = mesh.morphTargetInfluences;
      if (!keys || !values) continue;
      values[keys.Blink_Both] = 0.38;
      values[keys.Smile] = 0.9;
      values[keys.BrowRaise] = 0.45;
      values[keys.Wind_Chest_6mm] = 0.4 + 0.3 * Math.sin(1.6 * t);
    }
    fan.position.copy(at('mixamorigRightHand')).add(new Vector3(0, 0.012, 0.075));
    fan.rotation.z = 0.07 * Math.sin(t * 5);
    rings[0].position.copy(at('mixamorigLeftHand')).add(new Vector3(0, 0.005, 0.062));
    rings[1].position.copy(at('mixamorigRightHand')).add(new Vector3(0.004, -0.012, 0.09));
    rings.forEach((ring, i) => ring.rotation.set(0.3, t * 0.8 + i, 0));
    chain.position.copy(at('mixamorigNeck')).add(new Vector3(0, -0.07, 0.14));
    watch.rotation.z = 0.08 * bounce;
    shower(t);
    renderer.render(scene, camera);
  }

  function resize() {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / Math.max(1, height);
    const span = Math.max(1.15, 1.0 / camera.aspect);
    const distance = span / 2 / Math.tan((camera.fov * Math.PI) / 360);
    camera.position.set(cx, 0.6, 0.15 + distance);
    camera.lookAt(cx, 0.51, 0.15);
    camera.updateProjectionMatrix();
    draw(last);
  }
  let last = 0;
  addEventListener('resize', resize);
  resize();
  document.body.dataset.ready = '';
  if (!still) renderer.setAnimationLoop((now) => draw((last = now / 1000)));
}

// The joke and the link stand on their own if WebGL or the model is unavailable.
start().catch((error) => console.warn('Sophia could not be shown', error));
