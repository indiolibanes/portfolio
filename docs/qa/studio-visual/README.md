# Studio visual verification

Both Studio changes from PRs #395 and #396 were present on the base branch. The captures use the built `/studio/` route in Playwright with Chromium 158 and ANGLE/SwiftShader. A deterministic animation-frame clock advanced in steps of at most 72 ms and held the canvas at each capture. Labels show the nominal time in milliseconds. Front and oblique views were reviewed.

| Check | Observation |
| --- | --- |
| Jazz | The arms open between footfalls and the shoes settle on the beat in both directions. The original timing was retained. |
| Moonwalk | The arms counter the feet front to back. The head keeps a three-quarter view towards the audience when the body turns in either direction. The arm sign and the 0.45 head counter-turn were retained. |
| Shoes and trousers | The lifted heel pushed against the original long cuff in profile. The raised cuff and the separate white sock follow the shin and foot respectively. The lifted shoe stays clear of the cuff in the sampled frames. |
| Silver glove | The single glove reads as silver against the blue opposite paw and picks up discrete glints under the key light. The shader keeps a matte cloth base and uses no emissive effect. |
| Queue | Jazz requested during Moonwalk was outlined and announced as next. The active state changed after Moonwalk ended and the queue indicator cleared. |

[![Jazz, eight samples](jazz.webp)](jazz.webp)

[![Moonwalk, eight samples](moonwalk.webp)](moonwalk.webp)

[![Moonwalk active with Jazz queued](queued-dance.webp)](queued-dance.webp)

[Watch the Studio entrances](entrances.webm). The screencast shows the intro highlight, the Method rail and its steps, then Path. Long pauses between captures are trimmed. The browser test holds back the enhancement scripts until first contentful paint and checks that the unplayed styles are already in place. It then verifies transition events in reading order.

The browser check covers the native radio group's arrow keys, its accessibility-tree description, the English toggle, visible keyboard focus, the contextual links in both directions and the production CSP. The 390 px night view showed a 5.54:1 text-to-highlight contrast. Studio loaded its self-hosted fonts in the browser, with no Google Fonts requests from the page. The new Studio art is three lazy WebP files and does not instantiate a second 3D scene.

## Lighthouse

Local production build with Lighthouse 13.1.0, Chrome mobile emulation, simulated slow 4G (150 ms RTT and 1,600 Kbps), and 4× CPU slowdown. These two runs are for the poster fallback with WebGL disabled.

| Metric | Before the WebGL check | After the WebGL check |
| --- | ---: | ---: |
| Performance | 31 | 79 |
| Largest Contentful Paint | 6.8 s | 4.2 s |
| Transfer size | 1,628 KiB | 835 KiB |
| Three.js transfer | 720 KiB | 0 KiB |
| Accessibility | 100 | 100 |
| SEO | 100 | 100 |

The Studio checks for an allocated WebGL context before importing the 3D runtime. The separate Lighthouse attempt with SwiftShader terminated before producing a valid 3D score. Physical Android testing remains open.

`npm run check`, `npm run build` and `node scripts/studio-smoke.mjs` passed locally. The Studio browser check is part of the Portfolio build workflow.
