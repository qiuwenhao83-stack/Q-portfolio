export const PAGE_ENTRY_MOTION = { visibleFraction: .25, durationMs: 1200 };

export function pageEntryVisibility(top, bottom, viewportHeight) {
  return Math.max(0, Math.min(viewportHeight, bottom) - Math.max(0, top)) / Math.max(1, viewportHeight);
}

export function pageEntryAction(visibility, started, editing = false) {
  if (editing) return 'show';
  if (visibility <= 0) return 'reset';
  if (!started && visibility >= PAGE_ENTRY_MOTION.visibleFraction) return 'play';
  return 'keep';
}
