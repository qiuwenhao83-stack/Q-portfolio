import { useLayoutEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { PAGE_ENTRY_MOTION, pageEntryVisibility, pageEntryAction } from './page-entry-motion.js';
import './PageEntryReveals.css';

gsap.registerPlugin(ScrollTrigger);

export default function PageEntryReveals() {
  useLayoutEffect(() => {
    const entries = ['works-overview', 'works-visual'].map(id => ({
      page: document.getElementById(id), started: false, timer: 0,
    })).filter(entry => entry.page);
    let frame = 0, disposed = false;
    const update = () => {
      frame = 0;
      if (disposed) return;
      const editing = document.body.classList.contains('portfolioEditorMode');
      for (const entry of entries) {
        const box = entry.page.getBoundingClientRect();
        const visibility = pageEntryVisibility(box.top, box.bottom, window.innerHeight);
        const action = pageEntryAction(visibility, entry.started, editing);
        if (action === 'reset') {
          clearTimeout(entry.timer); entry.started = false;
          entry.page.dataset.pageEntry = 'waiting';
        } else if (action === 'show') {
          clearTimeout(entry.timer); entry.started = true;
          entry.page.dataset.pageEntry = 'done';
        } else if (action === 'play') {
          entry.started = true;
          entry.page.dataset.pageEntry = 'playing';
          entry.timer = setTimeout(() => {
            if (!disposed && entry.started) entry.page.dataset.pageEntry = 'done';
          }, PAGE_ENTRY_MOTION.durationMs);
        }
      }
    };
    const schedule = () => { if (!disposed && !frame) frame = requestAnimationFrame(update); };
    const triggers = entries.map(({ page }) => ScrollTrigger.create({
      trigger: page.closest('.portfolioScrollSection'), start: 'top bottom', end: 'bottom top',
      onUpdate: schedule, onRefresh: schedule,
    }));
    const editor = new MutationObserver(schedule);
    editor.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    window.addEventListener('pageshow', schedule);
    window.visualViewport?.addEventListener('resize', schedule);
    document.fonts.ready.then(schedule);
    update();
    return () => {
      disposed = true; cancelAnimationFrame(frame);
      entries.forEach(entry => clearTimeout(entry.timer));
      triggers.forEach(trigger => trigger.kill()); editor.disconnect();
      window.removeEventListener('scroll', schedule); window.removeEventListener('resize', schedule); window.removeEventListener('pageshow', schedule);
      window.visualViewport?.removeEventListener('resize', schedule);
    };
  }, []);
  return null;
}
