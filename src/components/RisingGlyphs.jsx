import React from 'react';

export default function RisingGlyphs({ text }) {
  return Array.from(String(text ?? '')).map((glyph, index) => <span key={index}
    className="pageEntryGlyphMask" data-editor-ignore aria-hidden="true">
    <span className="pageEntryGlyph" style={{ '--entry-delay': `${Math.min(index * 18, 420)}ms` }}>{glyph}</span>
  </span>);
}
