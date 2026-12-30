// Loading stand-in for the telescope scene, independent of Three.js: plain canvas 2D,
// ready at once. It only appears when the scene is still not ready as it comes into
// view (slow network or device). Particles gather into atoms, atoms into molecules,
// and molecules into the poster's composition.
export function assembleObservatory(host: HTMLElement) {
  const image = host.querySelector<HTMLImageElement>('.observatory-poster img');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  // No 3D download is coming in these cases, so there is nothing to wait for.
  if (!image || motion.matches || connection?.saveData || !window.WebGL2RenderingContext || !window.IntersectionObserver) return;
  const settled = () => 'ready' in host.dataset || 'static' in host.dataset;
  const canvas = document.createElement('canvas');
  canvas.className = 'assembly';
  canvas.setAttribute('aria-hidden', 'true');
  const context = canvas.getContext('2d');
  if (!context) return;

  const finish = () => {
    observer.disconnect();
    delete host.dataset.assembly;
    canvas.remove();
  };
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    if (settled()) return;
    host.append(canvas);
    host.dataset.assembly = 'forming';
    image.loading = 'eager';
    // A short grace period: a scene that arrives within it never shows the particles.
    const grace = new Promise((resolve) => setTimeout(resolve, 350));
    Promise.all([image.decode(), grace]).then(() => (settled() ? finish() : run())).catch(finish);
  }, { threshold: 0.05 });
  observer.observe(host);

  function run() {
    const width = host.clientWidth;
    const height = host.clientHeight;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    context!.scale(ratio, ratio);

    // Target points come from the poster: the Moon, then Sophia, telescope and base.
    const W = 270, H = 200;
    const probe = document.createElement('canvas');
    probe.width = W;
    probe.height = H;
    const reader = probe.getContext('2d', { willReadFrequently: true })!;
    reader.drawImage(image!, 0, 0, W, H);
    const pixels = reader.getImageData(0, 0, W, H).data;
    const points: [number, number, string][] = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = x / W, v = y / H;
      const moon = Math.hypot((u - 0.738) * 1.35, v - 0.284) < 0.2;
      const figure = u > 0.21 && u < 0.62 && v > 0.37 && v < 0.84;
      if (!moon && !figure) continue;
      const i = (y * W + x) * 4;
      const [r, g, b] = [pixels[i], pixels[i + 1], pixels[i + 2]];
      // Skip the night sky around the figure.
      if (!moon && r + g + b < 260 && r < 90) continue;
      points.push([u * width, v * height, `rgb(${r},${g},${b})`]);
    }
    if (!points.length) return finish();

    const count = Math.min(points.length, width < 500 ? 700 : 1500);
    const atomSize = 7, atomsPerMolecule = 3;
    const atoms = Math.ceil(count / atomSize);
    const molecules = Math.ceil(atoms / atomsPerMolecule);
    const unit = Math.max(width / 500, 0.8);
    // Molecules start on a loose spiral so they never pile up.
    const centres = Array.from({ length: molecules }, (_, m) => {
      const angle = m * 2.39996, radius = Math.sqrt((m + 0.5) / molecules);
      return [width * (0.5 + 0.43 * radius * Math.cos(angle)), height * (0.5 + 0.42 * radius * Math.sin(angle))];
    });
    const particles = Array.from({ length: count }, (_, n) => {
      const [tx, ty, color] = points[Math.floor((n * points.length) / count)];
      const atom = Math.floor(n / atomSize), m = Math.floor(atom / atomsPerMolecule);
      return { tx, ty, color, m, sx: Math.random() * width, sy: Math.random() * height,
        slot: atom % atomsPerMolecule, spin: (n % atomSize) / atomSize * Math.PI * 2 };
    });

    const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
    const mix = (a: number, b: number, t: number) => a + (b - a) * t;
    let time = 0, last = performance.now(), landed = 0;
    const began = last;

    const frame = (now: number) => {
      if (!canvas.isConnected || motion.matches) return finish();
      const step = Math.min(0.05, (now - last) / 1000);
      last = now;
      // A scene that is already there shortens the sequence instead of waiting for it.
      time += step * (settled() ? 1.6 : 1);
      // Until the scene arrives, the molecules keep drifting before they converge.
      const waiting = !settled() && now - began < 7000;
      if (waiting) time = Math.min(time, 1.15);
      const toAtom = ease(time / 0.55);
      const toMolecule = ease((time - 0.45) / 0.55);
      const toPicture = ease((time - 1.15) / 0.75);
      context!.clearRect(0, 0, width, height);
      const places = centres.map(([x, y], m) => [
        x + Math.sin(now / 420 + m) * 6 * unit, y + Math.cos(now / 510 + m * 1.7) * 6 * unit]);
      const atomAt = (m: number, slot: number) => {
        const turn = m * 1.3 + slot * 2.1 + now / 900;
        const reach = mix(46, 19, toMolecule) * unit;
        return [places[m][0] + Math.cos(turn) * reach, places[m][1] + Math.sin(turn) * reach];
      };
      const bond = toMolecule * (1 - toPicture * 2);
      if (bond > 0) {
        context!.strokeStyle = `rgba(201,166,255,${0.45 * bond})`;
        context!.lineWidth = 1.6;
        context!.beginPath();
        for (let m = 0; m < molecules; m++) {
          const [a, b, c] = [atomAt(m, 0), atomAt(m, 1), atomAt(m, 2)];
          context!.moveTo(b[0], b[1]);
          context!.lineTo(a[0], a[1]);
          context!.lineTo(c[0], c[1]);
        }
        context!.stroke();
      }
      const size = mix(2.4, 2.5, toPicture) * unit;
      // A soft nucleus keeps each atom readable until the picture takes over.
      const nucleus = toAtom * (1 - toPicture * 2);
      if (nucleus > 0) for (let m = 0; m < molecules; m++) for (let slot = 0; slot < atomsPerMolecule; slot++) {
        const [x, y] = atomAt(m, slot);
        for (const [radius, alpha] of [[8, 0.2], [3.4, 0.95]]) {
          context!.fillStyle = slot ? `rgba(201,166,255,${alpha * nucleus})` : `rgba(255,228,168,${alpha * nucleus})`;
          context!.beginPath();
          context!.arc(x, y, radius * unit, 0, Math.PI * 2);
          context!.fill();
        }
      }
      for (const p of particles) {
        const [ax, ay] = atomAt(p.m, p.slot);
        const orbit = 7 * unit * toAtom;
        let x = mix(p.sx, ax + Math.cos(p.spin + now / 180) * orbit, toAtom);
        let y = mix(p.sy, ay + Math.sin(p.spin + now / 180) * orbit, toAtom);
        x = mix(x, p.tx, toPicture);
        y = mix(y, p.ty, toPicture);
        context!.fillStyle = toPicture > 0.35 ? p.color : p.slot ? '#c9a6ff' : '#ffe4a8';
        context!.fillRect(x - size / 2, y - size / 2, size, size);
      }
      if (time >= 1.9 && !landed) {
        landed = now;
        host.dataset.assembly = 'revealing';
      }
      if (landed && now - landed > 420) return finish();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
}
