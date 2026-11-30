import test from 'node:test';
import assert from 'node:assert/strict';
import { IP_SCROLL, ipScrollState, ipCoverRect, ipArrivalReady, ipPresentationProgress } from '../src/components/ip-scroll-motion.js';
import { sequenceVideoTime, sixthCharacterOffset } from '../src/components/resume-motion.js';

const start = { x: 70, y: 200, width: 560, height: 315 };
const landing = { x: 650, y: 270, width: 500, height: 281.25 };
const viewport = { width: 1280, height: 720 };

test('small cover grows to the viewport, then lands exactly on the UI cover', () => {
  assert.deepEqual(ipCoverRect(ipScrollState(0), start, landing, viewport), start);
  assert.deepEqual(ipCoverRect(ipScrollState(.44), start, landing, viewport), { x: 0, y: 0, ...viewport });
  assert.deepEqual(ipCoverRect(ipScrollState(1), start, landing, viewport), landing);
});

test('project links follow the cover switch, while labels leave before the landing finishes', () => {
  assert.equal(ipScrollState(.5, 0).activeProject, 'works-overview-1');
  assert.equal(ipScrollState(.5, 1).activeProject, 'works-overview-2');
  assert.equal(ipScrollState(.44).title, 1);
  assert.equal(ipScrollState(.73).title, 0);
  assert.equal(ipScrollState(1).ui, 1);
});

test('timed fade can finish with the scroll position unchanged, without a black layer', () => {
  const progress = .5;
  const states = [0, .25, .5, .75, 1].map(playback => ipScrollState(progress, playback));
  assert.deepEqual(states.map(state => state.postal), [0, .25, .5, .75, 1]);
  assert.ok(states.every(state => !('blackout' in state)));
  assert.ok(states.every(state => state.zoom === 1 && state.shrink === 0));
  assert.equal(states[0].activeProject, 'works-overview-1');
  assert.equal(states.at(-1).activeProject, 'works-overview-2');
  assert.equal(IP_SCROLL.fadeSeconds, .9);
});

test('fast scrolling cannot replace the postal cover before its timed reveal completes', () => {
  const held = ipPresentationProgress(1, 0);
  const frame = ipScrollState(held, 1);
  assert.equal(held, IP_SCROLL.shrinkStart);
  assert.equal(frame.postal, 1);
  assert.equal(frame.ui, 0);
  assert.equal(frame.shrink, 0);
  assert.equal(frame.activeProject, 'works-overview-2');
  assert.deepEqual(ipCoverRect(frame, start, landing, viewport), { x: 0, y: 0, ...viewport });
  assert.equal(ipPresentationProgress(1, 1), 1);
  assert.equal(ipScrollState(ipPresentationProgress(1, 1), 1).ui, 1);
  for (const p of [0, .2, .44, .5, .68]) assert.equal(ipPresentationProgress(p, 0), p);
});

test('fifth-page foreground is ready as shrinking starts, independent of the cover dimensions', () => {
  assert.equal(ipArrivalReady(.6899), false);
  assert.equal(ipArrivalReady(.69), true);
  assert.equal(ipScrollState(.69).shrink, 0);
  for (const p of [.690001, .7, .8, .9, .999]) assert.equal(ipArrivalReady(p), true);
  assert.equal(ipArrivalReady(1), false); // Native fifth page takes over in the same position.
});

test('every state reverses exactly, with no negative or discontinuous cover dimensions', () => {
  const forward = Array.from({ length: 101 }, (_, i) => ipScrollState(i / 100));
  const reverse = Array.from({ length: 101 }, (_, i) => ipScrollState((100 - i) / 100)).reverse();
  assert.deepEqual(forward, reverse);
  let previous;
  for (let i = 0; i <= 1000; i++) {
    const rect = ipCoverRect(ipScrollState(i / 1000), start, landing, viewport);
    assert.ok(rect.width > 0 && rect.height > 0);
    if (previous) for (const key of ['x', 'y', 'width', 'height']) assert.ok(Math.abs(rect[key] - previous[key]) < 15);
    previous = rect;
  }
});

test('extended IP chapter holds media time at 8s and preserves the remaining four-second intervals', () => {
  const h = 720, hold = 900;
  const starts = [0, 2*h+hold, 4*h+hold, 10*h+hold, 12*h+hold, 14*h+hold];
  let scroll = 0;
  const sections = starts.map((top, i) => ({
    offsetHeight: i === 0 ? 2*h+hold : i === 2 ? 6*h : 2*h,
    getBoundingClientRect: () => ({ top: top - scroll }),
  }));
  const sequence = { querySelectorAll: () => sections };
  for (const [position, seconds] of [[hold,0], [starts[1],4], [starts[2],8], [starts[2]+3*h,8], [starts[3],8], [starts[4],12], [starts[5],12]]) {
    scroll = position;
    assert.equal(sequenceVideoTime(sequence, h), seconds);
  }
  scroll = hold + h;
  assert.equal(sequenceVideoTime(sequence, h), 2);
});

test('fifth-to-sixth video progress matches the immediately departing UI page over one screen', () => {
  const h = 720, hold = 900;
  const starts = [0, 2*h+hold, 4*h+hold, 10*h+hold, 11*h+hold, 13*h+hold];
  let scroll = 0;
  const sequence = {
    querySelectorAll: () => starts.map((top, i) => ({
      offsetHeight: i === 0 ? 2*h+hold : i === 2 ? 6*h : i === 3 ? h : 2*h,
      getBoundingClientRect: () => ({ top: top - scroll }),
    })),
  };
  for (const progress of [0, .1, .3, .5, .8, 1]) {
    scroll = starts[3] + progress * h;
    const pageTop = starts[3] - scroll;
    const pageProgress = -pageTop / h;
    const videoProgress = (sequenceVideoTime(sequence, h) - 8) / 4;
    assert.ok(Math.abs(videoProgress - pageProgress) < 1e-10);
  }
});

test('sixth-to-seventh no longer consumes video time after the final segment is removed', () => {
  const h = 720, hold = 900;
  const starts = [0, 2*h+hold, 4*h+hold, 10*h+hold, 11*h+hold, 13*h+hold];
  let scroll = 0;
  const sequence = {
    querySelectorAll: () => starts.map((top, i) => ({
      offsetHeight: i === 0 ? 2*h+hold : i === 2 ? 6*h : i === 3 ? h : 2*h,
      getBoundingClientRect: () => ({ top: top - scroll }),
    })),
  };
  for (const fraction of [0, .1, .3, .5, .8, 1]) {
    scroll = starts[4] + fraction * (starts[5] - starts[4]);
    assert.equal(sequenceVideoTime(sequence, h), 12);
  }
});

test('the held character stays with page six and leaves completely before page seven is full-screen', () => {
  const h = 720;
  assert.equal(sixthCharacterOffset(2 * h), 0);
  assert.equal(sixthCharacterOffset(0), 0);
  assert.equal(sixthCharacterOffset(-h * .25), -h * .25);
  assert.equal(sixthCharacterOffset(-h), -h);
  assert.ok(sixthCharacterOffset(-h) + h <= 0);
  assert.equal(sixthCharacterOffset(100), 0); // Returning into earlier chapters restores the video position.
});
