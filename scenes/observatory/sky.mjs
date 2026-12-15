import {
  AdditiveBlending,
  AmbientLight,
  BackSide,
  BufferGeometry,
  CanvasTexture,
  DirectionalLight,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Points,
  PointsMaterial,
  Scene,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
} from 'three';
import { circle, glow, surface, texture } from './textures.mjs';

const fullTurn = 2 * Math.PI;

export function createSky(moonPosition) {
  // This seed fixes the texture and star layout. Keep the draw order constant.
  let seed = 5841;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const moonScene = new Scene();
  const { albedo, relief } = makeMoonTextures(random);
  const moon = new Mesh(
    new SphereGeometry(0.41, 96, 64),
    new MeshStandardMaterial({ map: albedo, bumpMap: relief, bumpScale: 0.018, roughness: 1 }),
  );
  moon.position.copy(moonPosition);
  const sunlight = new DirectionalLight(16775394, 1.8);
  sunlight.position.set(-5, 3, -4);
  moonScene.add(moon, new AmbientLight(16772313, 0.52), sunlight);
  const halo = surface(512);
  glow(halo, 256, 256, 256, '#e8ad8fff');
  glow(halo, 256, 256, 171, '#ffe9a7ff');
  const moonGlow = new Sprite(
    new SpriteMaterial({ map: texture(halo), blending: AdditiveBlending, depthWrite: false }),
  );
  moonGlow.scale.setScalar(1.73);
  moonScene.add(moonGlow);

  const sky = new Scene();
  const nebula = makeNebula(random);
  sky.add(new Mesh(new SphereGeometry(48, 80, 48), new MeshBasicMaterial({ map: nebula, side: BackSide })));
  const star = makeStarTexture();
  // Without a map, WebGL draws each point as a square.
  const disc = surface(32);
  circle(disc, 16, 16, 15, 'white');
  const dot = texture(disc);
  const stars = [
    { count: 8900, size: 1.6, color: 10065357 },
    { count: 3600, size: 3, color: 16772822 },
    { count: 450, size: 15, color: 16772304, map: star },
    { count: 95, size: 32, color: 16766092, map: star },
  ].map(({ count, size, color, map = dot }) => {
    const positions = [];
    for (let i = 0; i < count; i++) {
      const latitude = 2 * random() - 1;
      const longitude = fullTurn * random();
      const radius = Math.sqrt(1 - latitude * latitude);
      positions.push(36 * radius * Math.cos(longitude), 36 * latitude, 36 * radius * Math.sin(longitude));
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    const material = new PointsMaterial({
      size,
      color,
      map,
      transparent: true,
      depthWrite: false,
      sizeAttenuation: false,
      blending: AdditiveBlending,
    });
    const points = new Points(geometry, material);
    points.userData.size = size;
    return points;
  });
  sky.add(...stars);

  // Point sizes are in screen pixels: shrink them with a small frame so the sky does not turn into snow.
  const fitStars = (height) => {
    const scale = Math.min(1, Math.max(0.5, height / 720));
    for (const points of stars) points.material.size = points.userData.size * scale;
  };

  return { moon, moonGlow, moonScene, sky, twinklingStars: stars[2], fitStars };
}

function makeMoonTextures(random) {
  const width = 2048;
  const height = 1024;
  const moon = surface(width, height);
  moon.fillStyle = '#ffebc8';
  moon.fillRect(0, 0, width, height);
  const noise = surface(width, height);
  for (let octave = 3; octave <= 10; octave++) {
    noise.globalAlpha = octave === 3 ? 1 : 0.46 * Math.pow(0.68, octave - 4);
    const grid = surface(2 << octave, 1 << octave);
    const pixels = grid.createImageData(grid.canvas.width, grid.canvas.height);
    for (let pixel = 0; pixel < pixels.data.length; pixel += 4) {
      const gray = random() * 255;
      pixels.data.set([gray, gray, gray, 255], pixel);
    }
    grid.putImageData(pixels, 0, 0);
    noise.drawImage(grid.canvas, 0, 0, width, height);
  }
  const heightmap = noise.getImageData(0, 0, width, height);
  const relief = surface(width, height);
  relief.putImageData(heightmap, 0, 0);
  const pixels = heightmap.data;
  for (let pixel = 0; pixel < pixels.length; pixel += 4) {
    const gray = pixels[pixel];
    const mare = Math.max(0, Math.min(1, (134 - gray) / 30));
    const light = 0.9 + (gray - 128) * 0.0024;
    pixels[pixel] = 233 * light - 76 * mare;
    pixels[pixel + 1] = 223 * light - 75 * mare;
    pixels[pixel + 2] = 206 * light - 65 * mare;
  }
  moon.putImageData(heightmap, 0, 0);
  for (let i = 0; i < 5600; i++) {
    const x = random() * width;
    const y = random() * height;
    const radius = 1 + Math.pow(random(), 36) * 29;
    const stretch = 1 / Math.max(0.36, Math.sin((Math.PI * y) / height));
    const columns = [x];
    if (x < radius * stretch) columns.push(x + width);
    if (x > width - radius * stretch) columns.push(x - width);
    for (const column of columns) {
      moon.save();
      moon.translate(column, y);
      moon.scale(stretch, 1);
      circle(moon, 0, 0, radius, '#f5e5d347');
      circle(moon, -radius * 0.06, radius * 0.04, radius * 0.87, '#62565055');
      circle(moon, radius * 0.11, radius * 0.08, radius * 0.64, '#c3ad902b');
      moon.restore();
      if (radius < 3) continue;
      relief.save();
      relief.translate(column, y);
      relief.scale(stretch, 1);
      circle(relief, 0, 0, radius, '#bcbcbc77');
      circle(relief, -radius * 0.06, radius * 0.04, radius * 0.84, '#50505099');
      circle(relief, 0, 0, radius * 0.56, '#74747477');
      relief.restore();
    }
  }
  return { albedo: texture(moon), relief: new CanvasTexture(relief.canvas) };
}

function makeNebula(random) {
  const width = 2048;
  const nebula = surface(width, 1024);
  nebula.fillStyle = '#090e2b';
  nebula.fillRect(0, 0, width, 1024);
  const bandCenter = (x) => 520 + 165 * Math.sin((fullTurn * x) / width);
  const colors = ['#674bcc2e', '#bd5b9529', '#3678ea2a'];
  for (let i = 0; i < 700; i++) {
    const x = random() * width;
    const y = bandCenter(x) + (random() + random() - 1) * 150;
    for (const offset of [0, x < 1024 ? width : -width]) {
      glow(nebula, x + offset, y, 27 + random() * 136, colors[i % colors.length]);
    }
  }
  for (let i = 0; i < 53000; i++) {
    const x = random() * width;
    const y = bandCenter(x) + (random() + random() + random() - 1.5) * 99;
    circle(nebula, x, y, random() * 0.71, '#e9cdf24d');
  }
  return texture(nebula);
}

function makeStarTexture() {
  const star = surface(64);
  glow(star, 32, 32, 32, '#f1ce9da1');
  circle(star, 32, 32, 5, 'white');
  star.fillStyle = '#fff5df';
  star.beginPath();
  for (let ray = 0; ray < 8; ray++) {
    const radius = ray % 2 ? 4 : 30;
    const angle = (ray * Math.PI) / 4;
    star.lineTo(32 + radius * Math.cos(angle), 32 + radius * Math.sin(angle));
  }
  star.fill();
  return texture(star);
}
