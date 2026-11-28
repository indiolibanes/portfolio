# Volume (β) iterations

Registry of the improvement cycles on the three-dimensional mode. Each cycle:
evidence, hypothesis, commit, metrics, scores, decision. Read the previous
entry before starting the next one.

## Base

- Base: `main` at `97b235a`, which already contains Volume v2 (PR #349).
- The v3 branch `feat/volume-3d-v3-20261128` (commit `eaca21d`) named in the
  brief does not exist in this repository or on `origin`, and neither did this
  file. Nothing was lost to build on: the performance and accessibility work
  attributed to v3 could not be inspected and is treated as absent.
- Decisions from the original design (v1/v2), reviewed:
  - **Return:** one directional light and real depth cues. v1 had perspective
    and a cube but no consistent light; v2 spread tinted gradients instead.
  - **Evolve:** section hue. In v2 it filled every surface (amber, blue,
    violet panels), which blurred the line with Creative. It moves to edges,
    rims, secondary surfaces and informative highlights.
  - **Drop:** continuous motion (background drift, cube spin, step bobbing)
    and `background-attachment: fixed`. They cost paint on every frame or
    scroll and the brief excludes them.
- Checkout baseline (no `node_modules`, so no `astro build`):
  `node --test tests/*.test.mjs` 205 pass / 67 fail (the 67 predate this work);
  `check:design` 3 pass; `check:ux` 0 fail; `check:seo` PASS.
- Verification harness: `astro build` cannot run here (npm registry blocked), so
  captures come from a small stand-in that renders the `.astro` templates to
  static HTML with the real CSS. It cannot run page scripts, load web fonts or
  render the Percurso timeline and music player faithfully. Conclusions about
  layout, light and depth at rest hold; conclusions about scripts, fonts, real
  paint cost and physical devices do not.

## Cycle 1: one light, depth in levels

**Evidence.** In the baseline captures the planes read as tinted gradient panels
with straight-down blurred shadows; the 3D impression came from the cube and the
floor, not from the content. Three loops ran forever (7 infinite animations),
and the body used a fixed background.

**Hypothesis.** If every surface gets a lit rim (top and left), a side face
(bottom and right) tinted by the section hue, and a contact shadow thrown down
and to the right, and fills become neutral, then planes, parts and recessed
windows are distinguishable in a still capture, and the section tone survives on
the edges.

**Change.** `src/styles/volume-3d.css`: light and elevation tokens; level 1
slabs (4 + 4 px side face), level 2 parts (3 + 2 px), recessed evidence tray,
neutral mineral fills, static light pool and neutral floor grid, cube faces
differing by luminance only and standing still, diagram steps as lit slabs with
the measured step advanced toward the light, hover as a translate only.

**Metrics (390 px, harness).**

| | before | after |
| --- | --- | --- |
| infinite animations | 7 | 0 |
| body background attachment | fixed ×4 | scroll |
| scroll-driven animations | 79 | 79 |
| elements with `will-change` | 20 | 20 |
| elements with a box-shadow | 24 | 34 |
| backdrop-filter elements | 6 | 6 |
| `volume-3d.css` | 27.7 KB | 28.4 KB |
| animated properties | transform, opacity | transform, opacity |

Contrast (computed): body ink on plane 14.3:1; tonal chip text on chip 8.1–8.3:1;
eyebrow tone on plane 11.7–13.5:1; dark text on the lit step fill 9.0–12.7:1.

**Open after this cycle.** The cover image and the project/evidence pair have
not been reworked yet; the 79 scroll-driven entries are unchanged; the Método
steps are four separate slabs, not a sequence.
