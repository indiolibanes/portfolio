// The page turn. Two lines of sight cross where the reader clicked, and the next page opens
// from that crossing as a diamond, rimmed in both viewpoint inks and shedding sparks.
// Where cross-document view transitions are missing, or motion is reduced, pages simply load.

const key = 'parallaxis-spell';
type Kind = 'turn' | 'translate';
type Cast = { x: number; y: number; kind: Kind; path: string; at: number };

export function cast(url: URL, x: number, y: number, kind: Kind) {
  const record: Cast = { x: x / innerWidth, y: y / innerHeight, kind, path: url.pathname, at: Date.now() };
  try { sessionStorage.setItem(key, JSON.stringify(record)); } catch { /* The page still turns. */ }
}

// Read once: a reload or a step back through the history must not replay it.
function recall(): Cast | undefined {
  try {
    const value = sessionStorage.getItem(key);
    sessionStorage.removeItem(key);
    const record = value ? JSON.parse(value) as Cast : undefined;
    return record && record.path === location.pathname && Date.now() - record.at < 8000 ? record : undefined;
  } catch {
    return undefined;
  }
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const ease = (t: number) => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
// The crossing is drawn first, then the diamond opens, then the last sparks settle.
const opened = (t: number) => ease(clamp((t - .12) / .68));

type Spark = { x: number; y: number; vx: number; vy: number; born: number; life: number; size: number; ink: number };

function sparkle(context: CanvasRenderingContext2D, x: number, y: number, size: number) {
  context.beginPath();
  context.moveTo(x, y - size);
  context.quadraticCurveTo(x, y, x + size, y);
  context.quadraticCurveTo(x, y, x, y + size);
  context.quadraticCurveTo(x, y, x - size, y);
  context.quadraticCurveTo(x, y, x, y - size);
  context.fill();
}

function perform(transition: ViewTransition, record: Cast) {
  const root = document.documentElement;
  const width = innerWidth;
  const height = innerHeight;
  const x = record.x * width;
  const y = record.y * height;
  // A diamond covers the screen once its radius passes the farthest corner, measured in steps.
  const reach = Math.max(x, width - x) + Math.max(y, height - y) + 8;
  const duration = record.kind === 'translate' ? 1300 : 950;
  const density = record.kind === 'translate' ? 7 : 4;

  const canvas = document.createElement('canvas');
  canvas.className = 'spell-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const scale = Math.min(devicePixelRatio || 1, 2);
  canvas.width = width * scale;
  canvas.height = height * scale;
  root.append(canvas);
  root.dataset.spell = record.kind;
  const done = () => { canvas.remove(); delete root.dataset.spell; };
  transition.finished.then(done, done);

  transition.ready.then(() => {
    const context = canvas.getContext('2d');
    if (!context) return;
    const style = getComputedStyle(root);
    const inks = ['--view-a', '--view-b'].map(name => style.getPropertyValue(name).trim());
    const diamond = (radius: number) =>
      `polygon(${x}px ${y - radius}px, ${x + radius}px ${y}px, ${x}px ${y + radius}px, ${x - radius}px ${y}px)`;
    const steps = 40;
    const reveal = root.animate(
      Array.from({ length: steps + 1 }, (_, step) => ({ clipPath: diamond(opened(step / steps) * reach) })),
      { duration, fill: 'both', pseudoElement: '::view-transition-new(root)' },
    );
    root.animate(
      [{ opacity: 1, scale: 1, filter: 'blur(0)' }, { opacity: .35, scale: .94, filter: 'blur(5px)' }],
      { duration: duration * .8, fill: 'both', easing: 'ease-in', pseudoElement: '::view-transition-old(root)' },
    );

    const sparks: Spark[] = [];
    const draw = () => {
      if (!canvas.isConnected) return;
      const time = Number(reveal.currentTime ?? 0);
      const t = clamp(time / duration);
      const radius = opened(t) * reach;
      context.setTransform(scale, 0, 0, scale, 0, 0);
      context.clearRect(0, 0, width, height);
      context.lineCap = 'round';

      // Two sight lines meet at the point, hold for a breath and dissolve.
      const meet = clamp(t / .18);
      const gone = clamp((t - .18) / .2);
      if (gone < 1) {
        const far = 190 * (1 - ease(meet));
        const arm = 64 * ease(meet) + 20;
        context.globalAlpha = 1 - gone;
        context.lineWidth = 3;
        [[1, 1], [-1, 1]].forEach(([dx, dy], ink) => {
          context.strokeStyle = inks[ink];
          context.beginPath();
          context.moveTo(x - dx * (arm + far), y - dy * (arm + far));
          context.lineTo(x + dx * (arm - far), y + dy * (arm - far));
          context.stroke();
        });
      }

      // The rim: the two viewpoints stand apart and converge as the page opens.
      if (radius > 0 && t < .82) {
        const apart = 22 * (1 - opened(t)) + 3;
        inks.forEach((ink, side) => {
          const shift = side ? apart : -apart;
          context.strokeStyle = ink;
          context.beginPath();
          context.moveTo(x + shift, y - radius);
          context.lineTo(x + shift + radius, y);
          context.lineTo(x + shift, y + radius);
          context.lineTo(x + shift - radius, y);
          context.closePath();
          context.globalAlpha = .2;
          context.lineWidth = 16;
          context.stroke();
          context.globalAlpha = .95;
          context.lineWidth = 2.5;
          context.stroke();
        });
        // Sparks leave the part of the rim that is still on screen.
        for (let tries = 0, born = 0; tries < density * 8 && born < density; tries++) {
          const along = Math.random() * radius;
          const sx = Math.random() < .5 ? -1 : 1;
          const sy = Math.random() < .5 ? -1 : 1;
          const px = x + sx * along;
          const py = y + sy * (radius - along);
          if (px < 0 || px > width || py < 0 || py > height) continue;
          born++;
          const push = .03 + Math.random() * .09;
          sparks.push({
            x: px, y: py, vx: sx * push + (Math.random() - .5) * .08, vy: sy * push + (Math.random() - .5) * .08,
            born: time, life: 260 + Math.random() * 420, size: 2 + Math.random() * 6, ink: born % 2,
          });
        }
      }

      for (const spark of sparks) {
        const age = (time - spark.born) / spark.life;
        if (age < 0 || age >= 1) continue;
        const moved = time - spark.born;
        context.globalAlpha = (1 - age) * (.65 + .35 * Math.sin(age * 19 + spark.size));
        context.fillStyle = inks[spark.ink];
        sparkle(context, spark.x + spark.vx * moved, spark.y + spark.vy * moved, spark.size * (1 - age * .5));
      }
      context.globalAlpha = 1;
      if (reveal.playState !== 'finished') requestAnimationFrame(draw);
    };
    draw();
  }, done);
}

export function watchSpell() {
  addEventListener('pagereveal', event => {
    const record = recall();
    const transition = (event as Event & { viewTransition?: ViewTransition | null }).viewTransition;
    if (record && transition) perform(transition, record);
  });

  // Any plain click on a link within the site marks where the next page should open from.
  addEventListener('click', event => {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
    if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin || url.pathname === location.pathname) return;
    // A link opened from the keyboard has no pointer: open from the link itself.
    const box = link.getBoundingClientRect();
    const pointed = event.detail > 0;
    cast(url, pointed ? event.clientX : box.left + box.width / 2, pointed ? event.clientY : box.top + box.height / 2,
      link.matches('[data-translation]') ? 'translate' : 'turn');
  });
}
