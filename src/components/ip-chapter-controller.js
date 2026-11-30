import { IP_SCROLL, unit, inOut3, ipPresentationProgress, ipScrollState, ipArrivalReady } from './ip-scroll-motion.js';

// One clock owns cover playback and the release into shrinking. Scroll refreshes
// update coordinates only: they never cancel an already-started cover fade.
export function createIpChapterController(initialProgress = 0) {
  let postal = initialProgress >= IP_SCROLL.zoomEnd ? 1 : 0;
  let destination = postal;
  let fade = null, releaseAt = null;
  let foregroundStarted = null;

  return {
    reset(progress = 0) {
      postal = progress >= IP_SCROLL.zoomEnd ? 1 : 0;
      destination = postal;
      fade = null;
      releaseAt = null;
      foregroundStarted = null;
    },
    update(progress, now) {
      const scroll = unit(progress);
      const target = scroll >= IP_SCROLL.zoomEnd ? 1 : 0;
      if (target !== destination) {
        destination = target;
        fade = { from: postal, to: target, at: now };
        releaseAt = null;
      }
      if (fade) {
        const elapsed = unit((now - fade.at) / (IP_SCROLL.fadeSeconds * 1000));
        postal = fade.from + (fade.to - fade.from) * inOut3(elapsed);
        if (elapsed === 1) {
          postal = fade.to;
          releaseAt = destination ? now + 300 : null;
          fade = null;
        }
      }
      let gate = 1;
      if (destination && fade) gate = 0;
      else if (destination && releaseAt !== null) gate = inOut3(unit((now - releaseAt) / 350));
      const p = ipPresentationProgress(scroll, gate);
      const state = ipScrollState(p, postal);
      const active = p > .00001 && p < .99999;
      const arriving = active && ipArrivalReady(p) && (gate >= .99999 || p > IP_SCROLL.shrinkStart + 1e-7);
      if (!arriving) foregroundStarted = null;
      else if (foregroundStarted === null) foregroundStarted = now;
      const foregroundOpacity = arriving ? 1 - (1 - unit((now - foregroundStarted) / 350)) ** 2 : 0;
      const phase = !active ? (p >= 1 ? 'complete' : 'before')
        : fade ? (destination ? 'fade-to-postal' : 'fade-to-rhino')
          : state.shrink > 0 ? 'shrink-to-ui'
            : state.zoom === 1 ? 'postal' : 'zoom-rhino';
      return {
        ...state, p, gate, phase, active, arriving, foregroundOpacity,
        busy: Boolean(fade) || (destination && gate < 1) || (arriving && foregroundOpacity < 1),
      };
    },
  };
}
