import React, { useEffect, useRef, useState } from 'react';

const TIMING = { fall: 720, stagger: 85, reveal: 550, navigation: 400, subtitles: 450 };

export default function HomeIntro() {
  const [letters, setLetters] = useState([]);
  const [visible, setVisible] = useState(true);
  const overlayRef = useRef(null);

  useEffect(() => {
    const root = document.documentElement;
    const timers = [];
    const animations = [];
    let cancelled = false;
    let observer;
    let fontTimeout;
    let firstFrame;
    let secondFrame;
    let scrollLocked = false;

    const blockScroll = (event) => {
      if (scrollLocked) event.preventDefault();
    };
    const blockScrollKeys = (event) => {
      if (scrollLocked && ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(event.key)) {
        event.preventDefault();
      }
    };
    const unlockScroll = () => {
      scrollLocked = false;
      window.removeEventListener('wheel', blockScroll, true);
      window.removeEventListener('touchmove', blockScroll, true);
      window.removeEventListener('keydown', blockScrollKeys, true);
    };

    const finish = () => {
      cancelled = true;
      unlockScroll();
      observer?.disconnect();
      root.removeAttribute('data-home-intro');
      setVisible(false);
    };
    const skip = (event) => {
      if (event.key === 'Tab' || event.key === 'Escape') finish();
    };
    const later = (callback, delay) => timers.push(window.setTimeout(() => {
      if (!cancelled) callback();
    }, delay));

    async function start() {
      if (window.scrollY > 8 || (location.hash && location.hash !== '#home')) {
        finish();
        return;
      }
      root.dataset.homeIntro = 'pending';
      scrollLocked = true;
      window.addEventListener('wheel', blockScroll, { passive: false, capture: true });
      window.addEventListener('touchmove', blockScroll, { passive: false, capture: true });
      window.addEventListener('keydown', blockScrollKeys, true);
      const title = document.querySelector('#home h1');
      // Load the title's actual font before measuring individual character positions.
      const initialStyle = getComputedStyle(title);
      await Promise.race([
        document.fonts.load(`${initialStyle.fontWeight} ${initialStyle.fontSize} ${initialStyle.fontFamily}`, title.textContent),
        new Promise((resolve) => { fontTimeout = window.setTimeout(resolve, 1500); }),
      ]).catch(() => {});
      if (cancelled) return;
      firstFrame = requestAnimationFrame(() => {
        secondFrame = requestAnimationFrame(() => {
          if (cancelled) return;
          const measure = () => {
            const style = getComputedStyle(title);
            const text = title.firstChild;
            if (!text || text.nodeType !== Node.TEXT_NODE) return;
            const range = document.createRange();
            setLetters(Array.from(text.textContent).map((character, index) => {
              range.setStart(text, index);
              range.setEnd(text, index + 1);
              const rect = range.getBoundingClientRect();
              return { character, left: rect.left, top: title.getBoundingClientRect().top, width: rect.width,
                fontFamily: style.fontFamily, fontSize: style.fontSize, fontWeight: style.fontWeight,
                color: style.color, letterSpacing: style.letterSpacing, lineHeight: style.lineHeight };
            }));
          };
          measure();
          observer = new ResizeObserver(measure);
          observer.observe(title);
          root.dataset.homeIntro = 'falling';
          const fallEnd = TIMING.fall + (title.textContent.length - 1) * TIMING.stagger;
          later(() => {
            root.dataset.homeIntro = 'reveal';
            const mask = overlayRef.current?.querySelector('.homeIntroMask');
            if (mask) animations.push(mask.animate([
              { clipPath: 'inset(0% 0 0 0)', opacity: 1 },
              { clipPath: 'inset(0 0 100% 0)', opacity: 0 },
            ], { duration: TIMING.reveal, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }));
          }, fallEnd);
          later(() => { root.dataset.homeIntro = 'navigation'; setLetters([]); }, fallEnd + TIMING.reveal);
          later(() => { root.dataset.homeIntro = 'subtitles'; }, fallEnd + TIMING.reveal + TIMING.navigation);
          later(finish, fallEnd + TIMING.reveal + TIMING.navigation + TIMING.subtitles);
        });
      });
    }
    start();
    window.addEventListener('keydown', skip);
    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
      clearTimeout(fontTimeout);
      cancelAnimationFrame(firstFrame);
      cancelAnimationFrame(secondFrame);
      animations.forEach((animation) => animation.cancel());
      observer?.disconnect();
      unlockScroll();
      window.removeEventListener('keydown', skip);
      root.removeAttribute('data-home-intro');
    };
  }, []);

  if (!visible) return null;
  return (
    <div className="homeIntro" ref={overlayRef} aria-hidden="true" data-editor-ignore>
      <div className="homeIntroMask" />
      {letters.map(({ character, ...style }, index) => (
        <span className="homeIntroLetter" key={index} style={{ ...style,
          '--letter-delay': `${index * TIMING.stagger}ms`, '--letter-duration': `${TIMING.fall}ms` }}>
          {character}
          {[0, 1, 2].map((trail) => <i key={trail} className="homeIntroTrail" style={{ '--trail': trail }}>{character}</i>)}
        </span>
      ))}
    </div>
  );
}
