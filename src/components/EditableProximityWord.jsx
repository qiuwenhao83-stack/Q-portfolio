import React, { useLayoutEffect, useRef, useState } from 'react';
import VariableProximity from './VariableProximity.jsx';

export default function EditableProximityWord({ label, className, editorKey }) {
  const ref = useRef(null);
  const [text, setText] = useState(label);
  useLayoutEffect(() => {
    const root = ref.current;
    const change = event => setText(event.detail.text);
    root.addEventListener('portfolio-editor-text', change);
    return () => root.removeEventListener('portfolio-editor-text', change);
  }, []);
  return <p ref={ref} className={className} data-editor-key={editorKey}
    data-editor-text-container="true" data-editor-react-text="true">
    <VariableProximity label={text} containerRef={ref} data-editor-ignore
      fromFontVariationSettings="'wght' 900" toFontVariationSettings="'wght' 100"
      radius={180} falloff="exponential" smoothing={0.1} idleWave />
  </p>;
}
