import LoopingBackgroundVideo from './LoopingBackgroundVideo.jsx';
import contourBackground from '../assets/portfolio-contour-background.png?inline';
import React, { Children, useEffect, useRef } from 'react';
import { RESUME_MOTION, sequenceVideoTime, sixthCharacterOffset } from './resume-motion.js';
import { finalVideoTime } from './presented-video-frame.js';
import { SIXTH_VIDEO_MOTION } from './sixth-video-motion.js';

const SEEK_INTERVAL = 1000 / 30;

export default function PortfolioScrollSequence({ children }) {
  const sequenceRef = useRef(null);
  const stageRef = useRef(null);
  const videoRef = useRef(null);
  const pages = Children.toArray(children);

  useEffect(() => {
    const sequence = sequenceRef.current;
    const stage = stageRef.current;
    const video = videoRef.current;
    let frame = 0;
    let lastSeek = -Infinity;
    let initialFramePresented = false;

    function schedule() {
      if (!frame) frame = window.requestAnimationFrame(sync);
    }

    function sync(now) {
      frame = 0;
      const sixth = sequence.querySelector('#works-ai');
      sequence.style.setProperty('--sixth-character-offset', `${sixthCharacterOffset(sixth?.getBoundingClientRect().top ?? 0)}px`);
      if (sequence.dataset.autoPlayback === 'true') return;
      if (!Number.isFinite(video.duration) || video.duration <= 0 || video.seeking) return;

      const distance = sequence.scrollHeight - stage.offsetHeight;
      if (distance <= 0) return;
      const target = finalVideoTime(sequenceVideoTime(sequence, stage.offsetHeight), video.duration);
      // A tiny initial seek replaces the transparent loading poster with the decoded first frame.
      if (!initialFramePresented && video.readyState >= 2) {
        initialFramePresented = true;
        lastSeek = now;
        video.currentTime = Math.max(0.0001, target);
        return;
      }
      if (Math.abs(target - video.currentTime) < 0.001) return;

      if (now - lastSeek < SEEK_INTERVAL) {
        schedule();
        return;
      }
      lastSeek = now;
      video.currentTime = target;
    }

    const viewport = window.visualViewport;
    const observer = new ResizeObserver(schedule);
    observer.observe(sequence);
    observer.observe(stage);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    window.addEventListener('pageshow', schedule);
    viewport?.addEventListener('resize', schedule);
    const mediaEvents = ['loadedmetadata', 'loadeddata', 'seeked'];
    mediaEvents.forEach((event) => video.addEventListener(event, schedule));
    schedule();

    return () => {
      window.cancelAnimationFrame(frame);
      sequence.style.removeProperty('--sixth-character-offset');
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('pageshow', schedule);
      viewport?.removeEventListener('resize', schedule);
      mediaEvents.forEach((event) => video.removeEventListener(event, schedule));
    };
  }, [pages.length]);

  return (
    <div className="portfolioScrollSequence" ref={sequenceRef} style={{ '--resume-hold-screens': RESUME_MOTION.holdScreens, '--sixth-video-screens': SIXTH_VIDEO_MOTION.screens }}>
      <div className="portfolioScrollBackground" data-editor-ignore aria-hidden="true">
        <div className="portfolioContourBackground" style={{ backgroundImage: `url("${contourBackground}")` }}>
          <LoopingBackgroundVideo />
        </div>
      </div>
      <div className="portfolioScrollMedia" data-editor-ignore>
        <div className="portfolioScrollStage" ref={stageRef}>
          <video ref={videoRef} className="portfolioScrollVideo"
            data-editor-page="about-vision" data-editor-key="portfolio-scroll-video" aria-label="第二至第七屏共享滚动视频"
            src="./media/portfolio-scroll-no-six-seven.webm" poster="./media/portfolio-scroll-cutout-poster.png"
            preload="auto" muted playsInline />
          <img className="portfolioScrollVideo ipTransitionCharacter" src="./media/portfolio-ip-hold.png" alt="" aria-hidden="true" />
          <video className="portfolioScrollVideo portfolioEnterVideo" aria-hidden="true"
            src="./media/portfolio-enter-eased.webm" preload="auto" muted playsInline />
          <video className="portfolioScrollVideo portfolioReturnVideo" aria-hidden="true"
            src="./media/portfolio-return-eased.webm" preload="auto" muted playsInline />
          <video className="portfolioScrollVideo portfolioSixthEnterVideo" aria-hidden="true"
            src="./media/portfolio-five-six-enter-eased.webm" preload="auto" muted playsInline />
          <video className="portfolioScrollVideo portfolioSixthReturnVideo" aria-hidden="true"
            src="./media/portfolio-five-six-return-eased.webm" preload="auto" muted playsInline />
        </div>
      </div>
      <div className="portfolioScrollPages">
        {pages.map((page) => <div className={`portfolioScrollSection${page.props.page?.id === 'works-overview' ? ' portfolioScrollSection--ip' : page.props.page?.id === 'works-brand' ? ' portfolioScrollSection--ui' : page.props.page?.id === 'works-ai' ? ' portfolioScrollSection--video-showcase' : ''}`} key={page.key}>{page}</div>)}
      </div>
    </div>
  );
}
