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

**Verification.** Design, SEO, the production build and 381 Node tests passed. The UX source check passed 103/105 assertions. The two failures still required the original looping beta emblem. CSS was 20,255 bytes, with 386,005 bytes of built BaseLayout CSS. The same desktop probe reported 14 drawable layers and 10 Paint events. The lab heading progressed through 18%, 51% and 91% at the three viewport positions. Offscreen Volume CSS progress was zero. The lowest of 50 desktop and 43 mobile text samples was 6.75:1 and 6.66:1, respectively. Initial 390px controls met the target. Additional keyboard and small-screen checks found a new 36px overflow at 320px (zero on main) and a black 2px focus ring on the beta emblem. Forced-colors inspection also showed a dark LinkText/Highlight pair on the contact CTA. The footer still owned four infinite tint effects and an in-view decorative animation.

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

## Cycle 3 — narrow layout and stable controls

| Defect carried forward | Evidence after Cycle 2 |
| --- | --- |
| Narrow header clipped a control | The 320px document measured 356px wide, with its help target at x312–356. |
| The beta focus ring was too dark | The component's scoped selector still won and produced a black 2px outline. |
| Forced colors applied an unsuitable CTA pair | The Contact label rasterized as RGB 0/0/159 against RGB 55/51/109. |
| Footer still animated | Four tint effects survived in the animation API and the math drawing continued when in view. |
| Existing assertions required the beta loop | UX checks expected a 190ms spin and a permanently active beta animation. |

**Hypotheses A and G, revisited.** The same static light can keep the footer drawing and surfaces readable without continuous animation. Page-linked heading entries and a two-part hero stagger can stay bounded while a two-row header, a visible focus ring and system colors preserve access to controls. Restore the measured card and diagram improvements after those regressions are corrected.

**Change.** Reapplied the slate edges and level diagrams after the revert. Split the header into two rows at 380px and below, reserved room for direct anchors, used the site focus tokens in the emblem's scoped stylesheet, and returned primary CTA backgrounds to the system Canvas in forced colors. Volume uses a still footer drawing and no changing tint. Only the two upper hero groups take part in the load stagger. Updated the two UX assertions to check the retained alpha and gamma motion and beta's static artwork; the existing immersive contract still checks the animated Ω menu versions.

| Metric | Main | Cycle 1 | Cycle 2 (reverted) | Cycle 3 |
| --- | ---: | ---: | ---: | ---: |
| Volume stylesheet, bytes | 27,668 | 17,548 | 20,255 | 21,410 |
| Built BaseLayout CSS, bytes | 391,153 | 383,323 | 386,005 | 387,194 |
| Drawable layers at lab entry, desktop CDP | 40 | 34 | 14 | 14 |
| Paint events at lab entry, median of 3 repeats | 193 | 165 | 12 | 12 |
| Progressing Volume animations during steady scroll past NIR, desktop / mobile | 7 / 7 | 0 / 0 | 0 / 0 | 0 / 0 |
| Of those, progressing outside the viewport | 6 / 6 | 0 / 0 | 0 / 0 | 0 / 0 |
| Visible main elements with computed will-change, hero / lab | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| Lowest sampled contrast, desktop / mobile | 1.31 / 1.31 | 1.31 / 1.31 | 6.75 / 6.66 | 6.75 / 6.66 |
| Node tests passed / failed | 375 / 0 | 378 / 0 | 381 / 0 | 382 / 0 |
| UX source assertions passed | 105/105 | 105/105 | 103/105 | 105/105 |

**Verification.** The production build and source design, UX and SEO checks passed. The finite lab heading entry progressed at 18%, 51% and 91% at the three sample positions. Mobile, touch, narrow mouse, reduced motion, increased contrast and forced colors fell back to level geometry and zero Volume animations. The desktop scroll p95 was 16.8 ms before and after. The 4× CPU-throttled mobile run measured 16.7 ms on main and 16.8 ms after. These timings are limited by the headless refresh rate and are not hardware frame-rate claims.

At 320, 360, 380, 390, 820 and 1280px the document fit the viewport. Across 320, 390 and 1280px, all 121 rendered standalone controls in the default page state measured at least 44 × 44 CSS px. Keyboard tests opened and dismissed both disclosures, verified the 3px cyan rings at 320 and 390px, and switched from Volume to Documentação and back while retaining the lab anchor. The creative landing booted in authorial mode. After switching back, the avatar was paused and there were zero running infinite WAAPI/CSS effects. The forced-colors Contact CTA rasterized at 13.99:1. Standard contrast coverage included 58 desktop and 43 mobile text samples using browser-resolved foregrounds, raster backgrounds, and WCAG relative luminance. Forced-colors evidence for the CTA used rendered pixels because the CSSOM text-fill values do not report the browser's forced paint colors.

