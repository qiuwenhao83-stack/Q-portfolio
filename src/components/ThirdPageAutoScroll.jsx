import { useEffect } from 'react';
import { sequenceVideoTime } from './resume-motion.js';
import { seekPresentedFrame } from './presented-video-frame.js';

const MOTION_DURATION = 119 / 60;

// The two transparent clips contain the same cubic acceleration curve and its exact reverse.
// Their decoded frames are the clock for scrolling, text and the visible video surface.
export default function ThirdPageAutoScroll({ targetPage = 'about-process', screens = 2, videoStart = 0, duration = MOTION_DURATION, forwardClass = 'portfolioEnterVideo', reverseClass = 'portfolioReturnVideo' }) {
  useEffect(() => {
    const section = document.getElementById(targetPage)?.closest('.portfolioScrollSection');
    const sequence = section?.closest('.portfolioScrollSequence');
    if (!sequence) return undefined;
    const stage = sequence.querySelector('.portfolioScrollStage');
    const main = sequence.querySelector('.portfolioScrollVideo');
    const forward = sequence.querySelector(`.${forwardClass}`);
    const reverse = sequence.querySelector(`.${reverseClass}`);
    const hold = document.createElement('canvas');
    hold.className = 'portfolioScrollVideo portfolioVideoHold';
    hold.setAttribute('aria-hidden', 'true');
    hold.style.visibility = 'hidden';
    stage.append(hold);
    let active = null, direction = 0, session = 0, disposed = false;
    let frameId = 0, framePlayer = null, fallback = 0;
    const cleanups = new Set();
    const originY = () => scrollY + section.getBoundingClientRect().top - stage.offsetHeight * screens;
    const targetTime = () => sequenceVideoTime(sequence, stage.offsetHeight);
    const draw = (player) => {
      if (player.readyState < 2 || !player.videoWidth) return;
      if (hold.width !== player.videoWidth || hold.height !== player.videoHeight) {
        hold.width = player.videoWidth; hold.height = player.videoHeight;
      }
      const ctx = hold.getContext('2d');
      ctx.clearRect(0, 0, hold.width, hold.height);
      ctx.drawImage(player, 0, 0);
      hold.style.visibility = 'visible';
      sequence.dataset.frameHold = 'true';
    };
    const once = (player, event, callback) => {
      const listener = () => { cleanup(); callback(); };
      const cleanup = () => { player.removeEventListener(event, listener); cleanups.delete(cleanup); };
      cleanups.add(cleanup);
      player.addEventListener(event, listener, { once: true });
    };
    const seek = (player, time, token, done) => {
      if (token !== session || disposed) return;
      let completed = false, cancel;
      cancel = seekPresentedFrame(player, time, () => {
        completed = true;
        if (cancel) cleanups.delete(cancel);
        if (token === session && !disposed) done();
      });
      if (!completed) cleanups.add(cancel);
    };
    const cancelFrames = () => {
      if (frameId) framePlayer?.cancelVideoFrameCallback?.(frameId);
      cancelAnimationFrame(fallback);
      frameId = fallback = 0;
    };
    const release = (token) => {
      fallback = requestAnimationFrame(() => {
        fallback = requestAnimationFrame(() => {
          if (token !== session || disposed) return;
          hold.style.visibility = 'hidden';
          sequence.removeAttribute('data-frame-hold');
          sequence.removeAttribute('data-auto-playback');
          sequence.removeAttribute('data-auto-direction');
          sequence.removeAttribute('data-auto-video-time');
          active = null; direction = 0;
        });
      });
    };
    const finish = () => {
      if (!active || direction === 0) return;
      direction = 0;
      cancelFrames();
      active.pause();
      const token = ++session;
      main.pause();
      // Keep the clip's endpoint until the main decoder presents the matching frame.
      seek(main, targetTime(), token, () => { draw(main); release(token); });
    };
    const start = (dir) => {
      const token = ++session;
      cancelFrames();
      cleanups.forEach(cleanup => cleanup());
      cleanups.clear();
      main.pause(); forward.pause(); reverse.pause();
      draw(main);
      const source = dir > 0 ? 0 : Math.max(0, Math.min(4, targetTime() - videoStart));
      const player = dir > 0 ? forward : reverse;
      active = player; direction = dir;
      sequence.dataset.autoPlayback = 'true';
      sequence.dataset.autoDirection = dir > 0 ? 'forward' : 'reverse';
      sequence.dataset.autoVideoTime = String(videoStart + source);
      const origin = originY(), distance = stage.offsetHeight * screens;
      const clipStart = MOTION_DURATION * (dir > 0 ? Math.cbrt(source / 4) : 1 - Math.cbrt(source / 4));
      const present = (time) => {
        const t = Math.min(1, Math.max(0, time / MOTION_DURATION));
        const progress = dir > 0 ? t ** 3 : (1 - t) ** 3;
        sequence.dataset.autoVideoTime = String(videoStart + progress * 4);
        draw(player);
        // The decoded clip already supplies the easing. Native smooth scrolling
        // would queue another interpolation on every frame and lag/jump behind it.
        window.scrollTo({ top: origin + distance * progress, left: 0, behavior: 'instant' });
      };
      const tick = (_, metadata) => {
        if (disposed || token !== session) return;
        present(metadata ? metadata.mediaTime : player.currentTime);
        if (player.requestVideoFrameCallback) {
          framePlayer = player; frameId = player.requestVideoFrameCallback(tick);
        } else fallback = requestAnimationFrame(tick);
      };
      seek(player, clipStart, token, () => {
        player.playbackRate = MOTION_DURATION / duration;
        once(player, 'ended', () => {
          if (token !== session || disposed) return;
          present(2);
          finish();
        });
        tick(0, { mediaTime: clipStart });
        player.play().catch(() => { if (token === session) finish(); });
      });
    };
    const unavailable = () => document.body.classList.contains('portfolioEditorMode') || document.body.style.overflow === 'hidden';
    const wheel = (event) => {
      if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY) || !event.deltaY) return;
      if (unavailable()) { if (active) finish(); return; }
      if (sequence.dataset.autoPlayback === 'true' && !active) return;
      const dir = Math.sign(event.deltaY);
      if (active) { event.preventDefault(); if (dir !== direction && direction) finish(); return; }
      const top = section.getBoundingClientRect().top, h = stage.offsetHeight;
      if (dir > 0 && top > 1 && scrollY >= originY() - 1) { event.preventDefault(); start(1); }
      else if (dir < 0 && top >= -1 && top < h * screens - 1 && scrollY > originY() + 1) { event.preventDefault(); start(-1); }
    };
    const resize = () => { if (active) finish(); };
    const observer = new MutationObserver(() => { if (unavailable() && active) finish(); });
    observer.observe(document.body, { attributes: true, attributeFilter: ['class', 'style'] });
    window.addEventListener('wheel', wheel, { passive: false });
    window.addEventListener('resize', resize);
    return () => {
      disposed = true; session++; cancelFrames();
      cleanups.forEach(cleanup => cleanup());
      main.pause(); forward.pause(); reverse.pause();
      hold.remove();
      ['data-frame-hold', 'data-auto-playback', 'data-auto-direction', 'data-auto-video-time'].forEach(attr => sequence.removeAttribute(attr));
      observer.disconnect();
      window.removeEventListener('wheel', wheel);
      window.removeEventListener('resize', resize);
    };
  }, [targetPage, screens, videoStart, duration, forwardClass, reverseClass]);
  return null;
}
