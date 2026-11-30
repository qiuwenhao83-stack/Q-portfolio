const gap = '\u3000'.repeat(20);

export const resumeSummaryText = [
  ['你好！我叫邱文昊', '做事认真细致'],
  ['具备良好的沟通协作', '与自主学习能力'],
  ['拥有品牌视觉、', 'UI及IP设计能力'],
  ['熟悉AIGC创作', '与Agent开发'],
  ['注重创意落地', '和用户体验。'],
].map(([left, right]) => `${left}${gap}${right}`).join('\n');

// Reformat only the existing introduction from this revision; keep every other saved edit.
export function prepareResumeLayout(layout) {
  const id = 'about-vision.key.resume-summary-left';
  const edit = layout[id];
  const compact = (text) => text.replace(/\s/g, '');
  const previous = '你好！我叫邱文昊\n具备良好的沟通协作与自主学习能力\n做事认真细致\n拥有品牌视觉、UI及IP设计能力\n熟悉AIGC创作与Agent开发\n注重创意落地和用户体验。';
  if (typeof edit?.text !== 'string' || compact(edit.text) !== compact(previous)) return layout;
  return { ...layout, [id]: { ...edit, text: resumeSummaryText, x: 0, y: 0,
    width: 100, height: 100, boxWidth: undefined, boxHeight: undefined } };
}
