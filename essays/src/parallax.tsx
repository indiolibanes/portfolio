// The publication's mark: one point seen from two places. Two lines of sight cross on the
// near object (the diamond) and land in two different spots on the far field. The animated
// version adds a third observer walking the baseline while its sighting slides the other way.
// Animation is SMIL, so it needs no inline style and stays within the site's CSP.
const walk = { dur: '11s', repeatCount: 'indefinite', calcMode: 'spline', keyTimes: '0;.5;1', keySplines: '.45 0 .55 1;.45 0 .55 1' };
// x2 = 120 + (120 - x1) * 44 / 46 keeps the moving sight line on the diamond at every frame.
const eye = '60;180;60';
const sighting = '177.4;62.6;177.4';

export function ParallaxMark({ className = '', animated = false }: { className?: string; animated?: boolean }) {
  return <svg className={`parallax ${className}`.trim()} viewBox="0 0 240 124" width="240" height="124"
    fill="none" strokeLinecap="round" aria-hidden="true" focusable="false">
    <path className="parallax-field" d="M16 18H224" />
    <path className="parallax-base" d="M36 108H204" />
    <path className="view-a" d="M60 108 177.4 18" />
    <path className="view-b" d="M180 108 62.6 18" />
    <circle className="view-a view-dot" cx="60" cy="108" r="5" />
    <circle className="view-b view-dot" cx="180" cy="108" r="5" />
    <circle className="view-a view-ring" cx="177.4" cy="18" r="7" />
    <circle className="view-b view-ring" cx="62.6" cy="18" r="7" />
    {animated && <g className="parallax-walk">
      <line x1="60" y1="108" x2="177.4" y2="18">
        <animate attributeName="x1" values={eye} {...walk} />
        <animate attributeName="x2" values={sighting} {...walk} />
      </line>
      <circle cx="60" cy="108" r="3.4">
        <animate attributeName="cx" values={eye} {...walk} />
      </circle>
      <circle cx="177.4" cy="18" r="3.4">
        <animate attributeName="cx" values={sighting} {...walk} />
      </circle>
    </g>}
    <path className="parallax-object" d="M120 50 132 62 120 74 108 62Z" />
  </svg>;
}
