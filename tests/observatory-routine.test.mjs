import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { cycleSeconds, sampleRoutine } from '../scenes/observatory/routine.mjs';

// Samples taken independently from soPose in the merged #401 HTML.
const frames = JSON.parse(readFileSync(new URL('./fixtures/observatory-401-frames.json', import.meta.url)));

test('observatory frames retain the #401 gesture and morph offsets', () => {
  assert.equal(cycleSeconds, 11);
  for (const { seconds, ...expected } of frames) {
    const { joints, morphs } = sampleRoutine(seconds);
    const actual = {
      head: joints.Head, neck: joints.Neck, shoulder: joints.LeftArm, forearm: joints.LeftForeArm[0], ...morphs,
    };
    for (const [channel, value] of Object.entries(actual)) {
      for (const [axis, coordinate] of [value].flat().entries()) {
        assert.ok(Math.abs(coordinate - [expected[channel]].flat()[axis]) < 1e-9, `${seconds}s ${channel} axis ${axis}`);
      }
    }
  }
});

test('rotation offsets stay continuous across the observing cycle', () => {
  for (let frame = 1; frame <= 22 * 60; frame++) {
    const before = sampleRoutine((frame - 1) / 60);
    const after = sampleRoutine(frame / 60);
    for (const [joint, offsets] of Object.entries(after.joints)) {
      assert.ok(offsets.every((offset, axis) => Math.abs(offset - before.joints[joint][axis]) < 0.07),
        `Joint ${joint} jumps at frame ${frame}`);
    }
  }
});
