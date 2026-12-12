import { MathUtils, type OrthographicCamera } from 'three';

// Orbit the camera, never the rig. A paused pose can still be inspected.
export function studioCamera(
  host: HTMLElement,
  camera: OrthographicCamera,
  render: () => void,
  signal: AbortSignal,
) {
  const canvas = host.querySelector('canvas')!;
  const controls = host.querySelector<HTMLElement>('[data-camera]')!;
  let angle = 0,
    zoom = 1,
    dragged = false;
  const points = new Map<number, { x: number; y: number }>();
  const options = { signal };
  function update() {
    zoom = MathUtils.clamp(zoom, 0.75, 1.85);
    const close = Math.max(0, zoom - 1);
    const offset = (0.15 * Math.cos(angle)) / zoom;
    const h = 0.525 + close * 0.18;
    camera.position.set(-0.175 + 3 * Math.sin(angle), h, 0.14 + 3 * Math.cos(angle));
    camera.lookAt(-0.175, h, 0.14);
    camera.left = -0.7 / zoom + offset;
    camera.right = 0.7 / zoom + offset;
    camera.top = 0.65 / zoom;
    camera.bottom = -camera.top;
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
      else angle -= (dx * 2 * Math.PI) / canvas.clientWidth;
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
      if (e.ctrlKey || !e.deltaY) return;
      e.preventDefault();
      zoom *= Math.exp(-Math.sign(e.deltaY) * 0.1);
      update();
    },
    { signal, passive: false },
  );
  controls.addEventListener(
    'click',
    (e) => {
      const action = (e.target as Element).closest('button')?.dataset.view;
      if (!action) return;
      if (action === 'reset') {
        angle = 0;
        zoom = 1;
      }
      if (action === 'in') zoom += 0.15;
      if (action === 'out') zoom -= 0.15;
      if (action === 'left') angle += Math.PI / 6;
      if (action === 'right') angle -= Math.PI / 6;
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
