import React, { useEffect, useState } from 'react';

const timeLabel = seconds => `${Math.floor((seconds || 0) / 60)}:${String(Math.floor((seconds || 0) % 60)).padStart(2, '0')}`;

export default function SixthVideoControls({ videoRef, title }) {
  const [media, setMedia] = useState({ time: 0, duration: 0, paused: false, muted: true, volume: 1, rate: 1 });
  useEffect(() => {
    const node = videoRef.current;
    const sync = () => setMedia({ time: node.currentTime, duration: Number.isFinite(node.duration) ? node.duration : 0,
      paused: node.paused, muted: node.muted, volume: node.volume, rate: node.playbackRate });
    const events = ['timeupdate', 'loadedmetadata', 'durationchange', 'play', 'pause', 'volumechange', 'ratechange'];
    events.forEach(event => node.addEventListener(event, sync));
    sync();
    return () => events.forEach(event => node.removeEventListener(event, sync));
  }, [videoRef]);
  return <div className="sixthCinemaControls" data-editor-ignore>
    <input type="range" className="sixthCinemaProgress" aria-label={`${title}播放进度`}
      min={0} max={media.duration || 1} step={.05} value={Math.min(media.time, media.duration || 1)}
      onChange={event => { if (media.duration) videoRef.current.currentTime = Number(event.target.value); }} />
    <div className="sixthCinemaButtons">
      <button type="button" onClick={() => { const node = videoRef.current; if (node.paused) node.play().catch(() => {}); else node.pause(); }}>
        {media.paused ? '播放' : '暂停'}</button>
      <span className="sixthCinemaTime">{timeLabel(media.time)} / {timeLabel(media.duration)}</span>
      <button type="button" onClick={() => {
        const node = videoRef.current;
        node.muted = !node.muted;
        node.dataset.audioEnabled = String(!node.muted);
      }}>{media.muted ? '取消静音' : '静音'}</button>
      <input type="range" aria-label={`${title}音量`} min={0} max={1} step={.05} value={media.muted ? 0 : media.volume}
        onChange={event => {
          const node = videoRef.current, volume = Number(event.target.value);
          node.volume = volume; node.muted = volume === 0; node.dataset.audioEnabled = String(volume > 0);
        }} />
      <label>倍速 <select aria-label={`${title}播放速度`} value={media.rate}
        onChange={event => { videoRef.current.playbackRate = Number(event.target.value); }}>
        {[.75, 1, 1.25, 1.5, 2].map(rate => <option key={rate} value={rate}>{rate}×</option>)}
      </select></label>
    </div>
  </div>;
}