| Rubric | Score | Critique |
| --- | ---: | --- |
| Beauty and cohesion | 4 | The shared upper-left light reads clearly, although the narrow header needs a second row. |
| Depth | 5 | The slab edges and raised NIR measurement establish a useful hierarchy with legible faces. |
| Legibility and contrast | 5 | All sampled standard text exceeded 4.5:1, and the forced-colors CTA and beta focus were corrected. |
| Motion economy | 5 | A two-part opening and one heading at a time add entry cues while the ambient work stays still. |
| Modest-device cost | 4 | Layers and paint events fell substantially in Chromium, with real-device validation still outstanding. |
| Static fallback | 5 | The tested static profiles keep the content level, and the smallest viewport keeps all targets in bounds. |
| Portfolio identity | 5 | The palette, prism, emblems, project hierarchy and destination URLs are retained. |

**Decision.** Accept. Mean 4.71. Every item reaches 4, all requested checks match or beat main, and there is no added continuous motion or added animation on touch.

## Ideas set aside and verification limits

- B and H were set aside because a scroll-linked parallax or viewport floor restores large painted surfaces without helping document order.
- D was set aside because main had unused cube rules and no rendered cube; the existing documentation pipeline already supplied the right content to develop.
- F and I were set aside because faded planes and text relief risked legibility for a depth cue already conveyed by edges.
- Pointer-following light and hover/focus movement for C and E were set aside because Volume is a static composition and those inputs add permanent tracking or destabilize reading positions.

Captured the actual locally built Astro output with Playwright Chromium 158. Measurements used CSS viewport profiles, a software GPU for CDP layers and paints, and CPU throttling as indicated. Physical Motorola G35, physical 4 GB desktop, Safari/WebKit, live Cloudflare headers and production deployment were outside this run. External embeds and fonts were blocked in the local browser capture. Checks assert the source SEO and header configuration.

# Beta consolidation (branch `feat/volume-beta-20261128`)

## Start

