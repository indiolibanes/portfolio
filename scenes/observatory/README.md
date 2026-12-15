# Sophia's lunar observatory

Studio loads the scene directly when it enters the viewport. The same viewer also runs as a standalone page at `/observatory/sophia`. Run `npm run build:observatory` to generate the standalone HTML and its embedded assets. The dev and production commands run this step automatically.

- `routine.mjs` defines the 11-second choreography and the offsets inherited from PR #401.
- `sophia.mjs` applies the routine to the seated model and facial morph targets.
- `platform.mjs`, `sky.mjs` and `textures.mjs` construct the telescope, podium and sky.
- `observatory.mjs` renders the scene and handles camera input for both entry points. `standalone.mjs` and `template.html` supply the standalone page.

The compressed GLB is the byte-for-byte public model embedded in PRs #400 and #401. The routine test checks recovered frame samples and continuity at 60 samples per second. After building, `node scripts/studio-smoke.mjs` checks lazy loading, reduced motion and scene input in Chromium.
