import test from 'node:test';
import assert from 'node:assert/strict';
import { pageEntryVisibility, pageEntryAction } from '../src/components/page-entry-motion.js';

test('entering from above starts only when a quarter of the viewport is visible', () => {
  assert.equal(pageEntryAction(pageEntryVisibility(541, 1261, 720), false), 'keep');
  assert.equal(pageEntryVisibility(540, 1260, 720), .25);
  assert.equal(pageEntryAction(pageEntryVisibility(540, 1260, 720), false), 'play');
});

test('entering in reverse uses the same visible fraction', () => {
  assert.equal(pageEntryAction(pageEntryVisibility(-541, 179, 720), false), 'keep');
  assert.equal(pageEntryAction(pageEntryVisibility(-540, 180, 720), false), 'play');
});

test('scrolling does not rewind or restart an already-triggered timed reveal', () => {
  for (const amount of [.1, .25, .5, 1]) assert.equal(pageEntryAction(amount, true), 'keep');
  assert.equal(pageEntryAction(0, true), 'reset');
  assert.equal(pageEntryAction(.25, false), 'play');
});

test('the editor always exposes the elements, including pages outside the viewport', () => {
  for (const amount of [0, .1, 1]) assert.equal(pageEntryAction(amount, false, true), 'show');
});
