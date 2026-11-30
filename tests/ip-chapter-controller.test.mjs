import test from 'node:test';
import assert from 'node:assert/strict';
import { createIpChapterController } from '../src/components/ip-chapter-controller.js';
import { IP_SCROLL } from '../src/components/ip-scroll-motion.js';

test('reaching full rhino automatically finishes the postal fade with no further scroll events', () => {
  const chapter = createIpChapterController();
  chapter.update(0, 0);
  const start = chapter.update(IP_SCROLL.zoomEnd, 10);
  assert.equal(start.phase, 'fade-to-postal');
  assert.equal(start.postal, 0);
  assert.equal(start.busy, true);
  const middle = chapter.update(IP_SCROLL.zoomEnd, 460);
  assert.ok(middle.postal > 0 && middle.postal < 1);
  const end = chapter.update(IP_SCROLL.zoomEnd, 910);
  assert.equal(end.postal, 1);
  assert.equal(end.activeProject, 'works-overview-2');
  assert.equal(end.phase, 'postal');
});

test('fast scrolling must pass through full postal before reaching the UI cover', () => {
  const chapter = createIpChapterController();
  chapter.update(0, 0);
  chapter.update(1, 10);
  const postal = chapter.update(1, 910);
  assert.equal(postal.postal, 1);
  assert.equal(postal.ui, 0);
  assert.equal(postal.p, IP_SCROLL.shrinkStart);
  assert.equal(postal.active, true);
  assert.equal(postal.arriving, false);
  assert.equal(chapter.update(1, 1200).ui, 0);
  const shrinking = chapter.update(1, 1400);
  assert.equal(shrinking.phase, 'shrink-to-ui');
  assert.equal(shrinking.postal, 1);
  assert.ok(shrinking.ui > 0 && shrinking.ui < 1);
  assert.equal(shrinking.arriving, true);
  const complete = chapter.update(1, 1600);
  assert.equal(complete.phase, 'complete');
  assert.equal(complete.ui, 1);
  assert.equal(complete.busy, false);
});

test('repeated layout refreshes at the same progress do not restart or cancel the timed fade', () => {
  const chapter = createIpChapterController();
  chapter.update(.5, 0);
  let previous = 0;
  for (let time = 16; time <= 944; time += 16) {
    const frame = chapter.update(.5, time);
    assert.ok(frame.postal >= previous);
    previous = frame.postal;
  }
  assert.equal(previous, 1);
});

test('rapid reverse scroll continues smoothly from the currently visible blend and can restart', () => {
  const chapter = createIpChapterController();
  chapter.update(.5, 0);
  const midway = chapter.update(.5, 450);
  const reverse = chapter.update(.4, 450);
  assert.equal(reverse.postal, midway.postal);
  assert.equal(reverse.phase, 'fade-to-rhino');
  assert.equal(chapter.update(.3, 1350).postal, 0);
  chapter.update(.5, 1360);
  assert.equal(chapter.update(.5, 2260).postal, 1);
});

test('restoring at the fifth page immediately uses the landing frame, without replaying the chapter', () => {
  const frame = createIpChapterController(1).update(1, 0);
  assert.equal(frame.phase, 'complete');
  assert.equal(frame.postal, 1);
  assert.equal(frame.ui, 1);
  assert.equal(frame.active, false);
  assert.equal(frame.busy, false);
});

test('leaving back to page three cancels every pending phase and cannot leave a fixed cover behind', () => {
  for (const time of [100, 900, 1100, 1450]) {
    const chapter = createIpChapterController();
    chapter.update(1, 0);
    chapter.update(1, time);
    chapter.reset(0);
    const exited = chapter.update(0, time + 1);
    assert.equal(exited.active, false);
    assert.equal(exited.busy, false);
    assert.equal(exited.arriving, false);
    assert.equal(exited.postal, 0);
    assert.equal(exited.phase, 'before');
    assert.equal(chapter.update(0, time + 10000).busy, false);
    const reenter = chapter.update(.1, time + 10001);
    assert.equal(reenter.phase, 'zoom-rhino');
    assert.equal(reenter.postal, 0);
  }
});
