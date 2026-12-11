# Profile card scenes

The home page has two profile cards. Each one has a 150 px scene strip on top
(120 px on phones).

| Card | Scene | Status |
| --- | --- | --- |
| Documentation | Index cards drift in, settle into a category tree, branches light up, a scan sweeps across. SVG + CSS, no text. | Live |
| Creative | Sophia photo-shoot loop (video). Until the video exists: drifting stars, a breathing violet glow and a camera flash once per 10 s. | Placeholder live, video pending |

Both scenes pause their animation when off screen, rest on a static frame with
`prefers-reduced-motion`, and the video is never fetched with reduced motion,
data saver, a hidden tab or an off-screen card (`src/scripts/profile-scenes.mjs`).

## Wiring the Sophia video

1. Put the files in `public/assets/profile-scenes/`.
2. Set `PROFILE_SCENE_VIDEO` in `src/config.ts`:

```ts
export const PROFILE_SCENE_VIDEO = {
  webm: '/assets/profile-scenes/sophia-photo.webm',
  mp4: '/assets/profile-scenes/sophia-photo.mp4',
  poster: '/assets/profile-scenes/sophia-photo-poster.webp',
  flashAt: 4.3, // seconds into the loop when the shutter fires (CSS flash)
};
```

The placeholder hides only once the first frames are playing. The flash is CSS,
so the video itself must not contain a flash.

## Encoding

Source: the best MP4 exported from Flow. Target: 960 px wide, 24 fps, no audio,
about 1 MB per file.

```sh
ffmpeg -i source.mp4 -an -vf "scale=960:-2,fps=24" -c:v libvpx-vp9 -crf 36 -b:v 0 -row-mt 1 sophia-photo.webm
ffmpeg -i source.mp4 -an -vf "scale=960:-2,fps=24" -c:v libx264 -preset slow -crf 27 -pix_fmt yuv420p -movflags +faststart sophia-photo.mp4
ffmpeg -i source.mp4 -ss 4.3 -frames:v 1 -vf scale=960:-2 -c:v libwebp -quality 80 sophia-photo-poster.webp
```

The first and last frames must both be the empty backdrop so the loop closes;
a short cross-fade between them hides any drift.

## Crop safety

The strip is about 2.1:1 on desktop and 3.2:1 on phones, while Flow outputs
16:9. The video uses `object-fit: cover`, so the top and bottom are cropped.
Keep all action inside the central horizontal band (25-75 % of the height) and
the central 85 % of the width.

## Prompt for Flow / Veo

Use 3-4 reference images of Sophia (front, three-quarter, back) as ingredients,
16:9, highest quality, audio off. Generate several takes and keep the best.
If the tool caps clips at 8 s, use this timeline as is; for 10 s stretch each
step by 1.25.

```text
An 8-second seamless-loop animation. Locked-off static camera, 16:9, medium-wide shot at eye level. No cuts, no zoom, no camera shake, no panning. Silent.

CHARACTER (use the attached reference images and keep her design exactly consistent): Sophia, a small fluffy white-and-cream fox girl with large pointed ears tipped in deep navy blue, golden amber eyes, a tiny golden four-pointed star mark on her forehead, red silk ribbons in her hair, a white ceremonial robe with gold embroidery and a red sash with a small gold charm, navy-blue paws and boots, and a big fluffy tail fading from white to deep navy blue with a constellation of tiny golden stars. Polished, stylised 3D-render look with soft, gentle fur motion.

SETTING: an empty, flat deep-violet night backdrop, a gradient from #170c30 at the bottom to #0b0718 at the top, with a few tiny faint stars and a soft violet glow at the bottom edge. No floor line, no props except the camera she carries. The backdrop stays identical and static for the whole clip.

COMPOSITION: keep all action inside the central horizontal band of the frame (between 25% and 75% of the frame height) and inside the central 85% of the width, because the clip will be cropped to a wide strip. Sophia is about 45% of the frame height when fully visible.

ACTION (approximate timings):
0.0-0.5s: the scene is empty.
0.5-2.5s: Sophia walks in from the left edge along a small curved path toward the viewer, soft steps, tail swaying, getting slightly closer until she stands left of center, looking curious.
2.5-4.0s: she lifts a small vintage camera (cream and brass body, navy leather, round lens) in both paws, looks through the viewfinder, tilts her head and twists the lens ring to adjust it, ears twitching with concentration.
4.0-4.5s: she aims the lens straight at the viewer and presses the shutter button with her thumb. Only a tiny glint on the lens. NO flash, NO brightening, NO exposure change.
4.5-5.3s: she lowers the camera with a small pleased smile, ears perk up, one little happy bounce.
5.3-7.4s: she turns and walks away to the right, tail swaying, and leaves the frame completely.
7.4-8.0s: the scene is empty again, identical to the first frame.

MOOD: charming, calm, unhurried, premium. Soft front-left key light with a subtle violet rim light.

AVOID: text, subtitles, logos, watermarks, extra characters, extra limbs or fingers, camera movement, cuts, flashes, motion-blur smearing, any change to her outfit or colours, a visible floor line, humans, photorealism.
```
