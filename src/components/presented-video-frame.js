// Seeking changes currentTime before the decoder/compositor presents the frame.
// Keep the previous surface until a matching decoded frame is actually available.
export const finalVideoTime = (time, duration) => Math.min(Math.max(.0001, time), Math.max(.0001, duration - .5 / 30));

export function seekPresentedFrame(video, time, onPresented) {
  let cancelled = false, frame = 0, raf = 0;
  const listeners = [];
  const listen = (type, callback) => {
    video.addEventListener(type, callback);
    listeners.push(() => video.removeEventListener(type, callback));
  };
  const cleanup = () => {
    cancelled = true;
    listeners.forEach(remove => remove());
    if (frame) video.cancelVideoFrameCallback?.(frame);
    cancelAnimationFrame(raf);
  };
  const done = () => {
    if (cancelled) return;
    cleanup();
    onPresented();
  };
  const begin = () => {
    if (cancelled) return;
    const at = finalVideoTime(time, video.duration);
    if (Math.abs(video.currentTime - at) < .002 && !video.seeking && video.readyState >= 2) {
      done();
      return;
    }
    // Chromium can omit frame callbacks for a paused, visibility:hidden video.
    // Its decoded image is still drawable after seeked. Allow three paint turns
    // with stable media state before using that image under the retained canvas.
    listen('seeked', () => {
      let stable = 0;
      const decoded = () => {
        if (cancelled) return;
        if (!video.seeking && video.readyState >= 2 && Math.abs(video.currentTime - at) < .002) {
          if (++stable >= 3) { done(); return; }
        } else stable = 0;
        raf = requestAnimationFrame(decoded);
      };
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(decoded);
    });
    if (video.requestVideoFrameCallback) {
      const presented = (_, metadata) => {
        frame = 0;
        if (cancelled) return;
        if (Math.abs(metadata.mediaTime - at) <= 1 / 24 && video.readyState >= 2) done();
        else frame = video.requestVideoFrameCallback(presented);
      };
      // Register before seeking so the paused video's one presentation is not missed.
      frame = video.requestVideoFrameCallback(presented);
    }
    video.currentTime = at;
  };
  if (video.readyState >= 1) begin();
  else listen('loadedmetadata', begin);
  return cleanup;
}
