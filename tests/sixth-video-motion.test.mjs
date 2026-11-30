import test from 'node:test';
import assert from 'node:assert/strict';
import { SIXTH_VIDEO_MOTION, createSixthVideoController, createSixthSwitchGate, sixthVideoRect, sixthVideoPhase, sixthVideoOpacities } from '../src/components/sixth-video-motion.js';
import { sequenceVideoTime } from '../src/components/resume-motion.js';

test('background crossfade never exposes the first video underneath the second, in either direction', () => {
  for (const background of [0, .1, .5, .9, 1, .9, .5, 0]) {
    assert.deepEqual(sixthVideoOpacities(true, 1, 1, background), [0, 1 - background]);
  }
  assert.deepEqual(sixthVideoOpacities(true, 1, .5, 0), [1, .5]);
  assert.deepEqual(sixthVideoOpacities(false, 0, 0, 0), [1, 1]);
});

test('zoom uses the original inline rectangle and reaches exactly the viewport', () => {
  const start = { x: 90, y: 400, width: 250, height: 140.625 };
  const full = { x: 0, y: 0, width: 1280, height: 720 };
  assert.deepEqual(sixthVideoRect(start, full, 0), start);
  assert.deepEqual(sixthVideoRect(start, full, 1), full);
  const controller = createSixthVideoController();
  assert.equal(controller.update(0, 0).zoom, 0);
  assert.equal(controller.update(1.1, 10).zoom, 1);
  assert.equal(sixthVideoPhase(1.4), 0);
});

test('one scroll trigger completes the fade to the already-playing second video', () => {
  const controller = createSixthVideoController();
  assert.equal(controller.update(1.55, 0).second, 0);
  assert.ok(controller.update(1.55, 450).second > 0);
  const end = controller.update(1.55, 900);
  assert.equal(end.second, 1);
  assert.equal(end.background, 0);
  assert.equal(end.busy, false);
});

test('a fast scroll still presents the second video before fading to the background', () => {
  const controller = createSixthVideoController();
  controller.update(4, 0);
  const second = controller.update(4, 900);
  assert.equal(second.second, 1);
  assert.equal(second.background, 0);
  controller.update(4, 1150);
  assert.equal(controller.update(4, 1600).background, .5);
  assert.equal(controller.update(4, 2050).background, 1);
});

test('reverse fades from the current blend and shrinks back to the original video', () => {
  const controller = createSixthVideoController();
  controller.update(1.6, 0);
  const middle = controller.update(1.6, 450).second;
  assert.equal(controller.update(.5, 450).second, middle);
  assert.equal(controller.update(.5, 1350).second, 0);
  assert.ok(controller.update(.5, 1400).zoom < 1);
  controller.reset(0);
  assert.equal(controller.update(0, 1500).phase, 'inline');
});

test('the shortened chapter holds character time at 12s and keeps five-to-six timing intact', () => {
  const h = 720, hold = 900, starts = [0, 2*h+hold, 4*h+hold, 10*h+hold, 11*h+hold, (11+SIXTH_VIDEO_MOTION.screens)*h+hold];
  let scroll = 0;
  const sequence = { querySelectorAll: () => starts.map((top, index) => ({
    offsetHeight: index === 0 ? 2*h+hold : index === 2 ? 6*h : index === 3 ? h : index === 4 ? SIXTH_VIDEO_MOTION.screens*h : h,
    getBoundingClientRect: () => ({ top: top - scroll }),
  })) };
  for (const fraction of [0, .2, .6, 1]) {
    scroll = starts[3] + fraction * h;
    assert.equal(sequenceVideoTime(sequence, h), 8 + 4 * fraction);
  }
  for (const screens of [0, 1, 2, 3, 4, 5]) {
    scroll = starts[4] + screens * h;
    assert.equal(sequenceVideoTime(sequence, h), 12);
  }
});

test('two mouse notches after full-screen are required even if the first moves past the old switch position', () => {
  const gate = createSixthSwitchGate(), controller = createSixthVideoController();
  gate.gesture({ units: 1.1, full: true, direction: 1, now: 0 });
  gate.sync(1.7);
  assert.equal(gate.phase(1.7), 0);
  assert.equal(controller.update(1.7, 20, gate.phase(1.7)).second, 0);
  gate.gesture({ units: 1.7, full: true, direction: 1, now: 100 });
  assert.equal(gate.phase(1.8), 1);
  controller.update(1.8, 100, gate.phase(1.8));
  assert.equal(controller.update(1.8, 1000, gate.phase(1.8)).second, 1);
});

test('zoom gestures and trackpad event bursts do not count as multiple full-screen scrolls', () => {
  const gate = createSixthSwitchGate();
  gate.gesture({ units: .5, full: false, direction: 1, now: 0 });
  gate.gesture({ units: 1.1, full: true, direction: 1, now: 100, discrete: false });
  for (const now of [120, 145, 180, 220]) gate.gesture({ units: 1.5, full: true, direction: 1, now, discrete: false });
  assert.equal(gate.phase(1.8), 0);
  gate.gesture({ units: 1.8, full: true, direction: 1, now: 500, discrete: false });
  assert.equal(gate.phase(1.9), 1);
  gate.sync(1.6);
  assert.equal(gate.phase(1.6), 0);
});

test('page seven enters early enough for its padded content to appear within about half a viewport', () => {
  const gapToPageEdge = SIXTH_VIDEO_MOTION.screens - 1 - SIXTH_VIDEO_MOTION.backgroundAt;
  assert.ok(Math.abs(gapToPageEdge - .35) < 1e-10);
  assert.ok(gapToPageEdge + .15 <= .500001);
});
