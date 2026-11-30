// Motion Prompt #1-077 · MIT License (c) 2026 Hannah
// https://kittenjam-motion-library.vercel.app/
// Adapted to the existing 16:9 project cover and its actual landing rectangle.
export const IP_SCROLL = { screens: 6, zoomEnd: 0.44, shrinkStart: 0.69, fadeSeconds: 0.9 };
export const unit = value => Math.max(0, Math.min(1, value));
export const segment = (value, start, end) => unit((value - start) / (end - start));
export const mix = (from, to, p) => from + (to - from) * p;
// UXA_scroll in the reference uses inOut3; shape dimensions then mix linearly.
export const inOut3 = value => value < 0.5 ? 4 * value ** 3 : 1 - (-2 * value + 2) ** 3 / 2;
export function ipScrollState(progress, playbackMix) {
  const zoom = inOut3(segment(progress, 0, IP_SCROLL.zoomEnd));
  const postal = playbackMix === undefined ? (progress >= IP_SCROLL.zoomEnd ? 1 : 0) : unit(playbackMix);
  const shrink = inOut3(segment(progress, IP_SCROLL.shrinkStart, 1));
  return {
    zoom, postal, shrink,
    arrival: segment(progress, IP_SCROLL.shrinkStart, 1),
    ui: segment(shrink, 0.15, 1),
    title: segment(zoom, 0.7, 1) * (1 - segment(progress, 0.64, 0.73)),
    activeProject: postal < 0.5 ? 'works-overview-1' : 'works-overview-2',
  };
}
export function ipCoverRect(state, start, end, viewport) {
  const full = { x: 0, y: 0, width: viewport.width, height: viewport.height };
  const from = state.shrink > 0 ? full : start;
  const to = state.shrink > 0 ? end : full;
  const p = state.shrink > 0 ? state.shrink : state.zoom;
  return Object.fromEntries(['x', 'y', 'width', 'height'].map(key => [key, mix(from[key], to[key], p)]));
}

export function ipArrivalReady(progress) {
  return progress >= IP_SCROLL.shrinkStart && progress < 1;
}

// Keep the postal cover full-screen while its timed fade finishes, even if
// native scrolling has already advanced into the following UI chapter.
export function ipPresentationProgress(scrollProgress, revealGate) {
  const held = Math.min(scrollProgress, IP_SCROLL.shrinkStart);
  return mix(held, scrollProgress, unit(revealGate));
}
