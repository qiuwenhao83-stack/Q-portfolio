import React, { useLayoutEffect, useRef, useState } from 'react';
import './SeventhPageMarquee.css';
import RisingGlyphs from './RisingGlyphs.jsx';

function LoopLine({ position, initialText, as: Tag }) {
  const row = useRef(null), source = useRef(null), group = useRef(null);
  const [text, setText] = useState(initialText);
  const editorKey = `seventh-loop-${position}`;
  useLayoutEffect(() => {
    const node = source.current;
    const change = event => setText(String(event.detail.text ?? ''));
    const sync = () => {
      row.current.style.setProperty('--loop-duration', `${Math.max(1, group.current.offsetWidth / 52)}s`);
    };
    node.addEventListener('portfolio-editor-text', change);
    const resize = new ResizeObserver(sync);
    resize.observe(node); resize.observe(group.current);
    const visible = new IntersectionObserver(([entry]) => {
      row.current.style.setProperty('--loop-play-state', entry.isIntersecting ? 'running' : 'paused');
    });
    visible.observe(row.current);
    sync();
    return () => {
      node.removeEventListener('portfolio-editor-text', change);
      resize.disconnect(); visible.disconnect();
    };
  }, []);
  const copies = () => [0, 1, 2].map(index => <span key={index} className="seventhLoopText"
    data-editor-ignore data-editor-proxy={editorKey} aria-hidden="true"><RisingGlyphs text={text} /></span>);
  return <div ref={row} className={`seventhLoopLine seventhLoopLine--${position}`}
    data-editor-key={`seventh-loop-row-${position}`} aria-label={`${initialText}循环文字`}>
    <Tag ref={source} className="seventhLoopSource" data-editor-key={editorKey}
      data-editor-text-container="true" data-editor-react-text="true" data-editor-loop-text="true"
      data-editor-text-value={text} aria-label={text}>
      <span className="seventhLoopTrack" data-editor-ignore>
        <span ref={group} className="seventhLoopGroup">{copies()}</span>
        <span className="seventhLoopGroup" aria-hidden="true">{copies()}</span>
      </span>
    </Tag>
  </div>;
}

export default function SeventhPageMarquee() {
  return <>
    <LoopLine position="top" initialText="AI产品开发" as="h2" />
    <LoopLine position="bottom" initialText="AI Product Development" as="p" />
  </>;
}
