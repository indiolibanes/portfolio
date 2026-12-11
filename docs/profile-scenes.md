# Profile card scenes

The home page has two profile cards. Each one has a scene strip on top
(150 px tall on desktop, 120 px on phones).

| Card | Scene | Status |
| --- | --- | --- |
| Documentation | Index cards drift in, settle into a category tree, branches light up, a scan sweeps across. SVG + CSS, no text. | Live |
| Creative | Sophia photo-shoot loop (video) over a full-moon night. Without the video: drifting stars, a breathing violet glow and a camera flash once per 10 s. | Live |

Both scenes pause their animation when off screen. With `prefers-reduced-motion`
or data saver the creative card shows the still poster and never downloads the
video. The video is also held back until the page has loaded, the card is on
screen and the tab is visible (`src/scripts/profile-scenes.mjs`).

## The Sophia loop

Files in `public/assets/profile-scenes/`, wired in `PROFILE_SCENE_VIDEO`
(`src/config.ts`):

| File | Size | Notes |
| --- | --- | --- |
| `sophia-night-loop.webm` | ~700 KB | VP9, used when the browser plays it |
| `sophia-night-loop.mp4` | ~540 KB | H.264 fallback (Safari / iOS) |
| `sophia-night-poster.webp` | ~35 KB | still frame for reduced motion and data saver |

The loop is 6.9 s, 24 fps, 1728 x 480 (3.6:1), no audio. `flashAt` (2.62 s) is
the second where the CSS flash starts, just before the camera glint at 2.69 s.
The video itself already contains a small glint on the lens and the sunglasses.

### Why the video is 3.6:1

The generator outputs 16:9 and Sophia fills almost the whole frame height, but
the strip is 2.1:1 on desktop and about 3:1 on phones. With `object-fit: cover`
a 16:9 clip would cut her ears or her sneakers. So the sky is extended to the
left and right: the video is a 3.6:1 canvas with the original frame in the
middle, and `cover` only ever trims the sides, never the top or bottom.

### Re-making it from a new take

```sh
python3 -I scripts/profile-scene/build_loop.py take.mp4 /tmp/out --start 3.75 --end 11.0
```

This trims the clip, cross-fades the empty tail into the head so the loop
closes, extends the sky and writes `/tmp/out/master.mkv` (lossless) and
`poster.png`. Pick `--start` as the second where she is standing at full size,
and `--end` where the backdrop is empty again. Then encode:

```sh
VF="scale=out_color_matrix=bt709:out_range=tv,format=yuv420p"
CT="-colorspace bt709 -color_primaries bt709 -color_trc iec61966-2-1 -color_range tv"
ffmpeg -i master.mkv -vf "$VF" $CT -c:v libvpx-vp9 -b:v 0 -crf 36 -deadline good -cpu-used 2 -row-mt 1 -tile-columns 1 -g 120 -an sophia-night-loop.webm
ffmpeg -i master.mkv -vf "$VF" $CT -c:v libx264 -preset medium -crf 28 -profile:v high -movflags +faststart -an sophia-night-loop.mp4
python3 -c "from PIL import Image; Image.open('poster.png').convert('RGB').save('sophia-night-poster.webp','WEBP',quality=74,method=6)"
```

Set `flashAt` to the glint second minus `--start`. To find the glint, count the
near-white pixels around the camera per frame; it peaks for about 4 frames.

The script needs an empty backdrop in the first frames (used as the sky plate)
and the moon at least ~190 source px from the right edge of the 16:9 frame.

## Prompts used (Omni, with the dressed reference views attached)

Lessons from the takes:

- Write what she wears and the prop; never describe hair, robes or ribbons. She is
  a fur-only fox.
- Clothes must be flat manufactured fabric (nylon, twill, leather, ripstop). Sheer,
  feathery or petal-like clothes read as more fur.
- The generator ignored the size limit and let her walk up to almost the full
  frame height, so the approach was cut in post (the loop starts when she has
  stopped). The prompt below still asks for the approach.
- Do not ask for a flash: the glint is enough and the CSS flash adds the burst.

### Step 1: dressed reference views

Generate the front view from the clean character image, then the three-quarter
and back views from the dressed front view.

