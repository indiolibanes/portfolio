# Sophia near Saturn

The Studio path uses the [portfolio astronaut model](https://indiolibanes.dev/api/sophia/rocket)
(SHA-256 e9bddcd76eae3607227b58f5d1a71ae2fedc51e2ddcaeb0900c013e710d3e674).
It shares the original Sophia_on_Rocket_v1.1 flight animation and adds a fitted
saddle, suit and helmet. The web derivative retains the default
eight-second flight, skinned character, animated ribbons and rocket. To refresh
it, install @gltf-transform/{core,extensions,functions} 4.5.1 and sharp 0.35.6
in a temporary directory, copy prepare.mjs there and run the following from
the repository root.

```sh
node /tmp/flight/prepare.mjs /path/to/Sophia_Astronaut_Rocket_v1.1.glb
```

The optional conversion drops unused clips, expression variants and unused
morphs, resamples redundant keys and resizes textures. The regular site build
uses the checked-in gzip. The WebP is a paused first frame at 1200 × 800,
without controls. A horizontal camera track follows the model's forward axis.
Drag or use arrow keys for ±360° on each axis. Use Home to recenter.

## Gestures

`gestures.mjs` layers a 16-second arm routine (wave, superhero, open arms,
pointing back) over the baked flight with two-bone IK. The baked arm tracks are
held at their first pose by `wave.mjs`. The helmet is wide compared with the
arms, so every target passes below or beside the dome; the test in
`tests/studio-sophia.test.mjs` checks each suit panel against it over the loop.

## Geometry

At 710,000 km from Saturn's center the equatorial diameter spans about 9.74°.
The solar disk spans about 0.056° at an assumed 1.43 billion km. Bloom keeps
it visible on small screens. The background uses analytic intersections with
an oblate planet and a thin ring plane, including the Cassini Division.
The foreground uses a separate local scale. Distant objects have negligible
parallax over one loop. The sky, lighting, dust, exposure, ring opacity and
viewing direction are illustrative. This is not a dated ephemeris or a
simulation of orbital dynamics.

- [Saturn parameters](https://nssdc.gsfc.nasa.gov/planetary/factsheet/saturnfact.html)
- [Ring radii](https://nssdc.gsfc.nasa.gov/planetary/factsheet/satringfact.html)
- [Solar radius](https://radiojove.gsfc.nasa.gov/education/sun/basics/material/sunfacts.htm)

## Loading

`round-floats.mjs` rounds the float vertex data before gzip (about 15 % smaller download, same
accessors and names). `prepare.mjs` applies it. The cover (`astronaut-cover-v5.webp`, 1200 × 800) is a
frame of this scene 2.6 s into the flight.
