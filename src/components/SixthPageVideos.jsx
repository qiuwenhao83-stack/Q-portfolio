import React, { createRef, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import useSixthVideoTransition from './useSixthVideoTransition.js';
import WarpText from './WarpText.jsx';
import './SixthPageVideos.css';

function WarpHeading({ as: Tag, children }) {
  const root = useRef(null);
  const [text, setText] = useState(children);
  useLayoutEffect(() => {
    const node = root.current;
    const change = event => setText(String(event.detail.text ?? ''));
    node.addEventListener('portfolio-editor-text', change);
    return () => node.removeEventListener('portfolio-editor-text', change);
  }, []);
  return <Tag ref={root} data-editor-react-text="true" data-editor-text-container="true"
    data-editor-text-value={text} aria-label={text}>
    <span className="sixthWarpVisual" data-editor-ignore>
      <WarpText text={text} fontSize="inherit" fontWeight="inherit" letterSpacing="inherit"
        lineHeight={1.2} intro={false} chromatic={.35} />
    </span>
  </Tag>;
}

export default function SixthPageVideos({ projects }) {
  const feature = useRef(null), overlay = useRef(null);
  const slots = useMemo(() => projects.map(() => createRef()), [projects]);
  const surfaces = useMemo(() => projects.map(() => createRef()), [projects]);
  const videos = useMemo(() => projects.map(() => createRef()), [projects]);
  useSixthVideoTransition({ feature, overlay, slots, surfaces, videos });
  return <>
    <div ref={feature} className="sixthPageFeature sixthPageVideos" aria-label="AI视频创意">
      <div className="thirdPageFeatureCopy">
        <WarpHeading as="h2">AI视频创意</WarpHeading>
        <WarpHeading as="p">AI Video Creation</WarpHeading>
      </div>
      <div className="sixthVideoGrid" data-editor-key="ai-video-pair">
        {projects.map(({ video: media }, index) => <div key={media.file} ref={slots[index]}
          className="sixthDirectVideo" data-editor-key={`ai-direct-video-${index + 1}`}
          data-video-title={media.title} aria-label={`${media.title}视频位置`} />)}
      </div>
    </div>
    {createPortal(<div ref={overlay} className="sixthVideoOverlay" style={{ display: 'none' }}>
      {projects.map(({ cover, video: media }, index) => <div ref={surfaces[index]} key={media.file}
        className="sixthVideoSurface" data-editor-proxy={`ai-direct-video-${index + 1}`}>
        <video ref={videos[index]} src={`./media/portfolio/${media.file}`} poster={cover.src}
          aria-label={`${media.title}视频`} data-editor-page="works-ai" data-editor-key={`ai-video-${index + 1}`}
          muted loop playsInline preload="auto" controlsList="nofullscreen" disablePictureInPicture
          onVolumeChange={event => {
            const video = event.currentTarget;
            if (video.closest('[data-cinema-full]')) video.dataset.audioEnabled = String(!video.muted && video.volume > 0);
          }} />
        <h2 className="sixthCinemaTitle" data-editor-page="works-ai" data-editor-key={`ai-fullscreen-title-${index + 1}`}
          data-editor-proxy={`ai-fullscreen-title-${index + 1}`}>{media.title}</h2>
      </div>)}
    </div>, document.body)}
  </>;
}
