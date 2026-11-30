import React, { useEffect, useRef } from 'react';

export default function LoopingBackgroundVideo() {
  const ref = useRef(null);
  useEffect(() => {
    const video = ref.current;
    let visible = false, disposed = false;
    const sync = () => {
      const mode = document.documentElement.dataset.portfolioBackground;
      if (visible && !document.hidden && (!mode || mode === 'video')) {
        video.muted = true;
        video.play().catch(() => {});
      } else video.pause();
    };
    const intersection = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    intersection.observe(video.parentElement);
    const appearance = new MutationObserver(sync);
    appearance.observe(document.documentElement, { attributes: true, attributeFilter: ['data-portfolio-background'] });
    document.addEventListener('visibilitychange', sync);
    const ready = () => { if (!disposed) sync(); };
    video.addEventListener('loadeddata', ready);
    return () => {
      disposed = true; video.pause(); intersection.disconnect(); appearance.disconnect();
      document.removeEventListener('visibilitychange', sync); video.removeEventListener('loadeddata', ready);
    };
  }, []);
  return <video ref={ref} className="portfolioLoopingBackground" src="./media/portfolio-background-loop-rev2.mp4"
    poster="./media/portfolio-background-poster-rev2.jpg" autoPlay loop muted playsInline preload="auto" aria-hidden="true" />;
}