```text
Use the attached image as the exact character reference. Dress her in the outfit below without changing anything else about her: same proportions, fur, colours, ears, golden star marks, face and tail. Full body, same plain off-white background, neutral standing pose with the arms slightly away from the body.

IMPORTANT: every garment is real manufactured fabric, clearly different from her fur: smooth, flat, hard-edged, with visible stitching, zippers, snaps and seams. No clothing may look furry, feathery, fluffy or translucent.

OUTFIT:
- A backwards snapback cap: white cotton twill crown with sky-blue (azul celeste) side panels and a stiff curved deep-indigo bill pointing backwards behind her head. The adjustable snap strap faces front and sits above her forehead, so the whole golden star chain on her forehead stays fully visible. Her two tall ears come out through two reinforced openings with stitched sky-blue grommet edges. A small gold four-pointed star emblem sits on the back panel.
- Small smoked sunglasses with thin sky-blue frames and a tiny golden star at each hinge. The lenses are dark but not opaque: her amber eyes still glow faintly through them.
- A cropped utility vest in glossy sky-blue nylon with crisp white topstitching, an indigo lining, and a front zipper with a golden four-pointed star as the zip pull. Two chest pockets hold small indigo film canisters with gold star caps. It ends at the hips so her tail base is free. On the back, a large embroidered golden four-pointed star with thin dotted constellation lines.
- A flat woven sky-blue camera strap around her neck over the vest, with tiny gold stars stitched along it.
- Baggy mid-thigh skater shorts in matte deep-indigo ripstop nylon, with a sky-blue stripe down the outer side of each leg, a flat white drawcord with golden tips, cargo pockets closed with golden star snaps, white binding on the hems, and a small tail opening at the back edged with sky-blue stitching and a golden star snap.
- Chunky mid-top sneakers: white leather with sky-blue panels, a thick white sole, flat white laces with golden tips, a sky-blue comet-streak stripe along each side, and a small golden star on the ankle tab. The indigo lower legs and their golden stars stay visible above the sneakers.
- A thick sky-blue terry-cloth sweatband on each wrist, above her indigo paws.
Nothing else: no gloves, no long trousers, no skirt.
```

### Step 2: the loop

16:9, highest quality, audio off. Generate several takes and keep the best.

