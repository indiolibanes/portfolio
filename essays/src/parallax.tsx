// The publication's animated mark: one point seen from two places. Two lines of sight cross on
// the near object (the diamond) and land in two different spots on the far field. A third
// observer walks the baseline while its sighting slides the other way, takes on the colour of
// the viewpoint it is closest to, and rings the far mark it reaches.
// The loop is SMIL, so it needs no inline style and stays within the site's CSP; the opening
// draw-in is in style.css.
const begin = '1.4s';
const dur = '11s';
const walk = { begin, dur, repeatCount: 'indefinite', calcMode: 'spline', keyTimes: '0;.5;1', keySplines: '.45 0 .55 1;.45 0 .55 1' };
// x2 = 120 + (120 - x1) * 44 / 46 keeps the moving sight line on the diamond at every frame.
const eye = '60;180;60';
const sighting = '177.4;62.6;177.4';

// One walking sight line per viewpoint colour; their opacities trade places along the way.
function Walker({ view, opacity }: { view: 'view-a' | 'view-b'; opacity: string }) {
  return <g className={view} opacity={opacity.split(';')[0]}>
    <animate attributeName="opacity" values={opacity} {...walk} />
    <line x1="60" y1="108" x2="177.4" y2="18">
      <animate attributeName="x1" values={eye} {...walk} />
      <animate attributeName="x2" values={sighting} {...walk} />
    </line>
    <circle className="walker-eye" cx="60" cy="108" r="6">
      <animate attributeName="cx" values={eye} {...walk} />
    </circle>
    <circle className="walker-eye" cx="177.4" cy="18" r="4">
      <animate attributeName="cx" values={sighting} {...walk} />
    </circle>
  </g>;
}

// A ring that spreads from a far mark as the walking sighting arrives on it.
function Ripple({ view, cx, values }: { view: 'view-a' | 'view-b'; cx: string; values: { r: string; opacity: string; keyTimes: string } }) {
  const timing = { begin, dur, repeatCount: 'indefinite', keyTimes: values.keyTimes };
  return <circle className={`${view} parallax-ripple`} cx={cx} cy="18" r="7" opacity="0">
    <animate attributeName="r" values={values.r} {...timing} />
    <animate attributeName="opacity" values={values.opacity} {...timing} />
  </circle>;
}

export function ParallaxMark({ className = '' }: { className?: string }) {
  return <svg className={`parallax ${className}`.trim()} viewBox="0 0 240 124" width="240" height="124"
    fill="none" strokeLinecap="round" aria-hidden="true" focusable="false">
    <path className="parallax-field" d="M16 18H224" />
    <path className="parallax-base" d="M36 108H204" />
    <path className="view-a parallax-ray" d="M60 108 177.4 18" pathLength={1} />
    <path className="view-b parallax-ray" d="M180 108 62.6 18" pathLength={1} />
    <circle className="view-a view-dot" cx="60" cy="108" r="5" />
    <circle className="view-b view-dot" cx="180" cy="108" r="5" />
    <circle className="view-a view-ring" cx="177.4" cy="18" r="7" />
    <circle className="view-b view-ring" cx="62.6" cy="18" r="7" />
    <g className="parallax-walk">
      <Ripple view="view-a" cx="177.4" values={{ r: '7;20;20;7', opacity: '.9;0;0;.9', keyTimes: '0;.14;.999;1' }} />
      <Ripple view="view-b" cx="62.6" values={{ r: '7;7;20;20', opacity: '0;.9;0;0', keyTimes: '0;.5;.64;1' }} />
      <g className="walker">
        <Walker view="view-a" opacity="1;0;1" />
        <Walker view="view-b" opacity="0;1;0" />
      </g>
    </g>
    <g className="parallax-turn">
      <g>
        <animateTransform attributeName="transform" type="rotate" values="0 120 62;90 120 62;180 120 62" {...walk} />
        <path className="parallax-object" d="M120 48 134 62 120 76 106 62Z" />
        <path className="parallax-core" d="M120 57 125 62 120 67 115 62Z">
          <animate attributeName="opacity" values="1;.25;1" begin={begin} dur="2.75s" repeatCount="indefinite" />
        </path>
      </g>
    </g>
  </svg>;
}
