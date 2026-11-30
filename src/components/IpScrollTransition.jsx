import postalCover from '../assets/ip-post-cover-27.jpg?inline';
import { applyEditorTextState } from '../editor-colors.js';
import React, { useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ipCoverRect, mix, unit } from './ip-scroll-motion.js';
import { createIpChapterController } from './ip-chapter-controller.js';
import './IpScrollTransition.css';

gsap.registerPlugin(ScrollTrigger);

export default function IpScrollTransition() {
  const root = useRef(null), surface = useRef(null), artwork = useRef(null);
  const rhino = useRef(null), post = useRef(null), ui = useRef(null), names = useRef(null);
  const titleOne = useRef(null), titleTwo = useRef(null), shade = useRef(null);
  const arrival = useRef(null), arrivalTitle = useRef(null), arrivalSubtitle = useRef(null);
  useLayoutEffect(() => {
    const page = document.getElementById('works-overview');
    const landing = document.getElementById('works-brand');
    const section = page?.closest('.portfolioScrollSection');
    const landingSection = landing?.closest('.portfolioScrollSection');
    const source = page?.querySelector('.ipProjectCard');
    const destination = landing?.querySelector('.uiPlainCover');
    const landingTitle = landing?.querySelector('.thirdPageFeatureCopy h2');
    const landingSubtitle = landing?.querySelector('.thirdPageFeatureCopy p');
    const sequence = section?.closest('.portfolioScrollSequence');
    if (!source || !destination || !sequence) return;
    const nativeProgress = () => {
      const top = section.getBoundingClientRect().top;
      return unit(-top / Math.max(1, landingSection.getBoundingClientRect().top - top));
    };
    let target = nativeProgress(), displayed = target;
    const controller = createIpChapterController(target);
    let frame = 0, refreshFrame = 0, last = 0, disposed = false;
    let start, end, viewport;
    const rectAtFullPage = (node, owner) => {
      const box = node.getBoundingClientRect();
      return { x: box.left, y: box.top - owner.getBoundingClientRect().top, width: box.width, height: box.height };
    };
    const measure = () => {
      start = rectAtFullPage(source, page);
      end = rectAtFullPage(destination, landing);
      viewport = { width: document.documentElement.clientWidth, height: page.clientHeight };
      for (const [original, preview] of [[landingTitle, arrivalTitle.current], [landingSubtitle, arrivalSubtitle.current]]) {
        if (!original) continue;
        const position = rectAtFullPage(original, landing), style = getComputedStyle(original);
        if (preview.textContent !== original.textContent) preview.textContent = original.textContent;
        Object.assign(preview.style, {
          left: `${position.x}px`, top: `${position.y}px`, width: `${position.width}px`, height: `${position.height}px`,
          fontFamily: style.fontFamily, fontSize: style.fontSize, fontWeight: style.fontWeight,
          fontStyle: style.fontStyle, visibility: style.visibility, opacity: style.opacity,
          letterSpacing: style.letterSpacing, lineHeight: style.lineHeight, color: style.color, textAlign: style.textAlign,
        });
        preview.dataset.editorProxyId = original.dataset.portfolioEditorId || '';
      }
    };
    const paint = state => {
      const { p, active, arriving } = state;
      root.current.dataset.ipPhase = state.phase;
      root.current.style.display = active ? 'block' : 'none';
      sequence.toggleAttribute('data-ip-transition', p < .99999 && section.getBoundingClientRect().top <= 1);
      sequence.toggleAttribute('data-ip-arrival', arriving);
      sequence.style.setProperty('--ip-character-opacity', String(1 - state.zoom));
      arrival.current.style.display = arriving ? 'block' : 'none';
      arrival.current.style.opacity = String(state.foregroundOpacity);
      landing.style.setProperty('--ui-native-heading-opacity', arriving ? '0' : '1');
      page.style.setProperty('--ip-cover-opacity', p > .00001 ? '0' : '1');
      // The entrance opacity animation can replay on reverse entry. Visibility
      // keeps the native card out of the composition while the portal owns it.
      page.toggleAttribute('data-ip-cover-hidden', p > .00001);
      page.style.setProperty('--ip-band-opacity', String(1 - state.zoom));
      landing.style.setProperty('--ui-cover-opacity', active && state.shrink > 0 ? '0' : '1');
      if (!active) return;
      // Once page five starts leaving, its landing rectangle leaves with it.
      // A trailing fixed overlay must never keep the cover pinned in the viewport.
      const landingOffset = Math.min(0, landing.getBoundingClientRect().top);
      const rect = ipCoverRect(state, start, { ...end, y: end.y + landingOffset }, viewport);
      arrival.current.style.transform = `translate3d(0, ${landingOffset}px, 0)`;
      Object.assign(surface.current.style, {
        width: `${rect.width}px`, height: `${rect.height}px`,
        transform: `translate3d(${rect.x}px, ${rect.y}px, 0)`,
        borderRadius: `${state.shrink > 0 ? 16 * state.shrink : mix(16, 0, state.zoom)}px`,
      });
      const scale = `scale(${mix(1.3, 1, state.zoom)})`;
      [rhino.current, post.current, ui.current].forEach(node => { node.style.transform = scale; });
      artwork.current.style.setProperty('--ip-postal-mix', String(state.postal));
      artwork.current.style.setProperty('--ip-ui-mix', String(state.ui));
      shade.current.style.opacity = String(1 - state.ui);
      artwork.current.dataset.projectId = state.ui >= .95 ? 'works-brand-1' : state.activeProject;
      names.current.style.opacity = String(state.title);
      names.current.style.transform = `translateY(${20 * (1 - state.title)}px)`;
      names.current.style.pointerEvents = state.title > .1 ? 'auto' : 'none';
      applyEditorTextState(titleOne.current, 1 - state.postal);
      applyEditorTextState(titleTwo.current, state.postal);
      titleOne.current.dataset.active = String(state.postal < .5);
      titleTwo.current.dataset.active = String(state.postal >= .5);
    };
    const leaveBeforeStart = () => {
      if (section.getBoundingClientRect().top < 0) return false;
      // Page boundaries follow native scroll immediately, never the trailing scrub.
      target = 0; displayed = 0; last = 0;
      controller.reset(0);
      paint(controller.update(0, performance.now()));
      return true;
    };
    const tick = now => {
      frame = 0;
      if (disposed || leaveBeforeStart()) return;
      // ScrollTrigger refresh callbacks may briefly report an older progress.
      // The actual page geometry remains the sole source of truth.
      target = nativeProgress();
      if (target === 1 && sequence.dataset.autoPlayback === 'true') {
        displayed = 1; last = 0;
        controller.reset(1);
        paint(controller.update(1, now));
        return;
      }
      const dt = last ? Math.min(64, now - last) : 16;
      last = now;
      displayed += (target - displayed) * (1 - Math.exp(-dt / 100));
      if (Math.abs(target - displayed) < 1e-6) displayed = target;
      let state = controller.update(displayed, now);
      // Finish the hand-off at the native page boundary, not after the scrub tail.
      // Keep the timed postal reveal intact when a fast scroll reaches it early.
      if (target === 1 && state.gate === 1 && state.postal === 1) {
        displayed = 1;
        state = controller.update(1, now);
      }
      paint(state);
      if (state.busy || displayed !== target) frame = requestAnimationFrame(tick);
      else last = 0;
    };
    const wake = () => { if (!disposed && !frame) frame = requestAnimationFrame(tick); };
    measure();
    const trigger = ScrollTrigger.create({
      trigger: section, start: 'top top', endTrigger: landingSection, end: 'top top',
      onUpdate: () => { target = nativeProgress(); wake(); },
      onRefresh: () => { measure(); target = nativeProgress(); wake(); },
    });
    const refresh = () => { measure(); trigger.refresh(); target = nativeProgress(); wake(); };
    const scheduleRefresh = () => {
      cancelAnimationFrame(refreshFrame);
      refreshFrame = requestAnimationFrame(refresh);
    };
    const sizes = new ResizeObserver(scheduleRefresh);
    [source, destination].forEach(node => sizes.observe(node));
    const styles = new MutationObserver(scheduleRefresh);
    [source, destination, source.parentElement, destination.parentElement, landingTitle, landingSubtitle,
      landingTitle?.parentElement, landingTitle?.closest('.fifthPageFeature')].filter(Boolean).forEach(node =>
      styles.observe(node, { attributes: true, attributeFilter: ['style', 'data-portfolio-editor-id'],
        childList: true, characterData: true, subtree: node === landingTitle || node === landingSubtitle }));
    const scroll = () => {
      target = nativeProgress();
      if (target === 0 && section.getBoundingClientRect().top >= 0) {
        cancelAnimationFrame(frame); frame = 0;
        leaveBeforeStart();
      } else wake();
    };
    window.addEventListener('scroll', scroll, { passive: true });
    window.addEventListener('pageshow', scheduleRefresh);
    window.visualViewport?.addEventListener('resize', scheduleRefresh);
    document.fonts.ready.then(() => { if (!disposed) scheduleRefresh(); });
    wake();
    return () => {
      disposed = true; cancelAnimationFrame(frame); cancelAnimationFrame(refreshFrame);
      trigger.kill(); sizes.disconnect(); styles.disconnect();
      window.removeEventListener('scroll', scroll);
      window.removeEventListener('pageshow', scheduleRefresh);
      window.visualViewport?.removeEventListener('resize', scheduleRefresh);
      sequence.removeAttribute('data-ip-transition'); sequence.removeAttribute('data-ip-arrival');
      sequence.style.removeProperty('--ip-character-opacity');
      page.style.removeProperty('--ip-cover-opacity'); page.style.removeProperty('--ip-band-opacity');
      page.removeAttribute('data-ip-cover-hidden');
      landing.style.removeProperty('--ui-cover-opacity'); landing.style.removeProperty('--ui-native-heading-opacity');
    };
  }, []);
  return createPortal(<div ref={root} className="ipScrollOverlay" style={{ display: 'none' }}>
    <div ref={surface} className="ipZoomSurface">
      <div ref={artwork} className="ipZoomArtwork" role="button" tabIndex={0} data-project-id="works-overview-1"
        aria-label="打开当前项目详情" data-editor-page="works-overview" data-editor-key="ip-scroll-artwork">
        <img ref={rhino} src="./media/portfolio/page-26.jpg" alt="犀有态度封面"
          data-editor-page="works-overview" data-editor-key="ip-scroll-rhino-image" draggable={false} />
        <img ref={post} src={postalCover} alt="邮宝封面" style={{ opacity: 0 }}
          data-editor-page="works-overview" data-editor-key="ip-scroll-post-image" draggable={false} />
        <img ref={ui} src="./media/portfolio/page-34.jpg" alt="寻镜封面" style={{ opacity: 0 }}
          data-editor-page="works-overview" data-editor-key="ip-scroll-ui-image" draggable={false} />
        <div ref={shade} className="ipCoverShade" data-editor-ignore aria-hidden="true" />
      </div>
    </div>
    <div ref={arrival} className="ipArrivalForeground" data-editor-ignore>
      <h2 ref={arrivalTitle} className="ipArrivalTitle" />
      <p ref={arrivalSubtitle} className="ipArrivalSubtitle" />
    </div>
    <div ref={names} className="ipZoomNames">
      <button ref={titleOne} type="button" data-project-id="works-overview-1" data-editor-page="works-overview"
        data-editor-state-color="true" data-editor-key="ip-scroll-rhino-name">犀有态度</button>
      <button ref={titleTwo} type="button" data-project-id="works-overview-2" data-editor-page="works-overview"
        data-editor-state-color="true" data-editor-key="ip-scroll-post-name">邮宝</button>
    </div>
  </div>, document.body);
}
