import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { numberedColor } from './numberedArtwork.js';
import Iridescence from './Iridescence.jsx';
import { aiVideoProjects } from '../aiVideoProjects.js';
import { aiProductProjects } from '../aiProductProjects.js';
import { projectIntroductions } from '../projectIntroductions.js';
import './ProjectDetail.css';

const CARD_SELECTOR = '[data-project-id], .imageAccordionItem, .ipProjectCard, .ipProjectChoice, .tilted-card, .depth-carousel__card, .carousel-slide';
const detailImage = (src) => src.replace(/\.(?:jpe?g|png)$/i, '.webp');
const GROUP_NAMES = {
  'about-process': '品牌视觉与平面设计',
  'works-overview': 'IP形象创意设计',
  'works-brand': 'UI界面设计',
  'works-ai': 'AI视频创意',
  'works-visual': 'AI交互产品',
};
const PORTFOLIO_PAGE_RANGES = {
  'about-process-1': { first: 6, count: 8 },
  'about-process-2': { first: 14, count: 6 },
  'works-overview-1': { first: 21, count: 6 },
  'works-overview-2': { first: 27, count: 6 },
  'works-brand-1': { first: 34, count: 6 },
  'works-ai-1': aiVideoProjects[0],
  'works-ai-2': aiVideoProjects[1],
  'works-visual-1': aiProductProjects[0],
  'works-visual-2': aiProductProjects[1],
  'works-visual-3': aiProductProjects[2],
};

function insetFor(element) {
  const rect = element.getBoundingClientRect();
  return `inset(${Math.max(0, rect.top)}px ${Math.max(0, window.innerWidth - rect.right)}px ${Math.max(0, window.innerHeight - rect.bottom)}px ${Math.max(0, rect.left)}px round 16px)`;
}

function ProjectVideo({ title, file, poster, sheetNumber, playerRef }) {
  const videoRef = useRef(null);
  const stageRef = useRef(null);

  useEffect(() => {
    const player = playerRef.current;
    let wasFullscreen = false;
    const syncFullscreen = () => {
      if (document.fullscreenElement === stageRef.current) {
        wasFullscreen = true;
      } else if (wasFullscreen) {
        wasFullscreen = false;
        if (player.open) player.close();
      }
    };
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => document.removeEventListener('fullscreenchange', syncFullscreen);
  }, [playerRef]);

  const play = () => {
    playerRef.current.showModal();
    videoRef.current.play().catch(() => {});
    stageRef.current.requestFullscreen?.().catch(() => {});
  };

  const stop = () => {
    videoRef.current.pause();
    if (document.fullscreenElement === stageRef.current) document.exitFullscreen().catch(() => {});
  };

  return (
    <div className="projectDetailSheet projectVideoSheet" data-editor-key={`sheet-${sheetNumber}`}>
      <img className="projectVideoPoster" data-editor-key="video-poster" src={detailImage(poster.src)}
        alt={`${title}视频封面`} width={poster.width} height={poster.height} loading="lazy" draggable={false} />
      <button className="projectVideoPlay" data-editor-key="video-play" type="button" onClick={play}
        aria-label={`全屏播放${title}`}>
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M8 5l12 7-12 7z" fill="currentColor" /></svg>
        <span>播放{title}</span>
      </button>
      <dialog ref={playerRef} className="projectVideoPlayer" aria-label={`${title}视频播放器`} onClose={stop}>
        <div ref={stageRef} className="projectVideoStage">
          <video ref={videoRef} data-editor-key="video" aria-label={title} src={`./media/portfolio/${file}`}
            poster={detailImage(poster.src)} preload="none" controls controlsList="nofullscreen" playsInline />
          <button className="projectVideoExit" data-editor-key="video-exit" type="button"
            onClick={() => playerRef.current.close()}>退出全屏</button>
        </div>
      </dialog>
    </div>
  );
}

