import { MathUtils, Vector3, type OrthographicCamera } from 'three';

// Orbit the camera, never the rig. A paused pose can still be inspected.
export function studioCamera(
  host: HTMLElement,
  camera: OrthographicCamera,
  render: () => void,
  signal: AbortSignal,
) {
  const canvas = host.querySelector('canvas')!;
  const target = new Vector3();
  let elevation = 0,
    angle = 0,
    zoom = 1,
    dragged = false;
  const points = new Map<number, { x: number; y: number }>();
  const options = { signal };
  function update() {
    zoom = MathUtils.clamp(zoom, 0.75, 1.85);
    const close = Math.max(0, zoom - 1);
    // Project the off-centre tail into both screen axes as the view tilts.
    const offset = (0.15 * Math.cos(angle) + 0.095 * Math.sin(angle)) / zoom;
    const rise = (0.1 * (Math.cos(angle) - Math.sin(angle)) * Math.sin(elevation)) / zoom;
    const h = 0.525 + close * 0.18;
    // Rotate the whole camera frame to cross either pole without a lookAt flip.
    camera.rotation.set(-elevation, angle, 0, 'YXZ');
    camera.position
      .set(0, 0, 3)
      .applyQuaternion(camera.quaternion)
      .add(target.set(-0.175, h, 0.14));
    camera.left = -0.7 / zoom + offset;
    camera.right = 0.7 / zoom + offset;
    camera.top = 0.65 / zoom + rise;
    camera.bottom = -0.65 / zoom + rise;
    camera.updateProjectionMatrix();
    render();
  }
  function distance() {
    const [a, b] = points.values();
    return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
  }
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button !== 0 || points.size >= 2) return;
      canvas.focus({ preventScroll: true });
      canvas.setPointerCapture(e.pointerId);
      points.set(e.pointerId, { x: e.clientX, y: e.clientY });
      dragged = points.size > 1;
    },
    options,
  );
  canvas.addEventListener(
    'pointermove',
    (e) => {
      const prev = points.get(e.pointerId);
      if (!prev) return;
      const dx = e.clientX - prev.x;
      if (!dragged && Math.hypot(dx, e.clientY - prev.y) < 5) return;
      dragged = true;
      const pinch = points.size === 2;
      const old = pinch ? distance() : 1;
      points.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch) zoom *= distance() / old;
      else {
        angle -= (dx * 2 * Math.PI) / canvas.clientWidth;
        elevation += ((e.clientY - prev.y) * 2 * Math.PI) / canvas.clientHeight;
      }
      update();
    },
    options,
  );
  function end(e: PointerEvent) {
    points.delete(e.pointerId);
  }
  canvas.addEventListener('lostpointercapture', end, options);
  canvas.addEventListener('pointercancel', end, options);
  canvas.addEventListener('pointerup', end, options);
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || !e.deltaY || document.activeElement !== canvas) return;
      e.preventDefault();
      zoom *= Math.exp(-Math.sign(e.deltaY) * 0.1);
      update();
    },
    { signal, passive: false },
  );
  function reset() {
    elevation = angle = 0;
    zoom = 1;
    update();
  }
  canvas.addEventListener('dblclick', reset, options);
  canvas.addEventListener(
    'keydown',
    (event) => {
      const step = Math.PI / 12;
      switch (event.key) {
        case 'ArrowUp': elevation += step; break;
        case 'ArrowDown': elevation -= step; break;
        case 'ArrowLeft': angle += step; break;
        case 'ArrowRight': angle -= step; break;
        case '=':
        case '+': zoom *= 1.15; break;
        case '-': zoom /= 1.15; break;
        case 'Home':
          event.preventDefault();
          reset();
          return;
        default: return;
      }
      event.preventDefault();
      update();
    },
    options,
  );
  return {
    get dragging() {
      return points.size > 0;
    },
    get tapped() {
      return !dragged;
    },
  };
}