Effective base: `origin/main` at `f2f1815`, which already contains v3 (PR #356, `eaca21d`). An earlier attempt branched from a stale local `main` and rebuilt work v3 had already done; that branch (`feat/volume-beta-consolidacao-20261128`) is obsolete and was not used.

Decisions from the original design reviewed against v3:

- **Returns:** the elevation model with a lit rim, a side face and a cast shadow. v3 expressed depth with one flat slate edge; the faces were what let planes read as distinct at rest.
- **Evolves:** the static lit cube. v3 removed the unused cube rules, and no cube is reintroduced. The idea became two concrete forms: the prism well (a recess cut into the Sobre plane) and the raised NIR measurement step.
- **Only adds cost:** hover and pointer-driven translation, the fixed floor and the animated ambient layer. v3 removed them and they stay out.

Baseline checkout results (no `node_modules` in this environment):

| Check | Result |
| --- | --- |
| `npm run build` | Fails: Astro is not installed, so no real build exists for this branch here |
| `check:design` / `check:ux` / `check:seo` | PASS (22 tokens, 5 ratchets) / 105 of 105 / PASS |
| `node --test tests/*.test.mjs` | 212 passed, 67 failed. Every failure is a missing package (for example `three`), identical before and after the changes |
| Captures | A static harness transpiles the `.astro` pages to HTML with the real stylesheets and drives Playwright Chromium. Scripts are dropped and external embeds absent |

## Cycle 1 — neutral mineral base, side faces, recesses

| Defect | Evidence on v3 |
| --- | --- |
| Section-tinted fills made each section its own colour field | `--tone-bg` fills on every plane in the Sobre, Laboratório and Método captures |
| Planes have one uniform bottom edge | The slate edge reads as an underline, not a face lit from the upper left |
| Evidence tray and prism are flat | The tray and the image sit at the same level as the slab around them |
| Outside faces clipped | v3 `overflow: clip` on the section containers cuts shadows |

**Hypothesis.** A shared neutral mineral gradient with the hue carried only by the rim, side face and edges will read as one material, and the planes will separate at rest without added layers.

**Change** (`902d654`). Added `--e-mineral`, `--e-mineral-part`, `--e-shade`, `--tone-edge`, `--tone-edge-far` and `--tone-rim`. Level 1 slabs use a lit rim top-left, two stacked side faces and a cast shadow. Level 2 parts are thinner. The tray and the prism well are recessed with a lit lower and right lip. `overflow-clip-margin` keeps the faces visible.

Measured, harness, 1280 / 390: running animations 4 / 0, none infinite, none outside transform and opacity; box-shadow elements 33 → 36; backdrop-filter elements 6 → 6; Volume stylesheet 21,410 → 23,031 bytes. Checks unchanged against baseline.

Scores: identity 4, depth 4, cohesion 4, legibility 4, motion 5, performance 4, mobile fallback 2. The fallback score was assigned later, once the audit in cycle 3 found that removing borders left no edge in increased contrast and forced colors. Mean 3.86.

**Decision.** Keep, with the fallback defect carried forward.

## Cycle 2 — Method sheets and NIR measurement depth

| Defect | Evidence |
| --- | --- |
| Four tinted cards read as a grid, not a sequence | `cap/c1/volume-d-steps.png`: equal gaps and no ordering cue |
| Method text touches the card edge | `eink.css` sets `padding: 1.25rem 0 0 !important` on the steps |
| The NIR measurement step has no depth without motion | The advance is `translateZ` inside the desktop-only gated block, so touch and reduced motion see a flat amber chip |

**Hypothesis.** Lapping the four existing steps with descending `z-index` shows the order and the light direction. A static level-3 face on the measurement step will make it stand proud in every profile while the six labels stay legible at 390.

**Change** (`df6261e`). Sheets lap by `--lap: var(--space-3)`, and extra padding keeps text out of the lap. Narrow screens stack one column and lap vertically. Diagram steps use the shared mineral base. The measurement step gets static side faces. Contract tests cover the mineral base, sheet order and static depth.

Measured: sheet 1 over sheet 2 laps 12px at 1280, and 12px vertically at 390 and 320. The measurement step transform is `translateZ(12px)` only on the eligible desktop and `none` under reduced motion, forced colors, increased contrast and touch. Text contrast on the mineral part is 13.6:1 for ink, 7.6:1 for soft ink and at least 7.2:1 for the hues. The amber step label is 10.8:1. `check:*` unchanged, Node tests 212 / 67, the contract file 7 / 0.

Scores: identity 4, depth 4, cohesion 4, legibility 5, motion 5, performance 4, mobile fallback 3. Mean 4.14.

**Decision.** Keep.

## Cycle 3 — Sobre alignment and the fallback regression

| Defect | Evidence |
| --- | --- |
| Sobre columns start on different lines | The left eyebrow measured 256 and the right 272 at 1280, with the left column inset 48px |
| The prism has no visible lip | The black image merges with the plane |
| No edge in increased contrast or forced colors | `border: 0` from cycle 1; shadows are not drawn in forced colors |
| Sheets double-outline in forced colors | The lap shows two outlines |

**Hypothesis.** One start line and one content edge will align the reading blocks. Real borders in the two profiles will keep every plane readable as a shape.

**Change** (`1228490`). Both Sobre columns start at 256 and share the content edge. The prism gets a lit lip. Increased contrast adds `1px solid var(--e-line)` to planes. Forced colors adds `1px solid CanvasText`, a 3px `Highlight` border on the measurement step and `--lap: 0px`.

Measured: forced-colors and increased-contrast captures keep the plane hierarchy and the step order (`cap/c3/volume-d-steps-forced.png`, `-contrast.png`). The document fits at 320, 390 and 1280. Running animations are 0 in reduced motion, forced colors, increased contrast and touch. `check:*` unchanged, the contract file 12 / 0.

Scores: identity 4, depth 4, cohesion 4, legibility 5, motion 5, performance 4, mobile fallback 4. Mean 4.29.

**Decision.** Keep.

## Cycle 4 — status chip

The audit found the status dot touching its label in the Laboratório capture, on v3 too. Display and gap fix (`39e492b`). Scores unchanged, mean 4.29.

## Final state

| Metric | v3 (`f2f1815`) | Branch |
| --- | ---: | ---: |
| Volume stylesheet, bytes | 21,410 | 27,286 |
| Running animations, 1280 / 390, harness | 4 / 0 | 4 / 0 |
| Infinite animations | 0 | 0 |
| Box-shadow elements, 1280 | 33 | 36 |
| Backdrop-filter elements | 6 | 6 |
| Contract tests | 7 | 13 |
| `check:design` / `check:ux` / `check:seo` | PASS / 105 / PASS | PASS / 105 / PASS |
| Node tests | 212 / 67 (environment) | 218 / 67 (environment) |

**Stopping decision.** Every item reaches 4 and the checks match the baseline. The mean of 4.29 misses the 4.3 target by 0.01, so the stop rule is not strictly met. Work stopped at cycle 4 because the remaining gain needs evidence this environment cannot produce.

## Open items

- The Method diagrams (`.method-flow`) are hidden in Volume by `eink.css` and `section-scenes.css`, and have been since before v3. This run did not unhide them, because that changes Volume's content, not its surfaces. Whether to show them is a product decision.
- The 320px header capture in the harness is identical to v3 and shows an oversized Ω emblem. The harness drops the component scripts, so it cannot support a conclusion about the narrow header. The v3 real-build evidence is the only evidence for it.
- The harness reported one standalone control under 44 × 44 (`serious-omega-entry`, 10 × 23). That is probably the dropped-script artifact. Not confirmed in a real build.
- Side faces are 3 to 6px in the dark theme. They are visible in 1x captures but subtle, and have not been judged on a physical screen.
- No real build, no CDP layer or paint counts and no physical device in this run. Layer and paint figures from v3 are not reproduced here and are not claimed.
