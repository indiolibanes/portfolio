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

## Prompt for Flow / Veo (v2)

The first take failed because the prompt described clothes, ribbons and hair
that Sophia does not have, and asked for a sideways walk. She is a fur-only fox
mascot, and she approaches the viewer in depth, along the centre line.

### Step 1: views of the character

Flow takes a few reference images. Generate extra views from the canonical
front image first, then use all of them as ingredients.

```text
Use the attached image as the exact character reference. Generate the same character with identical proportions, fur, colours and golden star marks, full body on the same plain off-white background, neutral standing pose with the arms slightly away from the body: (A) three-quarter view turned 35 degrees; (B) full back view showing the back of the ears and the entire tail. She is fur-only: no clothes, no hair, no ribbons, no accessories.
```

### Step 2: the loop

Ingredients: front, three-quarter and back views. 16:9, highest quality, audio
off. Generate several takes and keep the best. If the clip is capped at 8 s,
multiply every timing by 0.8.

```text
A 10-second seamless-loop animation. Locked-off static camera at eye level, 16:9. No cuts, no zoom, no camera shake, no pan, no dolly. Silent.

CHARACTER: Sophia, exactly as in the attached reference images. Do not redesign her. She is a fur-covered fox character, an animal mascot, not a human. She wears NO clothes, NO robe, NO sash, NO ribbons, NO jewelry. She has NO hair, NO hairstyle, NO bangs, NO bob cut. Her only accessory is the camera described below.
- Proportions: chibi, standing upright on two legs; the head is about one third of her total height; slender small body; short legs; very large ears; a huge tail.
- Fur: warm cream white, slightly peach in the shadows, dense and soft, built from layered feather-like tufts. The whole head, including the top, is covered by the same short fluffy cream fur as the face, with only a small soft tuft of fur between the ears. A big fluffy heart-shaped ruff of fur covers her neck and chest.
- Ears: very tall, wide at the base, sharply pointed. The back of each ear is deep indigo-navy fading softly to cream towards the base; the inside is lined with layered, wing-like cream feather tufts. The ears are expressive and move independently.
- Face: short snout; large almond-shaped amber-gold eyes with thick dark-brown upper eyeliner and a small outward flick; warm golden-orange eyebrows; a small dark-brown triangular nose; a tiny closed cat-like smile; a faint blush on the cheeks.
- Forehead mark: a golden four-pointed star in a tall diamond shape, with a smaller golden four-pointed sparkle above and another below it, forming a vertical chain of three.
- Arms: slim, cream fur. The hands are deep indigo-navy mitten-like paws with small pads.
- Legs: cream thighs; the lower legs and feet are deep indigo-navy fur like soft boots, fading into cream at the knees; a small golden four-pointed star on the front of each lower leg; the feet are paws with pale toe pads.
- Tail: enormous and fluffy, curving up behind her. Cream white at the base and underside; the outer sweep is deep indigo-navy with a swirl at the top. A golden constellation (thin dotted golden chains with small beads and three or four softly glowing golden four-pointed stars) is drawn over the navy part.
- Look: polished, high-quality stylised 3D animation that keeps the reference's soft layered fur. Warm, storybook feeling. Gentle fur motion. Not photorealistic.

PROP: a small vintage twin-lens reflex camera with a waist-level viewfinder: ivory-cream body, deep indigo leather panels, gold lens rings. It hangs from a short strap around her neck at chest height from the start.

SETTING: a calm violet night. Sky: a smooth gradient from #0b0718 at the top to #2a1458 near the bottom, with a few tiny faint white stars. Ground: a soft misty violet glow fading into the sky, no hard horizon line, no objects, no text. Sophia casts a very soft contact shadow. The backdrop never changes.

COMPOSITION: everything happens on the exact centre line of the frame. Keep all action inside the central horizontal band (between 25% and 75% of the frame height), because the clip will be cropped to a wide strip.

ACTION (approximate timings):
0.0-0.6s: the scene is empty.
0.6-3.4s: APPROACH IN DEPTH. Sophia appears very far away and tiny (about 8% of the frame height) in the misty distance at the centre, facing the viewer, and walks straight toward the viewer along the centre line. Small, bouncy, slightly waddling steps; her arms swing gently; the camera swings a little on its strap; the tail sways side to side and shows beside her body; her ears bounce with each step. She grows steadily larger and her feet move lower in the frame, until she stops at the centre with her feet at about 72% of the frame height and her total height about 45% of the frame height. She never walks sideways and never crosses the frame.
3.4-4.0s: she stops; her ears pivot forward; she tilts her head and blinks, curious.
4.0-6.0s: ADJUSTING THE CAMERA. She lifts the camera to chest level with both paws and looks down into the top viewfinder (her face stays visible, the lens points at the viewer). Her right paw turns the focus knob on the side of the camera while her left paw steadies it. She takes one tiny step forward and one tiny step back to frame the shot; her tail lifts and curls; her ears flick as she concentrates.
6.0-6.6s: SHUTTER. She raises her eyes to the viewer, gives a small confident smile and presses the shutter button with her right paw. Only a tiny glint on the lens. NO flash, NO brightening, NO exposure change.
6.6-7.4s: she lowers the camera against her chest, a pleased smile, ears perk up, one little happy bounce, tail swish.
7.4-8.0s: she turns around on the spot, about 180 degrees, her tail sweeping in a wide arc, so that we see the back of her ears and the whole tail.
8.0-9.5s: EXIT IN DEPTH. She walks straight away from the viewer toward the misty centre of the horizon with a springy walk, tail held high and swaying, glancing back over her shoulder once. She shrinks steadily with distance and fades into the violet mist.
9.5-10.0s: the scene is empty again, identical to the first frame.

AVOID: hair, hairstyle, bangs, human features, clothes, robe, kimono, sash, ribbons, jewelry, extra accessories, extra characters, text, subtitles, logos, watermarks, flashes, camera movement, cuts, walking left to right or sideways, extra limbs or fingers, motion-blur smearing, any change to her design or colours, photorealism.
```
