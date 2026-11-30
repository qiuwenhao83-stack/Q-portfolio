export const TEXT_COLORS = [
  ['#000000', '黑色'],
  ['#FFFFFF', '白色'],
  ['#808080', '灰色'],
  ['#184AB3', '深蓝色'],
  ['#9DC7F6', '浅蓝色'],
];

export function applyEditorTextState(element, currentness = Number(element.dataset.editorTextState ?? 1)) {
  const amount = Math.max(0, Math.min(1, currentness));
  element.dataset.editorTextState = String(amount);
  const active = element.dataset.editorTextColor || '#FFFFFF';
  const channels = [1, 3, 5].map(offset => parseInt(active.slice(offset, offset + 2), 16));
  const rgb = channels.map(channel => Math.round(200 + (channel - 200) * amount));
  element.style.setProperty('color', `rgb(${rgb.join(', ')})`, 'important');
}

export function applyEditorTextColor(element, requested, original = {}) {
  const color = TEXT_COLORS.find(([value]) => value === requested?.toUpperCase())?.[0];
  if (color) {
    element.dataset.editorTextColor = color;
    element.style.setProperty('--editor-text-color', color);
    element.style.setProperty('color', color, 'important');
  } else {
    delete element.dataset.editorTextColor;
    element.style.removeProperty('--editor-text-color');
    if (original.inlineColor) element.style.setProperty('color', original.inlineColor, original.colorPriority || '');
    else element.style.removeProperty('color');
  }
  // On project switches a saved color is the active color, never a permanent
  // override for the inactive state. Inactive names must still turn gray.
  if (element.dataset.editorStateColor === 'true') applyEditorTextState(element);
}