export default function ProjectDetail() {
  const [project, setProject] = useState(null);
  const rootRef = useRef(null);
  const scrollRef = useRef(null);
  const exitRef = useRef(null);
  const videoPlayerRef = useRef(null);
  const closingRef = useRef(false);
  const animationRef = useRef(null);
  const pauseUntil = useRef(0);

  useEffect(() => {
    let pointerStart = null;
    let dragged = false;
    const pointerDown = (event) => {
      pointerStart = event.target.closest(CARD_SELECTOR) ? { x: event.clientX, y: event.clientY } : null;
      dragged = false;
    };
    const pointerMove = (event) => {
      if (pointerStart && Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y) > 6) dragged = true;
    };
    const open = (event) => {
      if (project || document.body.classList.contains('portfolioEditorMode')) return;
      if (event.type === 'click' && event.detail > 0 && dragged) return;
      if (event.type === 'keydown' && !['Enter', ' '].includes(event.key)) return;
      const card = event.target.closest(CARD_SELECTOR);
      const explicitId = card?.dataset.projectId;
      const groupId = explicitId && Object.keys(GROUP_NAMES).find(key => explicitId.startsWith(key + '-'));
      const page = groupId ? document.getElementById(groupId) : card?.closest('.page');
      if (page?.id === 'works-ai') return;
      if (!card || !GROUP_NAMES[page?.id] || event.target.closest('.visualEditorPanel, .carousel-controls, .depth-carousel__dots')) return;
      if (event.type === 'keydown' && event.target !== card) return;
      event.preventDefault();
      event.stopPropagation();
      const siblings = [...page.querySelectorAll(card.matches('.ipProjectChoice') ? '.ipProjectChoice' : card.matches('.ipProjectCard') ? '.ipProjectCard' : CARD_SELECTOR)];
      let index = siblings.indexOf(card);
      if (card.matches('.ipProjectCard')) index = [...page.querySelectorAll('.ipProjectChoice')].findIndex((node) => node.getAttribute('aria-pressed') === 'true');
      index = explicitId ? Number(explicitId.split('-').at(-1)) - 1 : Math.max(0, index);
      const id = `${page.id}-${index + 1}`;
      const name = card.querySelector('.imageAccordionTitle, .ipProjectName')?.textContent ||
        (card.matches('.ipProjectCard') ? page.querySelector('.ipProjectChoice.isActive .ipProjectName')?.textContent : null) ||
        card.querySelector('.projectCoverTitle')?.textContent || projectIntroductions[id]?.title ||
        `${GROUP_NAMES[page.id]} ${String(index + 1).padStart(2, '0')}`;
      pauseUntil.current = 0;
      closingRef.current = false;
      setProject({ id, name, index, source: card, origin: insetFor(card) });
    };
    document.addEventListener('click', open, true);
    document.addEventListener('keydown', open, true);
    document.addEventListener('pointerdown', pointerDown, true);
    document.addEventListener('pointermove', pointerMove, true);
    // Non-button cards also support keyboard activation.
    const cards = [...document.querySelectorAll(CARD_SELECTOR)];
    const originals = cards.map((card) => [card, card.getAttribute('tabindex')]);
    cards.forEach((card) => { if (!card.matches('button')) card.setAttribute('tabindex', '0'); });
    return () => {
      document.removeEventListener('click', open, true);
      document.removeEventListener('keydown', open, true);
      document.removeEventListener('pointerdown', pointerDown, true);
      document.removeEventListener('pointermove', pointerMove, true);
      originals.forEach(([card, value]) => value === null ? card.removeAttribute('tabindex') : card.setAttribute('tabindex', value));
    };
  }, [project]);

  const close = () => {
    if (!project || closingRef.current) return;
    closingRef.current = true;
    animationRef.current?.cancel();
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const animation = rootRef.current.animate([
      { clipPath: 'inset(0px round 0px)', opacity: 1 },
      { clipPath: project.source.isConnected ? insetFor(project.source) : project.origin, opacity: 0.35 },
    ], { duration: reduced ? 0 : 450, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' });
    animationRef.current = animation;
    animation.finished.then(() => setProject(null)).catch(() => {});
  };

  useEffect(() => {
    if (!project) return;
    const previousFocus = document.activeElement;
    const overflow = document.body.style.overflow;
    const padding = document.body.style.paddingRight;
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = 'hidden';
    if (scrollbar) document.body.style.paddingRight = `${scrollbar}px`;
    const background = [...document.querySelectorAll('.deck, .topNav, .guideToggle')];
    const inertBefore = background.map((node) => node.inert);
    background.forEach((node) => { node.inert = true; });
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    animationRef.current = rootRef.current.animate([
      { clipPath: project.origin }, { clipPath: 'inset(0px round 0px)' },
    ], { duration: reduced ? 0 : 650, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' });
    exitRef.current?.focus({ preventScroll: true });
    const escape = (event) => {
      if (event.key === 'Escape' && !videoPlayerRef.current?.open && !document.body.classList.contains('portfolioEditorMode')) {
        event.preventDefault(); close();
      }
    };
    window.addEventListener('keydown', escape);
    return () => {
      animationRef.current?.cancel();
      document.body.style.overflow = overflow;
      document.body.style.paddingRight = padding;
      background.forEach((node, index) => { node.inert = inertBefore[index]; });
      window.removeEventListener('keydown', escape);
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, [project]);

  useEffect(() => {
    if (!project) return;
    let frame;
    let last = 0;
    let position = scrollRef.current?.scrollTop || 0;
    let written = position;
    const tick = (now) => {
      const area = scrollRef.current;
      const dt = last ? Math.min(50, now - last) : 0;
      last = now;
      if (area && now > pauseUntil.current && !videoPlayerRef.current?.open
        && !document.hidden && !document.body.classList.contains('portfolioEditorMode')) {
        if (Math.abs(area.scrollTop - written) > 1) position = area.scrollTop;
        position = Math.min(Math.max(0, area.scrollHeight - area.clientHeight), position + dt * 0.035);
        area.scrollTop = position;
        written = area.scrollTop;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [project]);

  if (!project) return null;
  const portfolioPages = PORTFOLIO_PAGE_RANGES[project.id];
  const introduction = projectIntroductions[project.id];
  const pageCount = portfolioPages?.pages?.length ?? portfolioPages?.count ?? 5;
  const pauseForInput = () => { pauseUntil.current = performance.now() + 2500; };
  return createPortal(
    <div ref={rootRef} className="projectDetail page" id={`detail-${project.id}`}
      data-editor-page-name={`项目展示 · ${project.name}`} role="dialog" aria-modal="true" aria-label={project.name}>
      <aside className="projectDetailRail" data-editor-key="rail">
        <div className="projectDetailRailEffect" data-editor-key="rail-background">
          <div className="projectDetailRailCanvas" data-editor-ignore>
            <Iridescence color="#200b46" brightness={1.5} resolution={0.8} />
          </div>
        </div>
        <img className="projectDetailLogo" data-editor-key="logo" src="./media/q-logo.webp" alt="Q 标志" />
        <button ref={exitRef} className="projectDetailExit" data-editor-key="exit" type="button" onClick={close} aria-label="退出项目展示">
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
          <span>退出</span>
        </button>
      </aside>
      <div className="projectDetailMain" data-editor-key="main"
        style={{ '--project-main-color': introduction?.color, color: introduction?.ink }}>
        <div className="projectDetailIntro" data-editor-key="main-introduction">
          <h2 data-editor-key="main-label">{project.name}</h2>
          {introduction && <p data-editor-key="main-description">{introduction.description}</p>}
        </div>
      </div>
      <div className="projectDetailRight">
        <div ref={scrollRef} className="projectDetailScroll" tabIndex={0} aria-label="项目展示页面，可滚动"
          onWheel={pauseForInput} onPointerDown={pauseForInput} onKeyDown={pauseForInput}>
          {Array.from({ length: pageCount }, (_, index) => {
            const pdfPage = portfolioPages?.pages?.[index] ?? (portfolioPages ? portfolioPages.first + index : null);
            const cover = index === 0 ? portfolioPages?.cover : null;
            return (
              <div className="projectDetailSheet" key={index} data-editor-key={`sheet-${index + 1}`}
                style={pdfPage ? undefined : { background: numberedColor(index) }}>
                {pdfPage ? (
                  <img className="projectDetailArtwork" data-editor-key={`artwork-${index + 1}`}
                    src={cover ? detailImage(cover.src) : `./media/portfolio/page-${String(pdfPage).padStart(2, '0')}.webp`}
                    alt={cover ? `${portfolioPages.video.title}项目封面` : `${project.name}，作品集第 ${pdfPage} 页`}
                    width={cover?.width ?? 1920} height={cover?.height ?? 1080}
                    loading="lazy" draggable={false} />
                ) : (
                  <p data-editor-key={`number-${index + 1}`}>{String(index + 1).padStart(2, '0')}</p>
                )}
              </div>
            );
          })}
          {portfolioPages?.video && (
            <ProjectVideo {...portfolioPages.video} poster={portfolioPages.cover}
              sheetNumber={pageCount + 1} playerRef={videoPlayerRef} />
          )}
        </div>
      </div>
    </div>, document.body,
  );
}
