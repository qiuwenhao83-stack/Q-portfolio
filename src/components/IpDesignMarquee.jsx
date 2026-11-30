import React, { useLayoutEffect, useRef, useState } from 'react';
import './IpDesignMarquee.css';
import RisingGlyphs from './RisingGlyphs.jsx';

export default function IpDesignMarquee() {
  const band = useRef(null), strip = useRef(null), main = useRef(null), sub = useRef(null);
  const [title, setTitle] = useState('IP设计');
  const [subtitle, setSubtitle] = useState('IP Design');
  useLayoutEffect(() => {
    const heading = main.current, caption = sub.current;
    const editTitle = event => setTitle(event.detail.text);
    const editSubtitle = event => setSubtitle(event.detail.text);
    const sync = () => {
      const style = band.current.style;
      for (const [node, name] of [[heading, 'title'], [caption, 'subtitle']]) {
        const computed = getComputedStyle(node);
        style.setProperty(`--ip-design-${name}-size`, computed.fontSize);
        style.setProperty(`--ip-design-${name}-font`, computed.fontFamily);
        style.setProperty(`--ip-design-${name}-weight`, computed.fontWeight);
        style.setProperty(`--ip-design-${name}-color`, computed.color);
      }
      style.setProperty('--ip-design-duration', `${Math.max(1, strip.current.offsetWidth / 48)}s`);
    };
    heading.addEventListener('portfolio-editor-text', editTitle);
    caption.addEventListener('portfolio-editor-text', editSubtitle);
    const resize = new ResizeObserver(sync);
    [heading, caption, strip.current].forEach(node => resize.observe(node));
    const edits = new MutationObserver(sync);
    [heading, caption].forEach(node => edits.observe(node, { attributes: true, attributeFilter: ['style'] }));
    const visible = new IntersectionObserver(([entry]) => {
      band.current?.style.setProperty('--ip-design-play-state', entry.isIntersecting ? 'running' : 'paused');
    });
    visible.observe(band.current);
    sync();
    return () => {
      visible.disconnect();
      resize.disconnect(); edits.disconnect();
      heading.removeEventListener('portfolio-editor-text', editTitle);
      caption.removeEventListener('portfolio-editor-text', editSubtitle);
    };
  }, []);
  const pair = (id, source) => <div className="ipDesignPair" key={id} data-editor-ignore={source ? undefined : true}>
    <h2 ref={source ? main : undefined} className="ipDesignTitle" data-editor-key={source ? 'ip-design-loop-title' : undefined}
      data-editor-proxy={source ? undefined : 'ip-design-loop-title'}
      data-editor-text-container="true" data-editor-react-text="true" data-editor-loop-text="true" data-editor-text-value={title}
      aria-label={title}><RisingGlyphs text={title} /></h2>
    <p ref={source ? sub : undefined} className="ipDesignSubtitle" data-editor-key={source ? 'ip-design-loop-subtitle' : undefined}
      data-editor-proxy={source ? undefined : 'ip-design-loop-subtitle'}
      data-editor-text-container="true" data-editor-react-text="true" data-editor-loop-text="true" data-editor-text-value={subtitle}
      aria-label={subtitle}><RisingGlyphs text={subtitle} /></p>
  </div>;
  return <div ref={band} className="ipDesignBand" data-editor-key="ip-design-loop-band" aria-label="IP设计循环标题">
    <div className="ipDesignRail">
      <div ref={strip} className="ipDesignStrip">{[0, 1, 2, 3].map(i => pair(i, i === 0))}</div>
      <div className="ipDesignStrip" data-editor-ignore aria-hidden="true">{[4, 5, 6, 7].map(i => pair(i, false))}</div>
    </div>
  </div>;
}
