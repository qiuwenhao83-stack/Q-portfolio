export const RESUME_MOTION = {
  holdScreens: 1.25,
  colorPixelsPerLetter: 34,
  colorScrub: 0.35,
  revealStart: 0.5,
  revealDuration: 600,
  revealStagger: 12,
  maxRevealStagger: 750,
  gradientLetters: 2,
  deepLetters: 5.5,
  exitScreens: 1.4,
  light: [157, 199, 246],
  deep: [24, 74, 179],
  final: [0, 0, 0],
};

export const clamp = (value) => Math.max(0, Math.min(1, value));

export function sequenceGeometry(sequence, viewportHeight) {
  const top = sequence.getBoundingClientRect().top;
  const first = sequence.querySelector('.portfolioScrollSection');
  const hold = Math.max(0, (first?.offsetHeight || 0) - viewportHeight * 2);
  const travelled = Math.max(0, -top - hold);
  return {
    entered: top < viewportHeight * RESUME_MOTION.revealStart,
    reveal: clamp((viewportHeight * RESUME_MOTION.revealStart - top) / (viewportHeight * RESUME_MOTION.revealStart)),
    color: clamp(-top / Math.max(1, hold)),
    exit: clamp(travelled / (viewportHeight * RESUME_MOTION.exitScreens)),
    video: clamp(travelled / Math.max(1, sequence.scrollHeight - viewportHeight - hold)),
  };
}

// IP chapter uses stills; the sixth-to-seventh video segment is removed and holds the final frame.
export const SCROLL_VIDEO_ANCHORS = [0, 4, 8, 8, 12, 12];
export function sequenceVideoTime(sequence, viewportHeight) {
  const sections = [...sequence.querySelectorAll('.portfolioScrollSection')];
  const hold = Math.max(0, (sections[0]?.offsetHeight || 0) - viewportHeight * 2);
  const starts = sections.map((node, index) => node.getBoundingClientRect().top + (index === 0 ? hold : 0));
  if (!starts.length || starts[0] >= 0) return 0;
  for (let i = 0; i < starts.length - 1; i++) {
    if (starts[i + 1] > 0) {
      const p = clamp(-starts[i] / Math.max(1, starts[i + 1] - starts[i]));
      return SCROLL_VIDEO_ANCHORS[i] + (SCROLL_VIDEO_ANCHORS[i + 1] - SCROLL_VIDEO_ANCHORS[i]) * p;
    }
  }
  return SCROLL_VIDEO_ANCHORS.at(-1);
}

// The final decoded character belongs to page six, rather than staying pinned
// over the independent illustration on page seven.
export function sixthCharacterOffset(pageTop) { return Math.min(0, pageTop); }
