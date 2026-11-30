import React, { useLayoutEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { resumeSummaryText } from '../resume-summary.js';
import { clamp, RESUME_MOTION, sequenceGeometry } from './resume-motion.js';

gsap.registerPlugin(ScrollTrigger);

export default function ResumeIntroduction() {
  const textRef = useRef(null);

  useLayoutEffect(() => {
    const text = textRef.current;
    const sequence = text.closest('.portfolioScrollSequence');
    const stage = sequence.querySelector('.portfolioScrollStage');
    const summary = text.parentElement;
    let glyphs = [];
    let frame = 0;
    let content;
    let revealStarted = null;
    let exitProgress = 0;
    let smoothExit = null;
    let previousTime = null;
    let exitTrigger;
    let disposed = false;
    let geometryDirty = true;
    let positions = [];
    let distances = { left: 0, right: 0 };
    let colorTween;
    const colorState = { progress: 0 };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    const refresh = () => {
      if (disposed) return;
      geometryDirty = true;
      colorTween?.scrollTrigger.refresh();
      exitTrigger?.refresh();
      schedule();
    };
    const context = gsap.context(() => {
      const startAt = () => sequence.getBoundingClientRect().top + window.scrollY
        + sequence.querySelector('.portfolioScrollSection').offsetHeight - stage.offsetHeight * 2;
      colorTween = gsap.to(colorState, {
        progress: 1,
        ease: 'none',
        onUpdate: schedule,
        scrollTrigger: {
          id: 'resume-color-wave',
          trigger: sequence,
          start: () => sequence.getBoundingClientRect().top + window.scrollY,
          end: startAt,
          scrub: RESUME_MOTION.colorScrub,
          onRefresh: (self) => { colorState.progress = self.progress; schedule(); },
        },
      });
      exitTrigger = ScrollTrigger.create({
        id: 'resume-diagonal-exit',
        trigger: sequence,
        start: startAt,
        end: () => startAt() + stage.offsetHeight * RESUME_MOTION.exitScreens,
        onUpdate: (self) => { exitProgress = self.progress; schedule(); },
        onRefresh: (self) => { exitProgress = self.progress; schedule(); },
      });
    }, text);

    function rebuild() {
      if (content === text.textContent && glyphs[0]?.isConnected) return;
      content = text.textContent;
      glyphs = [];
      const fragment = document.createDocumentFragment();
      content.split('\n').forEach((line, row, lines) => {
        for (const char of Array.from(line)) {
          if (/\s/u.test(char)) fragment.append(document.createTextNode(char));
          else {
            const mask = document.createElement('span');
            mask.className = 'resumeGlyphMask';
            mask.dataset.editorIgnore = '';
            // Keep each full text row together, including both sides of its central gap.
            mask.dataset.fixedSide = row % 2 === 0 ? 'right' : 'left';
            mask.dataset.row = String(row + 1);
            const glyph = document.createElement('span');
            glyph.className = 'resumeGlyph';
            glyph.textContent = char;
            glyph.dataset.glyph = char;
            mask.append(glyph);
            fragment.append(mask);
            glyphs.push(mask);
          }
        }
        if (row < lines.length - 1) fragment.append(document.createTextNode('\n'));
      });
      text.replaceChildren(fragment);
      text.dataset.summaryReady = 'true';
      const band = RESUME_MOTION.deepLetters + RESUME_MOTION.gradientLetters * 2;
      sequence.style.setProperty('--resume-hold-distance', `${(glyphs.length + band) * RESUME_MOTION.colorPixelsPerLetter}px`);
      refresh();
    }

    function update(now = performance.now()) {
      frame = 0;
      rebuild();
      const state = sequenceGeometry(sequence, stage.offsetHeight);
      const editing = document.body.classList.contains('portfolioEditorMode');
      if (!state.entered) revealStarted = null;
      else if (revealStarted === null) revealStarted = now;
      const stagger = Math.min(RESUME_MOTION.maxRevealStagger, (glyphs.length - 1) * RESUME_MOTION.revealStagger);
      const band = RESUME_MOTION.deepLetters + RESUME_MOTION.gradientLetters * 2;
      // ScrollTrigger smooths only the color wave; video and exit keep their real scroll anchors.
      const colorProgress = state.color >= 1 ? 1 : state.color <= 0 ? 0 : colorState.progress;
      const front = colorProgress * (glyphs.length + band);
      const stageRect = stage.getBoundingClientRect();
      if (geometryDirty) {
        const center = stageRect.left + stageRect.width / 2;
        positions = glyphs.map((mask) => {
          const rect = mask.getBoundingClientRect();
          const left = rect.left - Number(mask.dataset.exitX || 0);
          return {
            side: mask.dataset.fixedSide || (left + rect.width / 2 < center ? 'left' : 'right'),
            left,
            right: left + rect.width,
          };
        });
        distances.left = Math.max(0, ...positions.filter(p => p.side === 'left').map(p => p.right - stageRect.left)) + 8;
        distances.right = Math.max(0, ...positions.filter(p => p.side === 'right').map(p => stageRect.right - p.left)) + 8;
        geometryDirty = false;
      }
      // Read the same native scroll geometry as video scrubbing, never a stale callback.
      const autoPlaying = sequence.dataset.autoPlayback === 'true';
      const playback = sequence.querySelector('.portfolioScrollVideo');
      const mediaTime = autoPlaying ? Number(sequence.dataset.autoVideoTime || 0) : playback.currentTime;
      exitProgress = autoPlaying ? clamp(mediaTime / (RESUME_MOTION.exitScreens * 2)) : state.exit;
      const delta = previousTime === null ? 16.7 : Math.min(64, now - previousTime);
      previousTime = now;
      if (smoothExit === null || editing || autoPlaying) smoothExit = exitProgress;
      else smoothExit += (exitProgress - smoothExit) * (1 - Math.exp(-delta / 110));
      if (Math.abs(exitProgress - smoothExit) < 0.0001) smoothExit = exitProgress;
      const exit = smoothExit * smoothExit * (3 - 2 * smoothExit);
      // Fixed positioning keeps native scrolling and text centering on the same compositor.
      summary.dataset.viewportPinned = !editing && sequence.getBoundingClientRect().top <= 0 ? 'true' : 'false';
      const exitY = 0;
      const colorAt = (age) => {
        const blackStart = RESUME_MOTION.gradientLetters + RESUME_MOTION.deepLetters;
        const from = age <= blackStart ? RESUME_MOTION.light : RESUME_MOTION.deep;
        const to = age <= blackStart ? RESUME_MOTION.deep : RESUME_MOTION.final;
        const mix = age <= blackStart ? clamp(age / RESUME_MOTION.gradientLetters) : clamp((age - blackStart) / RESUME_MOTION.gradientLetters);
        return `rgb(${from.map((value, channel) => Math.round(value + (to[channel] - value) * mix)).join(',')})`;
      };
      glyphs.forEach((mask, index) => {
        const glyph = mask.firstElementChild;
        const delay = index / Math.max(1, glyphs.length - 1) * stagger;
        const elapsed = revealStarted === null ? 0 : clamp((now - revealStarted - delay) / RESUME_MOTION.revealDuration);
        const reveal = editing ? 1 : 1 - Math.pow(1 - elapsed, 3);
        const age = editing ? band + 1 : front - index;
        const paintAge = Math.max(-1, Math.min(band + 1, age));
        const paintKey = paintAge.toFixed(3);
        if (glyph.dataset.paintAge !== paintKey) {
          const stops = [0, 0.25, 0.5, 0.75, 1].map((position) => `${colorAt(paintAge - position)} ${position * 100}%`);
          // Keep a real text fill underneath the gradient: clipped backgrounds may
          // temporarily disappear when Chromium composites a transformed letter.
          glyph.style.setProperty('--glyph-gradient', `linear-gradient(90deg, ${stops.join(',')})`);
          glyph.style.color = colorAt(paintAge - 0.5);
          glyph.dataset.paintAge = paintKey;
        }
        const strength = editing ? 0 : Math.sin(Math.PI * clamp(age / (band + 1)));
        glyph.style.transform = `translateY(${(1 - reveal) * 110}%) scale(${1 + strength * 0.055}, ${1 + strength * 0.035}) skewX(${strength * -3}deg) rotate(${strength * 0.6}deg)`;
        glyph.style.opacity = String(reveal);
        mask.style.overflow = reveal < 1 ? 'clip' : 'visible';
        mask.dataset.side = positions[index].side;
        const direction = positions[index].side === 'left' ? -1 : 1;
        const distance = distances[positions[index].side];
        const exitX = editing ? 0 : direction * exit * distance;
        mask.dataset.exitX = String(exitX);
        mask.dataset.exitY = String(exitY);
        mask.style.transform = `translate(${exitX}px, ${exitY}px)`;
        mask.style.opacity = '1';
      });
      if (!editing && ((state.entered && now - revealStarted < stagger + RESUME_MOTION.revealDuration)
        || autoPlaying || smoothExit !== exitProgress)) schedule();
    }

    const contentObserver = new MutationObserver(schedule);
    contentObserver.observe(text, { childList: true, characterData: true, subtree: true });
    const layoutObserver = new MutationObserver(refresh);
    layoutObserver.observe(text, { attributes: true, attributeFilter: ['style', 'class'] });
    const editorObserver = new MutationObserver(refresh);
    editorObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    const resizeObserver = new ResizeObserver(refresh);
    resizeObserver.observe(sequence);
    resizeObserver.observe(stage);
    resizeObserver.observe(text);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', refresh);
    window.addEventListener('pageshow', refresh);
    window.visualViewport?.addEventListener('resize', refresh);
    document.fonts?.ready.then(refresh).catch(() => {});
    update();
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      context.revert();
      contentObserver.disconnect();
      editorObserver.disconnect();
      layoutObserver.disconnect();
      sequence.style.removeProperty('--resume-hold-distance');
      resizeObserver.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', refresh);
      window.removeEventListener('pageshow', refresh);
      window.visualViewport?.removeEventListener('resize', refresh);
    };
  }, []);

  return <div className="resumeSummary">
    <p ref={textRef} className="resumeSummaryLeft" data-editor-key="resume-summary-left"
      data-editor-text-container="true" data-summary-ready="false">{resumeSummaryText}</p>
  </div>;
}
