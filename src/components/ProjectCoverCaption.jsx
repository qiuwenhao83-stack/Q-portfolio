import React from 'react';

export default function ProjectCoverCaption({ title, editorKey }) {
  return (
    <>
      <span className="projectCoverMask" aria-hidden="true" />
      <span className="projectCoverTitle" data-editor-key={editorKey}>{title}</span>
    </>
  );
}
