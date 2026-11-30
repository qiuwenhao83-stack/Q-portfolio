import test from 'node:test';
import assert from 'node:assert/strict';
import { finalVideoTime, seekPresentedFrame } from '../src/components/presented-video-frame.js';

class Decoder extends EventTarget {
  readyState = 2;
  duration = 12;
  currentTime = 0;
  seeking = false;
  callbacks = new Map();
  serial = 0;
  requestVideoFrameCallback(callback) { const id = ++this.serial; this.callbacks.set(id, callback); return id; }
  cancelVideoFrameCallback(id) { this.callbacks.delete(id); }
  present(time) {
    const pending = [...this.callbacks.values()];
    this.callbacks.clear();
    pending.forEach(callback => callback(0, { mediaTime: time }));
  }
}

globalThis.cancelAnimationFrame = () => {};
let paintQueue = [];
globalThis.requestAnimationFrame = callback => { paintQueue.push(callback); return paintQueue.length; };
const paint = () => { const pending = paintQueue; paintQueue = []; pending.forEach(callback => callback()); };

test('seeked alone cannot release the retained endpoint; an old presentation cannot release it either', () => {
  const video = new Decoder();
  let released = false;
  seekPresentedFrame(video, 8, () => { released = true; });
  video.dispatchEvent(new Event('seeked'));
  assert.equal(released, false);
  video.present(0);
  assert.equal(released, false);
  video.present(8);
  assert.equal(released, true);
  assert.equal(video.callbacks.size, 0);
});

test('handoff and subsequent scroll seek use the same final-frame timestamp', () => {
  const video = new Decoder();
  let released = false;
  seekPresentedFrame(video, 12, () => { released = true; });
  assert.equal(video.currentTime, finalVideoTime(12, 12));
  video.present(12 - 1 / 30);
  assert.equal(released, true);
});

test('cancelled transitions cannot release the surface when their frame arrives late', () => {
  const video = new Decoder();
  let released = false;
  const cancel = seekPresentedFrame(video, 8, () => { released = true; });
  cancel();
  video.present(8);
  assert.equal(released, false);
  assert.equal(video.callbacks.size, 0);
});

test('a hidden paused video that omits frame callbacks still hands off after three stable paints', () => {
  paintQueue = [];
  const video = new Decoder();
  let released = false;
  seekPresentedFrame(video, 4, () => { released = true; });
  video.dispatchEvent(new Event('seeked'));
  assert.equal(released, false);
  paint(); paint();
  assert.equal(released, false);
  paint();
  assert.equal(released, true);
  assert.equal(video.callbacks.size, 0);
});

test('fallback cannot expose an image while a replacement seek is still decoding', () => {
  paintQueue = [];
  const video = new Decoder();
  let released = false;
  seekPresentedFrame(video, 4, () => { released = true; });
  video.dispatchEvent(new Event('seeked'));
  video.seeking = true;
  paint(); paint(); paint(); paint();
  assert.equal(released, false);
  video.seeking = false;
  paint(); paint(); paint();
  assert.equal(released, true);
});
