# Volume (β) implementation iterations

## Baseline

Clean main checkout at `97b235a` (November 28, 2026). BaseLayout loads the `data-serious-mode='true'` flat reset in `mono-modes.css` before `volume-3d.css`. `npm ci`, `npm run build`, design, UX, SEO, and 375 Node tests passed. Built pages were served locally and captured with Playwright/Chromium 158 at 1280 × 900 and 390 × 844. The excerpts below distinguish Volume CSS animations from inherited shared-component motion.

## Cycle 1 — shared light and bounded entries

| Defect | Evidence on main |
| --- | --- |
| Permanent ambient paint exposure | Fixed body background, masked fixed floor, animated 60vw ambient pseudo-element, and 18px header glass. |
| Offscreen work | Seven progressing Volume animations during the same lab scroll on desktop and mobile. Six were running outside the viewport. |
| Competing entrances | Nine hero animations, plus large section and nested child selectors for scroll entries. The built scroll rules did not progress at the lab entry. |
| Flat or unstable depth | Header art and color drift dominated the desk. The entire six-step NIR flow was tilted and each step moved separately. |
| Fragile fallback | Contrast and forced-colors still registered Volume animations. The deploy sublabel measured 1.31:1 and three other pipeline sublabels measured 4.10:1. |

**Hypotheses A and G.** An upper-left static wash and shared shadow direction will organize the surfaces and reduce repaint/layer exposure. A three-part hero stagger and short, fully opaque heading entries will reduce the laboratory scroll peak and eliminate offscreen continuous work. Test both against built-page captures and Chrome DevTools Protocol measurements.

**Change.** Removed the drift and the document-wide fixed floor, shared shadow direction across panes, made header backing solid, removed unused cube styles, and replaced nested/decorative motion with bounded CSS entries.

| Metric | Main | Cycle 1 |
| --- | ---: | ---: |
| Volume stylesheet, bytes | 27,668 | 17,548 |
| Built BaseLayout CSS, bytes | 391,153 | 383,323 |
| Volume CSS animations progressing, lab scroll desktop / mobile | 7 / 7 | 0 / 0 |
| Offscreen Volume CSS progress, same scroll | 6 / 6 | 0 / 0 |
| Visible main elements with computed will-change, hero / lab | 0 / 0 | 0 / 0 |
| Desktop lab-entry drawable layers, CDP software GPU sample | 40 | 34 |
| Desktop lab-entry Paint events, fixed scroll probe | 197 | 181 |
| Lowest sampled text contrast, desktop / mobile | 1.31 / 1.31 | 1.31 / 1.31 |
| Node tests passed / failed | 375 / 0 | 378 / 0 |

Design, UX, SEO and the production build passed. Tested opt-out profiles included reduced motion, increased contrast, forced colors, touch, and narrow mouse. The new scroll rule was recognized by the browser but the lab heading's timeline was tied to an ancestor with `overflow: hidden`, so the heading entry did not progress. A script-owned header pass still registered 23 infinite animations in the global API, which can also count elements hidden by layout.

| Rubric | Score | Critique |
| --- | ---: | --- |
| Beauty and cohesion | 4 | The main planes share a clear light direction, but the animated header pattern still draws the eye. |
| Depth | 3 | The cards read as single surfaces and the tilted diagram has the strongest volume even on touch. |
| Legibility and contrast | 3 | The mint deploy tile still has a gray sublabel at 1.31:1 and three nearby sublabels miss 4.5:1. |
| Motion economy | 4 | The recurring canvas-sized movement is gone, but the scroll entry is inert in the built lab. |
| Modest-device cost | 4 | The sampled layers and paints fell, while inherited header work is still present. |
| Static fallback | 3 | CSS entries are off but the diagram stays skewed and min target sizes still fall short. |
| Portfolio identity | 5 | Existing hues, prism, mode emblems, content and routes are visible in the original hierarchy. |

**Decision.** Retain the measured static-light and offscreen savings. Mean 3.71. Continue with tangible, static edges, readable diagrams and the remaining accessibility and runtime fixes. Verify the timeline against the actual viewport.
