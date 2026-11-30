export const SIXTH_VIDEO_MOTION = {
  screens: 4,
  zoomEnd: 1.1,
  secondAt: 1.55,
  backgroundAt: 2.65,
  fadeMs: 900,
  holdMs: 250,
};
const clamp = value => Math.max(0, Math.min(1, value));
const ease = value => value * value * (3 - 2 * value);
export const sixthVideoPhase = units => units >= SIXTH_VIDEO_MOTION.backgroundAt ? 2 : units >= SIXTH_VIDEO_MOTION.secondAt ? 1 : 0;

// Count deliberate gestures, not accumulated wheel distance. Trackpad event
// bursts count as one gesture; discrete mouse notches each count once.
export function createSixthSwitchGate(initialUnits = 0) {
  let unlocked = initialUnits >= SIXTH_VIDEO_MOTION.secondAt;
  let anchor = SIXTH_VIDEO_MOTION.secondAt, count = 0, lastGesture = -Infinity;
  return {
    sync(units) {
      if (units <= SIXTH_VIDEO_MOTION.zoomEnd || (unlocked && units < anchor - .02)) {
        unlocked = false; count = 0; lastGesture = -Infinity;
      }
    },
    gesture({ units, full, direction, now, discrete = true }) {
      if (direction < 0) { count = 0; lastGesture = -Infinity; return; }
      if (!full || unlocked || direction <= 0) return;
      const separate = discrete || now - lastGesture >= 180;
      lastGesture = now;
      if (separate && ++count >= 2) { unlocked = true; anchor = units; }
    },
    phase(units) {
      return unlocked ? (units >= SIXTH_VIDEO_MOTION.backgroundAt ? 2 : 1) : 0;
    },
  };
}

// Scroll chooses the chapter; a clock finishes each fade without repeated wheel input.
// Large scroll jumps must still pass through the second video before the background.
export function createSixthVideoController(initialUnits = 0) {
  let mix = sixthVideoPhase(initialUnits), fade = null, holdUntil = 0;
  return {
    reset(units = 0) { mix = sixthVideoPhase(units); fade = null; holdUntil = 0; },
    update(units, now, destination = sixthVideoPhase(units)) {
      if (fade) {
        const p = clamp((now - fade.start) / SIXTH_VIDEO_MOTION.fadeMs);
        mix = fade.from + (fade.to - fade.from) * ease(p);
        if (p === 1) { mix = fade.to; fade = null; holdUntil = now + SIXTH_VIDEO_MOTION.holdMs; }
      }
      // Reverse from the current blend; never restart either video.
      if (fade && Math.sign(destination - mix) !== Math.sign(fade.to - mix)) fade = null;
      if (!fade && destination !== mix && (now >= holdUntil || destination < mix)) {
        const to = destination > mix ? Math.min(Math.floor(mix + 1e-7) + 1, destination)
          : Math.max(Math.ceil(mix - 1e-7) - 1, destination);
        fade = { from: mix, to, start: now };
      }
      const second = clamp(mix), background = clamp(mix - 1);
      const zoom = mix > 0 ? 1 : ease(clamp(units / SIXTH_VIDEO_MOTION.zoomEnd));
      return {
        zoom, second, background,
        phase: background === 1 ? 'background' : background > 0 ? 'fade-to-background'
          : second === 1 ? 'second' : second > 0 ? 'fade-to-second' : zoom === 1 ? 'first' : zoom > 0 ? 'zoom-first' : 'inline',
        busy: Boolean(fade) || destination !== mix,
      };
    },
  };
}

export function sixthVideoRect(start, full, zoom) {
  return Object.fromEntries(['x', 'y', 'width', 'height'].map(key => [key, start[key] + (full[key] - start[key]) * zoom]));
}

export function sixthVideoOpacities(atFull, zoom, second, background) {
  // Keep the first opaque under the initial crossfade, then remove it once
  // the second owns the frame. Otherwise fading the second exposes the first.
  return [atFull && second >= 1 ? 0 : 1,
    atFull ? second * (1 - background) : 1 - zoom];
}
