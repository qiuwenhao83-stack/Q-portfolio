import React, { forwardRef, useImperativeHandle, useLayoutEffect, useRef, useState, useId } from 'react';

// Use the carousel's actual frame position and inverse lens mapping, rather
// than running a second timer that can drift when cards pause or resize.
export default forwardRef(function BrandRibbonText({ position = 'top', initialLabel = '品牌视觉', editorKey = 'brand-ribbon-text' }, ref) {
  const root = useRef(null), svg = useRef(null), path = useRef(null);
  const run = useRef(null), measure = useRef(null), cache = useRef('');
  const [label, setLabel] = useState(initialLabel);
  const pathId = `brand-ribbon-${useId().replace(/:/g, '')}`;
  useLayoutEffect(() => {
    const element = root.current;
    const change = event => {
      // Older saved layouts included two copies. Keep only their shared source.
      const text = String(event.detail.text ?? '');
      const parts = text.split(/[♥♡]/).map(part => part.trim()).filter(Boolean);
      const source = parts.length > 1 && parts.every(part => part === parts[0]) ? parts[0] : text;
      cache.current = '';
      setLabel(source);
    };
    element.addEventListener('portfolio-editor-text', change);
    return () => element.removeEventListener('portfolio-editor-text', change);
  }, []);
  useImperativeHandle(ref, () => ({
    update({ width, height, pos, cardH, uniforms: u, alpha }) {
      if (!path.current || !run.current) return;
      const [cx, cy] = u.uCenter.value, [hw, hh] = u.uHalf.value;
      const a = u.uAngle.value, ca = Math.cos(a), sa = Math.sin(a);
      const exponent = u.uExponent.value, inner = u.uInner.value, outer = u.uOuter.value;
      const flow = u.uFlow.value * u.uStrength.value;
      const fontSize = parseFloat(getComputedStyle(root.current).fontSize);
      const sourceY = position === 'bottom'
        ? height / 2 + cardH / 2 + fontSize * 1.3
        : height / 2 - cardH / 2 - Math.max(14, fontSize * 0.3);
      const key = [width, height, cardH, cx, cy, hw, hh, a, exponent, inner, outer, flow, fontSize, label].join('|');
      if (key !== cache.current) {
        cache.current = key;
        svg.current.setAttribute('viewBox', `0 0 ${width} ${height}`);
        const points = [];
        for (let x = -width; x <= width * 2; x += width / 100) {
          const sourceAt = y => {
            const rx = x - cx, ry = cy - y;
            const lx = ca * rx + sa * ry, ly = -sa * rx + ca * ry;
            const kx = Math.max(Math.abs(lx) / hw, 1e-5), ky = Math.max(Math.abs(ly) / hh, 1e-5);
            const nd = (kx ** exponent + ky ** exponent) ** (1 / exponent);
            const gx = kx ** (exponent - 1) * Math.sign(lx) / hw * nd ** (1 - exponent);
            const gy = ky ** (exponent - 1) * Math.sign(ly) / hh * nd ** (1 - exponent);
            const len = Math.max(Math.hypot(gx, gy), 1e-6);
            const nx = ca * gx / len - sa * gy / len;
            const t = Math.min(1, Math.max(0, ((nd - 1) / len + inner) / (inner + outer)));
            const ramp = t*t*t*(t*(t*6-15)+10), slope = 16*t*t*(1-t)*(1-t);
            const st = Math.min(1, Math.max(0, (Math.abs(rx / (width / 2)) - 0.02) / 0.28));
            const side = st*st*(3-2*st) * (u.uCurl.value === 0 ? Math.sign(rx) : u.uCurl.value);
            return y + ramp * side * flow + nx * nx * side * slope * flow * 0.35;
          };
          let lo = -height * 2, hi = height * 3;
          for (let i = 0; i < 22; i++) {
            const mid = (lo + hi) / 2;
            if (sourceAt(mid) < sourceY) lo = mid; else hi = mid;
          }
          points.push(`${points.length ? 'L' : 'M'}${x.toFixed(2)},${((lo + hi) / 2).toFixed(2)}`);
        }
        path.current.setAttribute('d', points.join(' '));
      }
      const unit = measure.current?.getComputedTextLength() || 1;
      run.current.setAttribute('startOffset', String(-((pos % unit + unit) % unit)));
      svg.current.style.opacity = String(alpha);
    },
  }), [label, position]);
  return <p ref={root} className={`brandRibbonText brandRibbonText-${position}`} data-editor-key={editorKey}
    data-editor-text-container="true" data-editor-react-text="true" data-editor-text-value={label} data-editor-loop-text="true"
    aria-label={label}>
    <svg ref={svg} data-editor-ignore aria-hidden="true" width="100%" height="100%">
      <defs><path ref={path} id={pathId} /></defs>
      <text ref={measure} visibility="hidden">{label + '　　 '}</text>
      <text><textPath ref={run} href={`#${pathId}`}>{(label + '　　 ').repeat(50)}</textPath></text>
    </svg>
  </p>;
});
