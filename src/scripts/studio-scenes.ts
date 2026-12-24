// Each scene keeps its poster until the first frame is ready.
export function observeStudioScene(host: HTMLElement, mount: (paused: boolean, context: WebGL2RenderingContext) => Promise<void>) {
  const canvas = host.querySelector('canvas')!;
  if (!window.WebGL2RenderingContext || !window.DecompressionStream || !window.createImageBitmap ||
      !window.IntersectionObserver || !window.ResizeObserver) return;

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  let visible = false;
  let started = false;
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    load();
    // Start a screen early, so the scene is usually moving by the time it scrolls into view.
  }, { rootMargin: '600px 0px' });
  function load(manual = false) {
    if (started || (!manual && (!visible || motion.matches || connection?.saveData))) return;
    started = true;
    observer.disconnect();
    motion.removeEventListener('change', onMotionChange);
    const usePoster = () => {
      delete host.dataset.ready;
      canvas.tabIndex = -1;
      host.dataset.static = '';
    };
    const context = canvas.getContext('webgl2', { antialias: true, alpha: true });
    if (!context) {
      usePoster();
      return;
    }
    mount(motion.matches || Boolean(connection?.saveData), context).catch((error) => {
      usePoster();
      console.warn('Studio scene is using its poster.', error);
    });
  }
  const onMotionChange = () => load();
  canvas.tabIndex = 0;
  host.dataset.interactive = '';
  canvas.addEventListener('click', () => load(true));
  canvas.addEventListener('keydown', (event) => {
    if (started || (event.key !== 'Enter' && event.code !== 'Space')) return;
    event.preventDefault();
    load(true);
  });
  motion.addEventListener('change', onMotionChange);
  observer.observe(host);
}
