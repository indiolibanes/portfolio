# Sophia's lunar observatory

Run `npm run build:observatory` to generate `public/observatory/sophia.html`. The dev and production commands run this build automatically. The generated standalone page includes the Three.js bundle, poster and model. Studio keeps the poster in place until the visitor opens the viewer.

- `routine.mjs` defines the 11-second choreography and the offsets inherited from PR #401.
- `sophia.mjs` applies the routine to the seated model and facial morph targets.
- `platform.mjs`, `sky.mjs` and `textures.mjs` construct the telescope, podium and sky.
- `observatory.mjs` handles rendering, playback and camera input. `template.html` contains the viewer UI.

The compressed GLB is the byte-for-byte public model embedded in PRs #400 and #401. The poster is the existing `public/observatory/poster.webp`. The routine test checks frame samples recovered from PR #401 and continuity at 60 samples per second. After building, `node scripts/studio-smoke.mjs` checks loading on demand, reduced motion and the viewer controls in Chromium.