```text
A 10-second seamless-loop animation. Locked-off static camera at eye level, 16:9. No cuts, no zoom, no camera shake, no pan, no dolly. Silent.

CHARACTER: Sophia, exactly as in the attached reference images, including her outfit. Do not redesign her. She is a fur-covered fox character, an animal mascot, not a human. She has NO hair, NO hairstyle, NO bangs, NO bob cut. She has a cool, confident tomboy attitude.
- Proportions: chibi, standing upright on two legs; the head is about one third of her total height; slender small body; short legs; very large ears; a huge tail.
- Fur: warm cream white, slightly peach in the shadows, dense and soft, built from layered feather-like tufts. A big fluffy heart-shaped ruff of fur covers her neck and chest.
- Ears: very tall, wide at the base, sharply pointed. The back of each ear is deep indigo-navy fading softly to cream towards the base; the inside is lined with layered, wing-like cream feather tufts. The ears come out through the openings of her cap, are expressive and move independently.
- Face: short snout; large almond-shaped amber-gold eyes with thick dark-brown upper eyeliner and a small outward flick, faintly visible through her smoked sunglasses; warm golden-orange eyebrows; a small dark-brown triangular nose; a tiny closed cat-like smile; a faint blush on the cheeks.
- Forehead mark: a golden four-pointed star in a tall diamond shape, with a smaller golden sparkle above and another below it, forming a vertical chain of three. It stays fully visible below the cap.
- Arms: slim, cream fur. The hands are deep indigo-navy mitten-like paws with small pads.
- Legs: cream thighs; the lower legs are deep indigo-navy fur like soft boots, fading into cream at the knees; a small golden four-pointed star on the front of each lower leg.
- Tail: enormous and fluffy, curving up behind her. Cream white at the base and underside; the outer sweep is deep indigo-navy with a swirl at the top. A golden constellation (thin dotted golden chains with small beads and three or four softly glowing golden four-pointed stars) is drawn over the navy part.
- Look: polished, high-quality stylised 3D animation that keeps the reference's soft layered fur. Warm, storybook feeling. Not photorealistic.

OUTFIT (identical in every shot, exactly as in the references): every garment is real manufactured fabric, clearly different from her fur: smooth, flat, hard-edged, with visible stitching, zippers, snaps and seams. No clothing looks furry, feathery, fluffy or translucent.
- A backwards snapback cap: white cotton twill crown with sky-blue (azul celeste) side panels and a stiff curved deep-indigo bill pointing backwards behind her head. The snap strap faces front above her forehead and never covers the forehead star chain. Her ears come out through two reinforced openings with stitched sky-blue grommet edges. A small gold four-pointed star emblem on the back panel.
- Small smoked sunglasses with thin sky-blue frames and a tiny golden star at each hinge; dark lenses through which her amber eyes still glow faintly.
- A cropped utility vest in glossy sky-blue nylon with white topstitching, an indigo lining, a small collar and a front zipper with a golden star zip pull. Two chest pockets hold small indigo film canisters with gold star caps. Two flat sky-blue straps with tiny gold stars run over the vest from the shoulders down to the camera. On the back, a large embroidered golden four-pointed star with dotted constellation lines.
- Baggy knee-length skater shorts in matte deep-indigo ripstop nylon, with a sky-blue stripe down the outer side of each leg, a white drawcord with golden tips at the waist, cargo pockets with golden star snaps, and white binding on the hems. A tail opening at the back is edged with sky-blue stitching. The cream fur of her thighs shows between the hem and the indigo lower legs.
- Chunky mid-top sneakers: white leather with sky-blue panels, a thick white sole, flat white laces with golden tips, a sky-blue comet-streak stripe on each side, a small golden star on the ankle tab. The indigo lower legs and their golden stars stay visible above them.
- A thick sky-blue terry-cloth sweatband on each wrist.
Nothing else: no gloves, no long trousers, no skirt.

PROP: a small vintage compact rangefinder camera: sky-blue leather body with a silver-chrome top plate, a round dark-glass lens with a gold ring, a small gold four-pointed star emblem on the front, a shutter button and a small dial on top. It is clipped by two gold carabiner clasps to the two sky-blue star straps, and hangs at chest height from the start.

SETTING: a calm, clear, deep-violet starry night with a big beautiful full moon.
- Sky: a smooth gradient from #0b0718 at the top to #2a1458 near the bottom. Full of small white and pale-gold stars of different sizes and brightness, denser in the upper part and sparser near the centre of the frame behind Sophia's head, plus a few larger four-pointed sparkle stars that echo the golden stars on her body. If in doubt, keep the stars static.
- Moon: a perfectly round FULL moon on the right side of the frame, its centre at about 72% of the frame width and 40% of the frame height. Pearly silver-white with a faint lavender tint, soft subtle lunar texture, no hard outlines. It has a gentle luminous halo that fades smoothly into the violet sky. It is static and never moves, never changes phase, never gets covered. No clouds. No eclipse.
- Light: soft, cool silver-lavender moonlight comes from the upper right and gives Sophia a delicate rim light on the right edges of her fur, ears and tail, and soft highlights on the glossy vest and the camera. Her golden stars and tail constellation glow faintly. The light stays steady throughout.
- Ground: a soft, low, misty violet-lavender glow, lit very gently by the moon, fading into the sky, with no hard horizon line, no objects and no text. Sophia casts a very soft contact shadow. The backdrop never changes.

COMPOSITION: everything happens on the exact centre line of the frame, with the moon off to the right and never overlapping her. Sophia is at most 60% of the frame height when she stops.

ACTION (approximate timings):
0.0-0.6s: the scene is empty: starry sky, full moon, misty ground.
0.6-3.4s: APPROACH IN DEPTH. Sophia appears very far away and tiny in the misty distance at the centre, facing the viewer, and walks straight toward the viewer along the centre line with small, bouncy, confident steps. She grows steadily larger until she stops at the centre. She never walks sideways and never crosses the frame.
3.4-4.0s: she stops; her ears pivot forward; she tilts her head, curious.
4.0-6.0s: ADJUSTING THE CAMERA. She lifts the camera to chest level with both paws and looks down at it. Her right paw turns the lens focus ring while her left paw steadies it. Then she raises it to just below her chin, with the lens pointing at the viewer, and tilts her head to frame the shot (her face stays fully visible above the camera). One tiny step forward and one tiny step back; her tail lifts and curls; her ears flick.
6.0-6.6s: SHUTTER. She gives a small confident smile and presses the shutter button on top with her right paw. Only a tiny glint on the camera lens and on her sunglasses. NO flash, NO brightening, NO exposure change.
6.6-7.4s: she lowers the camera against her chest, a pleased smile, ears perk up, one little happy bounce, tail swish.
7.4-8.0s: she turns around on the spot, about 180 degrees, her tail sweeping in a wide arc, so that we see the back of the cap with its gold star emblem, the vest's large embroidered star, the tail opening of the shorts and the whole tail, rim-lit by the moon.
8.0-9.5s: EXIT IN DEPTH. She breaks into a quick, springy sprinter's jog straight away from the viewer toward the misty centre of the horizon, tail held high and swaying, with a tiny soft puff of golden star dust at each footstep, glancing back over her shoulder once. She shrinks steadily with distance and fades into the violet mist.
9.5-10.0s: the scene is empty again, identical to the first frame.

AVOID: hair, hairstyle, bangs, human features, clothing that looks like fur or feathers, translucent or sheer fabric, dresses, skirts, ribbons, bows, any logos, brand marks or text, Pokeball symbols, red-and-white clothing, extra accessories, extra characters, subtitles, watermarks, flashes, camera movement, cuts, walking left to right or sideways, extra limbs or fingers, motion-blur smearing, a moving, shrinking, eclipsed or cloud-covered moon, shooting stars, lens flare, any change to her face, fur or colours, photorealism.
```
