import { useLayoutEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createSixthVideoController, createSixthSwitchGate, sixthVideoRect, sixthVideoOpacities } from './sixth-video-motion.js';

gsap.registerPlugin(ScrollTrigger);

export default function useSixthVideoTransition({ feature, overlay, slots, surfaces, videos }) {
  useLayoutEffect(() => {
    const page = feature.current.closest('.page');
    const section = page.closest('.portfolioScrollSection');
    const sequence = section.closest('.portfolioScrollSequence');
    const height = () => page.clientHeight;
    const units = () => -section.getBoundingClientRect().top / Math.max(1, height());
    const controller = createSixthVideoController(units());
    const switchGate = createSixthSwitchGate(units());
    let frame = 0, last = 0, disposed = false, displayedZoom = 0, playbackVisible = null;
    let firstFull = false, touch = null;
    const resume = () => {
      videos.forEach(ref => {
        if (playbackVisible && !document.hidden) ref.current.play().catch(() => {});
        else ref.current.pause();
      });
    };
    const paint = now => {
      frame = 0;
      if (disposed) return;
      const sectionBox = section.getBoundingClientRect();
      const nativeUnits = units(), editing = document.body.classList.contains('portfolioEditorMode');
      if (nativeUnits <= 0) controller.reset(0);
      switchGate.sync(nativeUnits);
      const state = controller.update(nativeUnits, now, switchGate.phase(nativeUnits));
      const dt = last ? Math.min(64, now - last) : 16;
      last = now;
      const target = editing ? 0 : state.zoom;
      displayedZoom += (target - displayedZoom) * (1 - Math.exp(-dt / 90));
      if (Math.abs(target - displayedZoom) < .0001) displayedZoom = target;
      if (nativeUnits <= 0) displayedZoom = 0;
      const inChapter = sectionBox.top < height() && sectionBox.bottom > 0;
      if (playbackVisible !== inChapter) { playbackVisible = inChapter; resume(); }
      overlay.current.style.display = inChapter ? 'block' : 'none';
      overlay.current.dataset.sixthPhase = state.phase;
      const zoom = displayedZoom;
      const cinema = inChapter && zoom > .0001 && !editing;
      sequence.toggleAttribute('data-sixth-cinema', cinema);
      sequence.style.setProperty('--sixth-cinema-chrome', String(1 - zoom));
      // Titles and character leave before fading to the existing background video.
      // No duplicate background video and no change to either project's playback time.
      const full = { x: 0, y: 0, width: document.documentElement.clientWidth, height: height() };
      const atFull = zoom >= .9999;
      firstFull = inChapter && atFull && state.second < .001 && !editing;
      const blend = editing ? 0 : state.second, background = editing ? 0 : state.background;
      const opacities = sixthVideoOpacities(atFull, zoom, blend, background);
      surfaces.forEach((ref, index) => {
        const box = slots[index].current.getBoundingClientRect();
        const start = { x: box.left, y: box.top, width: box.width, height: box.height };
        const rect = index === 0 ? sixthVideoRect(start, full, zoom) : atFull ? full : start;
        const layer = ref.current;
        layer.style.display = getComputedStyle(slots[index].current).visibility === 'hidden' ? 'none' : 'block';
        Object.assign(layer.style, { width: `${rect.width}px`, height: `${rect.height}px`,
          transform: `translate3d(${rect.x}px, ${rect.y}px, 0)`, borderRadius: `${12 * (1 - zoom)}px`,
          opacity: String(opacities[index]),
          zIndex: String(index === 0 ? 2 : atFull ? 3 : 1) });
        const controls = atFull && background < .001 && (index === 0 ? blend < .001 : blend > .999);
        layer.toggleAttribute('data-cinema-full', controls);
        // Match the native controls used by the project-detail fullscreen player.
        // Toggle on the existing video, preserving its decoder and currentTime.
        videos[index].current.controls = controls && !editing;
        const audioVisible = inChapter && background < .999 && (index === 0 ? blend < .5 : blend >= .5);
        const muted = videos[index].current.dataset.audioEnabled !== 'true' || !audioVisible;
        if (videos[index].current.muted !== muted) videos[index].current.muted = muted;
      });
      // Keep this chapter's UI out of later pages, even after a fast scroll jump.
      if (!inChapter) sequence.removeAttribute('data-sixth-cinema');
      if (state.busy || displayedZoom !== target) frame = requestAnimationFrame(paint);
      else last = 0;
    };
    const wake = () => { if (!disposed && !frame) frame = requestAnimationFrame(paint); };
    const controlTarget = target => target.closest?.('input,select,textarea,button,.visualEditorPanel');
    const wheel = event => {
      if (event.ctrlKey || controlTarget(event.target) || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      switchGate.gesture({ units: units(), full: firstFull, direction: Math.sign(event.deltaY), now: performance.now(),
        discrete: event.deltaMode !== 0 || (Number.isInteger(event.deltaY) && Math.abs(event.deltaY) >= 40) });
      wake();
    };
    const touchStart = event => {
      if (!controlTarget(event.target)) touch = { y: event.touches[0]?.clientY, units: units(), full: firstFull };
    };
    const touchEnd = event => {
      if (touch && event.changedTouches[0]) {
        switchGate.gesture({ units: touch.units, full: touch.full, direction: Math.sign(touch.y - event.changedTouches[0].clientY), now: performance.now() });
        touch = null; wake();
      }
    };
    const key = event => {
      if (controlTarget(event.target)) return;
      const direction = ['ArrowDown', 'PageDown', ' '].includes(event.key) ? 1 : ['ArrowUp', 'PageUp'].includes(event.key) ? -1 : 0;
      if (direction) { switchGate.gesture({ units: units(), full: firstFull, direction, now: performance.now() }); wake(); }
    };
    const trigger = ScrollTrigger.create({ trigger: section, start: 'top top', end: 'bottom top', onUpdate: wake, onRefresh: wake });
    const resize = new ResizeObserver(wake);
    [page, feature.current, ...slots.map(ref => ref.current)].forEach(node => resize.observe(node));
    const layout = new MutationObserver(wake);
    layout.observe(feature.current, { subtree: true, attributes: true, attributeFilter: ['style'] });
    layout.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('wheel', wheel, { passive: true });
    window.addEventListener('touchstart', touchStart, { passive: true });
    window.addEventListener('touchend', touchEnd, { passive: true });
    window.addEventListener('keydown', key);
    window.addEventListener('resize', wake);
    window.addEventListener('pageshow', wake);
    window.visualViewport?.addEventListener('resize', wake);
    document.addEventListener('visibilitychange', resume);
    wake();
    return () => {
      disposed = true; cancelAnimationFrame(frame); trigger.kill(); resize.disconnect(); layout.disconnect();
      window.removeEventListener('scroll', wake); window.removeEventListener('resize', wake); window.removeEventListener('pageshow', wake);
      window.removeEventListener('wheel', wheel); window.removeEventListener('touchstart', touchStart); window.removeEventListener('touchend', touchEnd); window.removeEventListener('keydown', key);
      window.visualViewport?.removeEventListener('resize', wake); document.removeEventListener('visibilitychange', resume);
      sequence.removeAttribute('data-sixth-cinema'); sequence.style.removeProperty('--sixth-cinema-chrome');
      videos.forEach(ref => ref.current?.pause());
    };
  }, [feature, overlay, slots, surfaces, videos]);
}
