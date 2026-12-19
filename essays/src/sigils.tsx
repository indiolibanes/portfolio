import type { ReactElement } from 'react';
import type { Category } from './config.js';

// One small geometric sign per category. They are decorative (the category name is always
// written beside them), drawn on a 48-unit grid and tinted by the page's accent colour.
// Every shape uses pathLength="1" so a single CSS rule can draw it in.
const shapes: Record<Category | 'none', ReactElement> = {
  technology: <>
    <rect x="9" y="9" width="30" height="30" rx="2" pathLength={1} />
    <rect x="19" y="19" width="10" height="10" pathLength={1} />
  </>,
  ai: <>
    <path d="M24 8 41 38H7Z" pathLength={1} />
    <circle className="sigil-node" cx="24" cy="8" r="3.4" pathLength={1} />
    <circle className="sigil-node" cx="41" cy="38" r="3.4" pathLength={1} />
    <circle className="sigil-node" cx="7" cy="38" r="3.4" pathLength={1} />
  </>,
  culture: <>
    <circle cx="18" cy="24" r="12" pathLength={1} />
    <circle cx="30" cy="24" r="12" pathLength={1} />
  </>,
  philosophy: <>
    <path d="M4 24C12 11 36 11 44 24 36 37 12 37 4 24Z" pathLength={1} />
    <circle cx="24" cy="24" r="4.5" pathLength={1} />
  </>,
  aesthetics: <>
    <path d="M24 4 44 24 24 44 4 24Z" pathLength={1} />
    <path d="M24 15 33 24 24 33 15 24Z" pathLength={1} />
  </>,
  reflections: <>
    <circle cx="24" cy="24" r="18" pathLength={1} />
    <path className="sigil-fill" d="M24 6A18 18 0 0 0 24 42Z" pathLength={1} />
  </>,
  none: <path d="M24 9 39 24 24 39 9 24Z" pathLength={1} />,
};

export function Sigil({ category, className = '' }: { category?: Category; className?: string }) {
  return <svg className={`sigil ${className}`.trim()} viewBox="0 0 48 48" width="48" height="48"
    fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
    aria-hidden="true" focusable="false">
    {shapes[category ?? 'none']}
  </svg>;
}
