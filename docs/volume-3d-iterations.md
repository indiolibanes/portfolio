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

## Cycle 2 — slab edges and level diagrams

| Defect carried forward | Evidence after Cycle 1 |
| --- | --- |
| Cards lacked an edge | The desktop laboratory capture showed adjacent large planes with essentially the same profile. |
| Diagram tilt on touch | The 390px flow still had a CSS 3D transform in the static media profiles. |
| Muted text on bright tiles | Four pipeline sublabels tested below 4.5:1, with a low of 1.31:1. |
| Broken scroll source and residual loops | The local scroll container froze the new heading timeline. Header WAAPI still registered infinite effects. |
| Hit areas and focus | Mobile header contained a 32px help control, and desktop project links measured 18px high. |

**Hypotheses C and E.** A solid lower edge under cards will distinguish depth from the background with no animation. A connected, shallow-projection NIR flow and a pipeline with matching text colors will improve reading order and contrast. Both should remain level and stable on touch. Restore the page-linked heading entry and measure inherited header effects and target sizes as part of the accessibility and motion contract.

**Change.** Added card edges, connected NIR steps and tonal map tiles, aligned pipeline steps, gated projection, fixed the scroll source, quieted inherited header loops in Volume, and standardized sampled hit areas. Enabled content visibility on fixed-aspect cover frames.

**Verification.** Design, UX, SEO, the production build and 381 Node tests passed. CSS was 20,255 bytes, with 386,005 bytes of built BaseLayout CSS. The same desktop probe reported 14 drawable layers and 10 Paint events. The lab heading progressed through 18%, 51% and 91% at the three viewport positions. Offscreen Volume CSS progress was zero. The lowest of 50 desktop and 43 mobile text samples was 6.75:1 and 6.66:1, respectively. Initial 390px controls met the target. Additional keyboard and small-screen checks found a new 36px overflow at 320px (zero on main) and a black 2px focus ring on the beta emblem. Forced-colors inspection also showed a dark LinkText/Highlight pair on the contact CTA. The footer still owned four infinite tint effects and an in-view decorative animation.

| Rubric | Score | Critique |
| --- | ---: | --- |
| Beauty and cohesion | 4 | The quiet header and card edges agree with the static light, with little spacing to spare at phone widths. |
| Depth | 5 | The card edges and measurement plane convey hierarchy with grounded, mostly level text. |
| Legibility and contrast | 4 | Sampled standard colors passed, but the contact CTA is hard to read in forced colors. |
| Motion economy | 4 | The live heading entry stays bounded, but footer tint still animates globally. |
| Modest-device cost | 4 | The layer and paint reductions are measurable in Chromium; footer work remains. |
| Static fallback | 3 | The 320px help button overflows, and the beta emblem uses a dim black focus ring. |
| Portfolio identity | 5 | The prism, mode emblems and section palette retain their hierarchy. |

**Decision.** Mean 4.14. Revert the implementation commit because of the 320px layout regression. Retest the slab and diagram improvements with a narrow header layout, corrected focus/forced colors and a static footer in Volume.
