import test from 'node:test';
import assert from 'node:assert/strict';
import { applyEditorTextColor, applyEditorTextState } from '../src/editor-colors.js';
import { portfolioBackgroundMode } from '../src/editor-background.js';

function textElement() {
  const values = new Map();
  return {
    dataset: { editorStateColor: 'true' }, values,
    style: {
      setProperty: (name, value, priority = '') => values.set(name, { value, priority }),
      removeProperty: name => values.delete(name),
    },
  };
}

test('a saved white name still turns gray when its project is no longer displayed', () => {
  const node = textElement();
  applyEditorTextColor(node, '#FFFFFF');
  assert.equal(node.values.get('color').value, 'rgb(255, 255, 255)');
  applyEditorTextState(node, 0);
  assert.deepEqual(node.values.get('color'), { value: 'rgb(200, 200, 200)', priority: 'important' });
  applyEditorTextColor(node, '#FFFFFF'); // Reapplying a saved layout must not whiten the inactive name.
  assert.equal(node.values.get('color').value, 'rgb(200, 200, 200)');
  applyEditorTextState(node, 1);
  assert.equal(node.values.get('color').value, 'rgb(255, 255, 255)');
});

test('editor palette changes apply to the active name while preserving the inactive state', () => {
  const node = textElement();
  applyEditorTextColor(node, '#184AB3');
  assert.equal(node.values.get('color').value, 'rgb(24, 74, 179)');
  applyEditorTextState(node, 0);
  assert.equal(node.values.get('color').value, 'rgb(200, 200, 200)');
  applyEditorTextColor(node, '');
  assert.equal(node.values.get('color').value, 'rgb(200, 200, 200)');
  applyEditorTextState(node, 1);
  assert.equal(node.values.get('color').value, 'rgb(255, 255, 255)');
});

test('video becomes the new default without mutating old saved appearance settings', () => {
  const old = { backgroundStyle: 'pattern', backgroundColor: '#ffffff', showGuides: true };
  const before = JSON.stringify(old);
  assert.equal(portfolioBackgroundMode(old), 'video');
  assert.equal(JSON.stringify(old), before);
  for (const mode of ['video', 'pattern']) {
    assert.equal(portfolioBackgroundMode({ backgroundMediaVersion: 2, backgroundStyle: mode }), mode);
  }
  assert.equal(portfolioBackgroundMode({ backgroundMediaVersion: 2, backgroundStyle: 'plain', backgroundColor: '#000000' }), 'black');
  assert.equal(portfolioBackgroundMode({ backgroundMediaVersion: 2, backgroundStyle: 'plain', backgroundColor: '#ffffff' }), 'white');
});
