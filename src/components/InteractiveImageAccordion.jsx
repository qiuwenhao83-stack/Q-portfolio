import React, { useEffect, useRef, useState } from 'react';
import FlexCarousel from './FlexCarousel.jsx';
import BrandRibbonText from './BrandRibbonText.jsx';
import anniversaryCover from '../assets/brand-cover-06.jpg?inline';
import inkCover from '../assets/brand-cover-15.jpg?inline';

const accordionItems = [
  { title: '75周年校庆', cover: anniversaryCover, coverKey: 'anniversary-cover' },
  { title: '墨舞千秋', cover: inkCover, coverKey: 'ink-dance-cover' },
];

export default function InteractiveImageAccordion() {
  const registryRef = useRef(null);
  const ribbonRef = useRef(null);
  const englishRibbonRef = useRef(null);
  const [items, setItems] = useState(() => accordionItems.map((item, index) => ({
    src: item.cover, title: item.title, alt: `${item.title}项目封面`, projectIndex: index,
  })));
  useEffect(() => {
    const registry = registryRef.current;
    const sync = () => {
      const next = [...registry.querySelectorAll('.imageAccordionItem')].map((card, index) => ({
        src: card.querySelector('img').getAttribute('src'),
        title: card.querySelector('.imageAccordionTitle').textContent,
        alt: card.querySelector('img').alt,
        projectIndex: index,
        hidden: card.style.visibility === 'hidden',
      })).filter(item => !item.hidden);
      setItems(previous => JSON.stringify(previous) === JSON.stringify(next) ? previous : next);
    };
    const observer = new MutationObserver(sync);
    observer.observe(registry, { subtree: true, childList: true, characterData: true,
      attributes: true, attributeFilter: ['src', 'alt', 'style'] });
    sync();
    return () => observer.disconnect();
  }, []);

  return (
    <div className="thirdPageFeature" aria-label="品牌视觉与平面设计">
      <div className="thirdPageFeatureCopy">
        <h2>品牌视觉与平面设计</h2>
        <p>Brand Identity &amp; Graphic Design</p>
      </div>
      <div className="imageAccordion brandFlexCarousel" aria-label="品牌视觉与平面设计项目">
        <div className="brandFlexCanvas" data-editor-ignore>
          {items.length > 0 && <FlexCarousel items={items} preset="liquid" intro="rise"
            fit="landscape" cardHeight={0.32} gap={12} radius={0} squeeze={0.2}
            focusOnClick={false} autoplay interval={2} captureWheel={false} captions={false}
            onFrame={frame => { ribbonRef.current?.update(frame); englishRibbonRef.current?.update(frame); }}
            onSelect={(_, item) => registryRef.current?.children[item.projectIndex]?.click()} />}
        </div>
        <BrandRibbonText ref={ribbonRef} />
        <BrandRibbonText ref={englishRibbonRef} position="bottom" initialLabel="Brand Identity"
          editorKey="brand-ribbon-english" />
        <div className="brandFlexEditorCards" ref={registryRef} data-editor-ignore>
          {accordionItems.map(item => (
            <button className="imageAccordionItem isActive" key={item.coverKey} type="button"
              aria-label={item.title}>
              <span className="accordionCover">
                <img src={item.cover} alt={`${item.title}项目封面`} data-editor-key={item.coverKey} draggable={false} />
              </span>
              <span className="imageAccordionTitle">{item.title}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
