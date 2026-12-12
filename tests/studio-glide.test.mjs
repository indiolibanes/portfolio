import assert from 'node:assert/strict';
import test from 'node:test';
import { glideBeats, glideFrame, glideHeel, glideStride, glideTravel } from '../src/scripts/studio-glide.ts';

// One phrase is half of the 6 s dance: 3 s. The beats run from phase 0.14 to 0.86 of it.
const phraseBar = (u) => (0.14 + 0.72 * (u / glideBeats)) / 2;
const feet = (u) => glideFrame(phraseBar(u));

test('the glide covers four strides at a steady speed, with no stop between steps', () => {
  assert.ok(Math.abs(glideTravel(glideBeats) - glideBeats * glideStride) < 1e-12);
  assert.equal(glideTravel(0), 0);
  const speed = (u) => (glideTravel(u + 1e-4) - glideTravel(u)) / 1e-4;
  const cruise = speed(2);
  for (let u = 0.8; u < 3.2; u += 0.05) assert.ok(Math.abs(speed(u) - cruise) < 1e-6, 'u=' + u);
  // It eases in and out at the ends of the phrase instead of starting or stopping abruptly.
  assert.ok(speed(0) < 1e-3 && speed(glideBeats - 1e-3) < 1e-3);
  let previous = speed(0);
  for (let u = 0.01; u < glideBeats; u += 0.01) {
    const next = speed(u);
    // A smooth ramp over 0.6 beats changes the speed by at most 2.5 x cruise per beat.
    assert.ok(Math.abs(next - previous) < 3 * cruise * 0.01, 'speed jump at u=' + u);
    previous = next;
  }
});

test('the supporting toe stays planted and the sliding sole passes it at a smooth speed', () => {
  const step = 0.002;
  let last = null;
  for (let u = 0.02; u < glideBeats - 0.02; u += step) {
    const frame = feet(u),
      beat = Math.floor(u);
    // The foot's place on the floor: where the body has got to, less its offset from the body.
    const world = frame.feet.map((foot) => frame.travel - foot.slide);
    if (last) {
      for (const i of [0, 1]) {
        const speed = (world[i] - last.world[i]) / step;
        // No foot moves faster than the sole mid-slide, and none jumps in speed between samples.
        assert.ok(Math.abs(speed - last.speed[i]) < 0.12, 'foot ' + i + ' speed jump at u=' + u.toFixed(3));
        if (beat % 2 === i && u - beat > 0.15 && u - beat < 0.85) {
          assert.ok(Math.abs(speed) < 1e-9, 'support foot ' + i + ' moved at u=' + u.toFixed(3));
        }
        last.speed[i] = speed;
      }
      last.world = world;
    } else {
      last = { world, speed: [0, 0] };
    }
  }
});

test('each sole travels from one plant to the next, and the heels cross-fade', () => {
  const stride = glideStride;
  // Mid-beat: the supporting heel is fully up, the sliding foot is flat on the floor.
  for (let beat = 0; beat < glideBeats; beat++) {
    const frame = feet(beat + 0.5);
    const support = beat % 2;
    assert.ok(Math.abs(frame.feet[support].heel - glideHeel) < 1e-9, 'heel up on beat ' + beat);
    assert.equal(frame.feet[1 - support].heel, 0);
    assert.ok(Math.abs(frame.feet[support].slide) < 0.2 * stride, 'body over the supporting foot mid-beat');
    assert.ok(frame.feet[1 - support].lift === 0 && frame.feet[1 - support].roll === 0, 'sliding sole stays flat');
  }
  // At the hand-over both heels are part-way: one lowering, the other rising.
  for (const beat of [1, 2, 3]) {
    const [left, right] = feet(beat).feet;
    assert.ok(left.heel > 0.2 * glideHeel && right.heel > 0.2 * glideHeel, 'cross-fade at ' + beat);
    assert.ok(left.heel < 0.9 * glideHeel && right.heel < 0.9 * glideHeel);
  }
  // The ankle rides the toe-box arc, so it never sinks below its rest height at any heel angle.
  for (let u = 0; u <= glideBeats; u += 0.05) {
    for (const foot of feet(u).feet) assert.ok(foot.lift > -1e-9, 'ankle below the floor at u=' + u);
  }
});

test('the phrases join up and the dance starts and ends standing', () => {
  const start = glideFrame(0),
    end = glideFrame(1 - 1e-9);
  for (const frame of [start, end]) {
    assert.ok(Math.abs(frame.turn) < 1e-6 && Math.abs(frame.travel) < 1e-6 && frame.sink < 1e-6);
    for (const foot of frame.feet) assert.ok(Math.abs(foot.slide) < 1e-6 && foot.heel < 1e-6);
  }
  // Mid-dance she faces the other way, but the position and the feet are where the first phrase left them.
  const before = glideFrame(0.5 - 1e-9),
    after = glideFrame(0.5);
  assert.ok(Math.abs(before.travel - after.travel) < 1e-6);
  assert.equal(before.direction, -1);
  assert.equal(after.direction, 1);
  // She walks back to where she started.
  assert.ok(glideFrame(0.75).travel < glideFrame(0.5).travel);
  assert.ok(Math.abs(glideFrame(0.5).travel - glideBeats * glideStride) < 1e-9);
});

test('the arms swing against the legs, once per step, and only while travelling', () => {
  assert.equal(feet(0).arms, 0);
  assert.equal(feet(glideBeats).arms, 0);
  const swing = [1, 2, 3].map((beat) => feet(beat).arms);
  assert.ok(swing[0] < -0.99 && swing[1] > 0.99 && swing[2] < -0.99, JSON.stringify(swing));
  for (let u = 0.1; u < glideBeats; u += 0.1) assert.ok(Math.abs(feet(u).arms - feet(u - 0.1).arms) < 0.7);
});
