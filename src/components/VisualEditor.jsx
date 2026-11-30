import { portfolioBackgroundMode } from '../editor-background.js';
import { TEXT_COLORS, applyEditorTextColor } from '../editor-colors.js';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import EditorAccess from './EditorAccess.jsx';
import defaultLayout from '../editor-layout.json';
import { prepareResumeLayout } from '../resume-summary.js';

const STORAGE_KEY = 'qiu-wenhao-portfolio-editor-v1';
const APPEARANCE_KEY = 'global.appearance';
const FONT_WEIGHTS = [
  [200, '特细 ExtraLight'], [300, '细体 Light'], [350, '常规 Normal'],
  [400, '标准 Regular'], [500, '中黑 Medium'], [700, '粗体 Bold'], [900, '重黑 Heavy'],
];
const TARGET_SELECTOR = [
  '.topNav',
  '.navPill',
  '.pageImage',
  '.pageContent',
  '.pageContent h1',
  '.pageContent p',
  '.heroSubtitles',
  '.heroSubtitles > p',
  '.resumeSide',
  '.resumeSide > section',
  '.resumeSide h2',
  '.resumeSide h3',
  '.resumeSide p',
  '.resumeSide article b',
  '.thirdPageFeature',
  '.thirdPageFeatureCopy',
  '.thirdPageFeatureCopy h2',
  '.thirdPageFeatureCopy p',
  '.imageAccordion',
  '.sixthPageFeature',
  '.aiVideoCarousel',
  '.uiTiltedCard',
  '.aiProductCarousel',
  '.ipShowcase',
  '.ipShowcaseHeading',
  '.ipShowcaseHeading h1',
  '.ipShowcaseHeading > p',
  '.ipShowcaseHeading > span',
  '.ipProjectCard',
  '.ipProjectList',
  '.ipProjectName',
  '.ipShowcaseFootnote',
  '.contactRevealContent',
  '.contactIdentity',
  '.contactLogo',
  '.contactIdentity h2',
  '.contactIdentity p',
  '.contactDetails',
  '.contactDetails strong',
  '.contactWordmark',
].join(',');

const PAGE_NAMES = {
  home: '首页',
  'about-vision': '第二页',
  'about-process': '第三页',
  'works-overview': '第四页',
  'works-brand': '第五页',
  'works-ai': '第六页',
  'works-visual': '第七页',
  contact: '联系方式',
  global: '全局',
};

const PANEL_POSITION_KEY = 'qiu-wenhao-portfolio-editor-panel-position-v1';
const AUTO_SELECTOR = '.page :is(h1,h2,h3,h4,h5,h6,p,span,b,strong,em,small,a,button,img,video,header,footer,article,section,figure,div[class]), .page [data-editor-key], [data-editor-page][data-editor-key]';

function editorPageKey(element) {
  return element.dataset.editorPage || element.closest('.page')?.id || 'global';
}

function automaticKey(element, page) {
  if (element.dataset.editorKey) return `${page}.key.${element.dataset.editorKey}`;
  const path = [];
  let current = element;
  while (current && !current.classList.contains('page')) {
    const tag = current.tagName.toLowerCase();
    const siblings = Array.from(current.parentElement?.children || []).filter((node) => node.tagName === current.tagName);
    path.unshift(`${tag}.${classToken(current)}.${siblings.indexOf(current) + 1}`);
    current = current.parentElement;
  }
  return `${page}.auto.${path.join('/')}`;
}

function readPanelPosition() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(PANEL_POSITION_KEY) || 'null');
    if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)) return saved;
  } catch {
    // Use the default position when local storage is unavailable or invalid.
  }
  return { x: 24, y: 84 };
}

function safeReadLocalLayout() {
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
}

function classToken(element) {
  return Array.from(element.classList)
    .find((name) => !name.startsWith('is') && !name.startsWith('portfolioEditor') && name !== 'active') || element.tagName.toLowerCase();
}

function editableTarget(target) {
  const idProxy = target.closest('[data-editor-proxy-id]');
  if (idProxy?.dataset.editorProxyId) return document.querySelector(`[data-portfolio-editor-id="${CSS.escape(idProxy.dataset.editorProxyId)}"]`);
  const proxy = target.closest('[data-editor-proxy]');
  if (proxy) return document.querySelector(`[data-editor-key="${CSS.escape(proxy.dataset.editorProxy)}"]`);
  return target.closest('[data-portfolio-editable="true"]');
}

function editorText(element) { return element.dataset.editorTextValue ?? element.textContent; }

function transformTarget(element) {
  return element.dataset.editorTransformTarget
    ? element.querySelector(element.dataset.editorTransformTarget) || element : element;
}

function editorRect(element) {
  if (!element.dataset.editorBounds) return element.getBoundingClientRect();
  const boxes = [...element.querySelectorAll(element.dataset.editorBounds)]
    .map(node => node.getBoundingClientRect()).filter(box => box.width && box.height);
  if (!boxes.length) return element.getBoundingClientRect();
  const left = Math.min(...boxes.map(box => box.left)), top = Math.min(...boxes.map(box => box.top));
  const right = Math.max(...boxes.map(box => box.right)), bottom = Math.max(...boxes.map(box => box.bottom));
  return { left, top, right, bottom, width: right - left, height: bottom - top };
}

function describeElement(element, pageName) {
  if (element.classList.contains('aiProductCarousel')) return '第七页圆环组件（独立调整）';
  if (element.classList.contains('seventhPageCharacter')) return '第七页人物照片（独立调整）';
  if (element.dataset.editorLoopText === 'true') return `循环文字（全部同步）：${editorText(element)}`;
  const text = editorText(element)?.replace(/\s+/g, ' ').trim();
  if (element.classList.contains('topNav')) return '顶部导航区域';
  if (element.classList.contains('navPill')) return '顶部导航栏';
  if (element.classList.contains('pageImage')) return `${pageName}原图`;
  if (element.classList.contains('resumeSideLeft')) return '第二页左侧简历';
  if (element.classList.contains('resumeSideRight')) return '第二页右侧简历';
  if (element.classList.contains('thirdPageFeature')) return `${pageName}交互组件`;
  if (element.classList.contains('sixthPageFeature')) return '第六页标题和双视频区域';
  if (element.classList.contains('sixthVideoGrid')) return '第六页两个视频';
  if (element.classList.contains('sixthDirectVideo')) return `第六页视频容器：${element.dataset.videoTitle || element.querySelector('video')?.getAttribute('aria-label') || ''}`;
  if (element.classList.contains('contactRevealContent')) return '联系方式整体';
  if (element.classList.contains('contactTopography')) return '第八页 Topography 地形背景';
  if (element.classList.contains('contactLogo')) return '联系方式 Q 标志';
  if (element.classList.contains('contactDetails')) return '电话与邮箱区域';
  if (element.classList.contains('contactWordmark')) return '底部姓名';
  if (element.classList.contains('imageAccordion')) return '第三页交互卡片';
  if (element.classList.contains('ipShowcase')) return '第四页交互组件';
  if (element.classList.contains('ipProjectCard')) return '第四页作品卡片';
  if (element.classList.contains('ipProjectList')) return '第四页项目列表';
  if (isTextElement(element)) return `文字：${text.slice(0, 36)}${text.length > 36 ? '…' : ''}`;
  if (element.matches('img, video')) return element.getAttribute('aria-label') || `${pageName}图片 / ${element.getAttribute('alt') || '媒体'}`;
  if (element.matches('section')) return `${pageName}信息分区`;
  return `${pageName}${classToken(element)}`;
}

function isTextElement(element) {
  return (element.childElementCount === 0 || element.dataset.editorTextContainer === 'true')
    && Boolean(editorText(element)?.trim())
    && ['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'P', 'B', 'SPAN', 'STRONG', 'A', 'BUTTON', 'SMALL', 'EM'].includes(element.tagName);
}

function NumberControl({ label, value, min, max, step = 1, suffix = '', onChange }) {
  const update = (nextValue) => {
    if (nextValue === '') return;
    const parsed = Number(nextValue);
    if (Number.isFinite(parsed)) onChange(Math.min(max, Math.max(min, parsed)));
  };

  return (
    <label className="visualEditorControl">
      <span>{label}</span>
      <div>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(event) => update(event.target.value)}
        />
        <input
          type="number"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(event) => update(event.target.value)}
        />
        <i>{suffix}</i>
      </div>
    </label>
  );
}

export default function VisualEditor({ onGuidesChange }) {
  const [isOpen, setIsOpen] = useState(false);
  const [accessRequested, setAccessRequested] = useState(false);
  const [selectedId, setSelectedId] = useState('');
  const [draft, setDraft] = useState(() => prepareResumeLayout({ ...defaultLayout, ...safeReadLocalLayout() }));
  const [saveMessage, setSaveMessage] = useState('');
  const [panelPosition, setPanelPosition] = useState(readPanelPosition);
  const elementsRef = useRef(new Map());
  const originalsRef = useRef(new Map());
  const savedRef = useRef(draft);
  const panelRef = useRef(null);
  const dragRef = useRef(null);
  const elementDragRef = useRef(null);
  const resizeBoxRef = useRef(null);
  const draftRef = useRef(draft);
  const appliedRef = useRef(new Map());
  const historyRef = useRef({ past: [], future: [] });
  const [historyVersion, setHistoryVersion] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [registryVersion, setRegistryVersion] = useState(0);
  draftRef.current = draft;

  const commit = (next) => {
    const current = draftRef.current;
    if (JSON.stringify(current) === JSON.stringify(next)) return;
    historyRef.current.past.push(current);
    if (historyRef.current.past.length > 80) historyRef.current.past.shift();
    historyRef.current.future = [];
    draftRef.current = next;
    setDraft(next);
    setHistoryVersion((v) => v + 1);
    setSaveMessage('有未保存修改');
  };

  const travelHistory = (redo = false) => {
    const source = redo ? historyRef.current.future : historyRef.current.past;
    if (!source.length) return;
    (redo ? historyRef.current.past : historyRef.current.future).push(draftRef.current);
    const next = source.pop();
    draftRef.current = next;
    setDraft(next);
    setHistoryVersion((v) => v + 1);
    setSaveMessage(redo ? '已重做' : '已撤销');
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try { window.localStorage.setItem(PANEL_POSITION_KEY, JSON.stringify(panelPosition)); } catch {}
    }, 250);
    return () => window.clearTimeout(timer);
  }, [panelPosition]);

  useEffect(() => {
    if (!isOpen) return;
    const fitPanel = () => {
      const rect = panelRef.current?.getBoundingClientRect();
      if (!rect) return;
      setPanelPosition((position) => ({
        x: Math.max(6, Math.min(position.x, window.innerWidth - rect.width - 6)),
        y: Math.max(6, Math.min(position.y, window.innerHeight - rect.height - 6)),
      }));
    };
    fitPanel();
    window.addEventListener('resize', fitPanel);
    return () => window.removeEventListener('resize', fitPanel);
  }, [isOpen]);

  const startPanelDrag = (event) => {
    if (event.button !== 0 || event.target.closest('button')) return;
    const panel = panelRef.current;
    if (!panel) return;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: panelPosition.x,
      originY: panelPosition.y,
      width: panel.getBoundingClientRect().width,
      height: panel.getBoundingClientRect().height,
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  };

  const movePanel = (event) => {
    const drag = dragRef.current;
    if (!drag || event.pointerId !== drag.pointerId) return;
    const nextX = drag.originX + event.clientX - drag.startX;
    const nextY = drag.originY + event.clientY - drag.startY;
    drag.next = {
      x: Math.min(Math.max(6, nextX), Math.max(6, window.innerWidth - drag.width - 6)),
      y: Math.min(Math.max(6, nextY), Math.max(6, window.innerHeight - drag.height - 6)),
    };
    if (!drag.frame) drag.frame = requestAnimationFrame(() => {
      drag.frame = 0;
      if (panelRef.current) {
        panelRef.current.style.left = `${drag.next.x}px`;
        panelRef.current.style.top = `${drag.next.y}px`;
      }
    });
  };

  const stopPanelDrag = (event) => {
    const drag = dragRef.current;
    if (drag?.pointerId !== event.pointerId) return;
    cancelAnimationFrame(drag.frame);
    if (drag.next) setPanelPosition(drag.next);
    dragRef.current = null;
  };

  const registerElements = () => {
    const counts = new Map();
    const nextElements = new Map();
    const legacy = new Set(document.querySelectorAll(TARGET_SELECTOR));
    const candidates = new Set([...legacy, ...document.querySelectorAll(AUTO_SELECTOR)]);
    candidates.forEach((element) => {
      if (element.hasAttribute('data-editor-ignore-self')) return;
      if (element.closest('.visualEditorPanel, .visualEditorResizeBox, [aria-hidden="true"]')) return;
      if (element.closest('[data-editor-ignore]') && !element.hasAttribute('data-editor-include')) return;
      if (element.matches('span, a, button, b, strong, small, em') && !element.textContent?.trim()) return;
      const pageKey = editorPageKey(element);
      const token = classToken(element);
      const countKey = `${pageKey}.${token}`;
      const count = (counts.get(countKey) || 0) + 1;
      counts.set(countKey, count);
      // Retain existing saved IDs; new content gets an independent structural key.
      const id = element.dataset.editorKey ? automaticKey(element, pageKey)
        : legacy.has(element) ? `${countKey}.${count}` : automaticKey(element, pageKey);
      const textElement = isTextElement(element);

      element.dataset.portfolioEditable = 'true';
      element.dataset.portfolioEditorId = id;
      element.dataset.portfolioEditorName = describeElement(element, PAGE_NAMES[pageKey] || pageKey);
      element.dataset.portfolioEditorText = textElement ? 'true' : 'false';
      nextElements.set(id, element);

      if (!originalsRef.current.has(id) || elementsRef.current.get(id) !== element) {
        appliedRef.current.delete(id);
        originalsRef.current.set(id, {
          text: textElement ? editorText(element) : null,
          fontSize: textElement ? Number.parseFloat(window.getComputedStyle(element).fontSize) : null,
          fontWeight: textElement ? window.getComputedStyle(element).fontWeight : null,
          inlineColor: textElement ? element.style.getPropertyValue('color') : '',
          colorPriority: textElement ? element.style.getPropertyPriority('color') : '',

          boxWidth: element.offsetWidth,
          boxHeight: element.offsetHeight,
          boxStyles: Object.fromEntries(['width', 'height', 'maxWidth', 'minWidth', 'minHeight', 'display', 'whiteSpace', 'boxSizing'].map((key) => [key, element.style[key]])),
        });
      }
    });

    elementsRef.current = nextElements;
  };

  const applyDraft = (layout) => {
    onGuidesChange?.(layout[APPEARANCE_KEY]?.showGuides === true);
    document.documentElement.dataset.portfolioBackground = portfolioBackgroundMode(layout[APPEARANCE_KEY]);
    elementsRef.current.forEach((element, id) => {
      const edit = layout[id];
      if (appliedRef.current.has(id) && appliedRef.current.get(id) === edit) return;
      appliedRef.current.set(id, edit);
      const original = originalsRef.current.get(id);
      const target = transformTarget(element);
      target.style.translate = edit ? `${edit.x || 0}px ${edit.y || 0}px` : '';
      target.style.scale = edit ? `${(edit.width || 100) / 100} ${(edit.height || 100) / 100}` : '';
      target.style.transformOrigin = edit ? 'center center' : '';
      target.style.visibility = edit?.hidden ? 'hidden' : '';

      if (element.dataset.portfolioEditorText === 'true') {
        applyEditorTextColor(element, edit?.textColor, original);
        // Resize a text container without scaling its glyphs.
        element.style.scale = '';
        const hasBox = Number.isFinite(edit?.boxWidth) || Number.isFinite(edit?.boxHeight);
        Object.entries(original.boxStyles).forEach(([key, value]) => { element.style[key] = value; });
        const legacyWidth = edit?.width && edit.width !== 100;
        const legacyHeight = edit?.height && edit.height !== 100;
        if (hasBox || legacyWidth || legacyHeight) {
          element.style.boxSizing = 'border-box';
          element.style.display = 'block';
          element.style.maxWidth = 'none';
          element.style.minWidth = '0';
          element.style.minHeight = '0';
          if (hasBox || legacyWidth) element.style.width = `${edit.boxWidth ?? original.boxWidth * (edit.width || 100) / 100}px`;
          if (hasBox || legacyHeight) element.style.height = `${edit.boxHeight ?? original.boxHeight * (edit.height || 100) / 100}px`;
        }
        element.style.fontSize = edit?.fontSize ? `${edit.fontSize}px` : '';
        element.style.fontFamily = element.classList.contains('brandDisplayWord') && (!edit?.fontFamily || edit.fontFamily === 'Source Han Sans CN')
          ? "'Brand Proximity', 'Source Han Sans CN', sans-serif"
          : edit?.fontFamily || '';
        element.style.fontWeight = edit?.fontWeight ? String(edit.fontWeight) : '';
        const nextText = edit && typeof edit.text === 'string' ? edit.text : original?.text;
        if (typeof nextText === 'string' && /\n| {2,}|\u3000/.test(nextText)) element.style.whiteSpace = 'pre-wrap';
        if (typeof nextText === 'string' && editorText(element) !== nextText) {
          if (element.dataset.editorReactText === 'true') {
            element.dispatchEvent(new CustomEvent('portfolio-editor-text', { detail: { text: nextText } }));
          } else element.textContent = nextText;
        }
      }
    });
  };

  useEffect(() => {
    registerElements();
    applyDraft(draft);
    let frame = 0;
    const refresh = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        registerElements();
        applyDraft(draftRef.current);
        setRegistryVersion((version) => version + 1);
      });
    };
    const observer = new MutationObserver((records) => {
      if (records.some((record) => !record.target.closest?.('.visualEditorPanel, .visualEditorResizeBox')
        && [...record.addedNodes, ...record.removedNodes].some((node) => node.nodeType === 1))) refresh();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    registerElements();
    applyDraft(draftRef.current);
    setRegistryVersion((version) => version + 1);
  }, [isOpen]);

  useEffect(() => {
    applyDraft(draft);
  }, [draft]);

  useEffect(() => {
    document.body.classList.toggle('portfolioEditorMode', isOpen);

    const down = (event) => {
      if (!isOpen || event.button !== 0 || event.target.closest('.visualEditorPanel')) return;
      const handle = event.target.closest('[data-editor-resize]');
      let element = handle
        ? elementsRef.current.get(resizeBoxRef.current?.dataset.selectedId)
        : editableTarget(event.target);
      if (!element) return;
      if (event.altKey) element = element.parentElement.closest('[data-portfolio-editable="true"]') || element;
      event.preventDefault();
      event.stopPropagation();
      const id = element.dataset.portfolioEditorId;
      setSelectedId(id);
      const parent = element.parentElement;
      const box = parent.getBoundingClientRect();
      const base = draftRef.current[id] || {};
      const rect = editorRect(element);
      elementDragRef.current = {
        id, element, pointerId: event.pointerId, clientX: event.clientX, clientY: event.clientY,
        base, x: base.x || 0, y: base.y || 0,
        sx: parent.offsetWidth ? box.width / parent.offsetWidth : 1,
        sy: parent.offsetHeight ? box.height / parent.offsetHeight : 1,
        resize: handle?.dataset.editorResize,
        rectWidth: rect.width, rectHeight: rect.height,
        rectLeft: rect.left, rectTop: rect.top,
        textBox: element.dataset.portfolioEditorText === 'true',
        boxWidth: element.offsetWidth, boxHeight: element.offsetHeight,
      };
      (handle || element).setPointerCapture?.(event.pointerId);
    };
    const move = (event) => {
      const drag = elementDragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      event.preventDefault();
      event.stopPropagation();
      const dx = (event.clientX - drag.clientX) / (drag.sx || 1);
      const dy = (event.clientY - drag.clientY) / (drag.sy || 1);
      if (!drag.moved && Math.hypot(dx, dy) < 3) return;
      drag.moved = true;
      drag.next = {
        ...drag.base,
        x: Math.round(drag.x + (event.shiftKey && Math.abs(dy) > Math.abs(dx) ? 0 : dx)),
        y: Math.round(drag.y + (event.shiftKey && Math.abs(dx) >= Math.abs(dy) ? 0 : dy)),
      };
      if (drag.resize) {
        const horizontal = drag.resize.includes('e') ? 1 : drag.resize.includes('w') ? -1 : 0;
        const vertical = drag.resize.includes('s') ? 1 : drag.resize.includes('n') ? -1 : 0;
        const screenX = event.clientX - drag.clientX;
        const screenY = event.clientY - drag.clientY;
        if (drag.textBox) {
          const boxWidth = Math.max(16, Math.min(4000, drag.boxWidth + horizontal * dx));
          const boxHeight = Math.max(16, Math.min(4000, drag.boxHeight + vertical * dy));
          drag.next = { ...drag.base, width: 100, height: 100, boxWidth, boxHeight, x: drag.x, y: drag.y };
          drag.anchorX = horizontal < 0 ? drag.rectLeft + drag.rectWidth - boxWidth * drag.sx : drag.rectLeft;
          drag.anchorY = vertical < 0 ? drag.rectTop + drag.rectHeight - boxHeight * drag.sy : drag.rectTop;
        } else {
        let rx = horizontal ? 1 + horizontal * screenX / Math.max(1, drag.rectWidth) : 1;
        let ry = vertical ? 1 + vertical * screenY / Math.max(1, drag.rectHeight) : 1;
        const bw = drag.base.width || 100;
        const bh = drag.base.height || 100;
        if (horizontal && vertical && !event.shiftKey) {
          const ratio = Math.abs(rx - 1) > Math.abs(ry - 1) ? rx : ry;
          rx = ry = Math.max(Math.max(20 / bw, 20 / bh), Math.min(Math.min(220 / bw, 220 / bh), ratio));
        }
        const width = Math.max(20, Math.min(220, bw * rx));
        const height = Math.max(20, Math.min(220, bh * ry));
        drag.next = {
          ...drag.base, width: Math.round(width * 10) / 10, height: Math.round(height * 10) / 10,
          x: drag.x + horizontal * drag.rectWidth * (width / bw - 1) / (2 * (drag.sx || 1)),
          y: drag.y + vertical * drag.rectHeight * (height / bh - 1) / (2 * (drag.sy || 1)),
        };
        }
      }
      if (!drag.frame) drag.frame = requestAnimationFrame(() => {
        drag.frame = 0;
        const target = transformTarget(drag.element);
        target.style.translate = `${drag.next.x}px ${drag.next.y}px`;
        if (drag.resize && drag.textBox) {
          applyDraft({ ...draftRef.current, [drag.id]: drag.next });
          const rect = drag.element.getBoundingClientRect();
          drag.next = { ...drag.next, x: drag.next.x + (drag.anchorX - rect.left) / drag.sx, y: drag.next.y + (drag.anchorY - rect.top) / drag.sy };
          drag.element.style.translate = `${drag.next.x}px ${drag.next.y}px`;
        } else if (drag.resize) target.style.scale = `${drag.next.width / 100} ${drag.next.height / 100}`;
      });
    };
    const end = (event) => {
      const drag = elementDragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      cancelAnimationFrame(drag.frame);
      elementDragRef.current = null;
      if (event.type === 'pointercancel') {
        appliedRef.current.delete(drag.id);
        applyDraft(draftRef.current);
        transformTarget(drag.element).style.translate = `${drag.x}px ${drag.y}px`;
        if (drag.resize && !drag.textBox) transformTarget(drag.element).style.scale = `${(drag.base.width || 100) / 100} ${(drag.base.height || 100) / 100}`;
      } else if (drag.moved) {
        transformTarget(drag.element).style.translate = `${drag.next.x}px ${drag.next.y}px`;
        if (drag.resize && !drag.textBox) transformTarget(drag.element).style.scale = `${drag.next.width / 100} ${drag.next.height / 100}`;
        commit({ ...draftRef.current, [drag.id]: drag.next });
      }
    };

    const selectElement = (event) => {
      if (!isOpen || event.target.closest('.visualEditorPanel')) return;
      let editable = editableTarget(event.target);
      if (!editable) return;
      if (event.altKey) editable = editable.parentElement.closest('[data-portfolio-editable="true"]') || editable;
      event.preventDefault();
      event.stopPropagation();
      setSelectedId(editable.dataset.portfolioEditorId || '');
    };

    document.addEventListener('click', selectElement, true);
    document.addEventListener('pointerdown', down, true);
    document.addEventListener('pointermove', move, { capture: true, passive: false });
    document.addEventListener('pointerup', end, true);
    document.addEventListener('pointercancel', end, true);
    return () => {
      document.body.classList.remove('portfolioEditorMode');
      document.removeEventListener('click', selectElement, true);
      document.removeEventListener('pointerdown', down, true);
      document.removeEventListener('pointermove', move, true);
      document.removeEventListener('pointerup', end, true);
      document.removeEventListener('pointercancel', end, true);
      const drag = elementDragRef.current;
      if (drag) {
        cancelAnimationFrame(drag.frame);
        transformTarget(drag.element).style.translate = `${drag.x}px ${drag.y}px`;
        appliedRef.current.delete(drag.id);
        applyDraft(draftRef.current);
        elementDragRef.current = null;
      }
    };
  }, [isOpen]);

  useEffect(() => {
    elementsRef.current.forEach((element, id) => {
      element.classList.toggle('portfolioEditorSelected', isOpen && id === selectedId);
    });
  }, [isOpen, selectedId, registryVersion]);

  useEffect(() => {
    if (!isOpen || !selectedId) return;
    let frame;
    const follow = () => {
      const element = elementsRef.current.get(selectedId);
      const box = resizeBoxRef.current;
      if (element && box) {
        const rect = editorRect(element);
        box.style.display = getComputedStyle(transformTarget(element)).visibility === 'hidden' ? 'none' : 'block';
        box.style.left = `${rect.left}px`;
        box.style.top = `${rect.top}px`;
        box.style.width = `${rect.width}px`;
        box.style.height = `${rect.height}px`;
      }
      frame = requestAnimationFrame(follow);
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [isOpen, selectedId]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (accessRequested) return;
      const target = event.target;
      const inEditorControl = target.closest?.('.visualEditorPanel input, .visualEditorPanel textarea, .visualEditorPanel button, .visualEditorPanel select');

      if (event.key === 'Tab' && !inEditorControl) {
        event.preventDefault();
        if (isOpen) setIsOpen(false);
        else setAccessRequested(true);
        setSaveMessage('');
        return;
      }

      if (event.key === 'Escape' && isOpen) {
        event.preventDefault();
        setIsOpen(false);
        return;
      }

      if (isOpen && !inEditorControl && (event.ctrlKey || event.metaKey)) {
        if (event.key.toLowerCase() === 'z' || event.key.toLowerCase() === 'y') {
          event.preventDefault();
          travelHistory(event.shiftKey || event.key.toLowerCase() === 'y');
          return;
        }
      }

      if (!isOpen || !selectedId || inEditorControl || !event.key.startsWith('Arrow')) return;
      event.preventDefault();
      const step = event.shiftKey ? 10 : 1;
      const delta = {
        ArrowLeft: [-step, 0],
        ArrowRight: [step, 0],
        ArrowUp: [0, -step],
        ArrowDown: [0, step],
      }[event.key];
      if (!delta) return;
      const current = draftRef.current;
        const base = current[selectedId] || { x: 0, y: 0, width: 100, height: 100 };
      commit({ ...current, [selectedId]: { ...base, x: (base.x || 0) + delta[0], y: (base.y || 0) + delta[1] } });
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, selectedId, accessRequested]);

  const selectedElement = selectedId ? elementsRef.current.get(selectedId) : null;
  const selectedOriginal = selectedId ? originalsRef.current.get(selectedId) : null;
  const selectedEdit = useMemo(() => {
    if (!selectedId) return null;
    return {
      x: 0,
      y: 0,
      width: 100,
      height: 100,
      fontSize: selectedOriginal?.fontSize || 16,
      boxWidth: selectedElement?.offsetWidth || selectedOriginal?.boxWidth || 100,
      boxHeight: selectedElement?.offsetHeight || selectedOriginal?.boxHeight || 100,
      fontFamily: selectedElement?.classList.contains('brandDisplayWord') ? "'Brand Proximity', 'Source Han Sans CN', sans-serif" : 'Source Han Sans CN',
      fontWeight: '',
      textColor: '',
      text: selectedOriginal?.text || '',
      ...(draft[selectedId] || {}),
    };
  }, [draft, selectedId, selectedOriginal, registryVersion]);

  const updateSelected = (patch) => {
    if (!selectedId) return;
    commit({ ...draftRef.current, [selectedId]: { ...(draftRef.current[selectedId] || {}), ...patch } });
  };

  const saveLayout = async () => {
    if (isSaving) return;
    const snapshot = draftRef.current;
    setIsSaving(true);
    let localSaved = false;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
      localSaved = true;
      savedRef.current = snapshot;
    } catch {}
    setSaveMessage('正在保存…');

    try {
      const response = await fetch('/__portfolio-editor/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(snapshot),
        signal: AbortSignal.timeout(5000),
      });
      if (response.ok) {
        savedRef.current = snapshot;
        setSaveMessage(localSaved ? '已保存到项目文件和浏览器' : '已保存到项目文件');
      } else {
        setSaveMessage(localSaved ? '已保存到浏览器；项目保存失败，可重试' : '保存失败，请重试');
      }
    } catch {
      setSaveMessage(localSaved ? '已保存到浏览器；项目服务不可用' : '保存失败，请重试');
    } finally { setIsSaving(false); }
  };

  const exportLayout = () => {
    const blob = new Blob([JSON.stringify(draftRef.current, null, 2) + '\n'], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'portfolio-layout-export.json';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setSaveMessage('布局已导出，可用于同步到项目并发布');
  };

  const resetSelected = () => {
    if (!selectedId) return;
      const next = { ...draftRef.current };
      delete next[selectedId];
      commit(next);
    setSaveMessage('当前元素已恢复，点击保存后生效');
  };

  const deleteSelected = () => {
    if (!selectedId) return;
    commit({ ...draftRef.current, [selectedId]: { ...selectedEdit, hidden: true } });
    setSaveMessage('当前元素已隐藏，点击保存后生效');
  };

  const discardChanges = () => {
    commit(savedRef.current);
    setSaveMessage('已撤销未保存修改');
  };

  const restoreDeleted = () => {
    commit(Object.fromEntries(
      Object.entries(draftRef.current).map(([id, edit]) => [id, { ...edit, hidden: false }]),
    ));
    setSaveMessage('已恢复所有隐藏元素，点击保存后生效');
  };

  if (accessRequested) return <EditorAccess onCancel={() => setAccessRequested(false)}
    onUnlock={() => { setAccessRequested(false); setIsOpen(true); }} />;
  if (!isOpen) return null;

  return (
    <>
    {selectedElement && !selectedEdit?.hidden && (
      <div ref={resizeBoxRef} className="visualEditorResizeBox" data-selected-id={selectedId} aria-label="缩放选中元素">
        {['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].map((direction) => (
          <button key={direction} type="button" tabIndex={-1} data-editor-resize={direction}
            aria-label={`缩放 ${direction}`} title={selectedElement.dataset.portfolioEditorText === 'true'
              ? '拖动调整文本框宽高，不改变字号' : '拖动缩放；四角默认等比，Shift 自由缩放'} />
        ))}
      </div>
    )}
    <aside
      ref={panelRef}
      className="visualEditorPanel"
      aria-label="作品集可视化编辑器"
      style={{ left: `${panelPosition.x}px`, top: `${panelPosition.y}px` }}
    >
      <header
        className="visualEditorDragHandle"
        onPointerDown={startPanelDrag}
        onPointerMove={movePanel}
        onPointerUp={stopPanelDrag}
        onPointerCancel={stopPanelDrag}
      >
        <div>
          <p>VISUAL EDITOR</p>
          <h2>布局编辑器</h2>
        </div>
        <button type="button" onClick={() => setIsOpen(false)} aria-label="关闭编辑器">关闭</button>
      </header>

      <p className="visualEditorHelp">拖动元素移动，拖动边框调整大小。文字只改变文本框宽高，字号单独调整；其他组件四角默认等比，Shift 自由缩放。Alt 点击选择父级，方向键微调位置。</p>
      <div className="visualEditorToolbar" data-history-version={historyVersion}>
        <button type="button" disabled={!historyRef.current.past.length} onClick={() => travelHistory()}>撤销</button>
        <button type="button" disabled={!historyRef.current.future.length} onClick={() => travelHistory(true)}>重做</button>
        <button type="button" disabled={!selectedElement?.parentElement.closest('[data-portfolio-editable="true"]')} onClick={() => {
          const parent = selectedElement?.parentElement.closest('[data-portfolio-editable="true"]');
          if (parent) setSelectedId(parent.dataset.portfolioEditorId);
        }}>选择父级</button>
      </div>

      <div className="visualEditorBackground" role="group" aria-label="页面背景颜色">
        <span>页面背景 <small>第二至第七页</small></span>
        <div>
          {[['video', '视频背景'], ['pattern', '图片背景'], ['white', '白色'], ['black', '黑色']].map(([mode, label]) => (
            <button key={mode} type="button"
              aria-pressed={portfolioBackgroundMode(draft[APPEARANCE_KEY]) === mode}
              onClick={() => commit({ ...draftRef.current, [APPEARANCE_KEY]: {
                ...draftRef.current[APPEARANCE_KEY], backgroundMediaVersion: 2,
                backgroundStyle: ['video', 'pattern'].includes(mode) ? mode : 'plain',
                backgroundColor: mode === 'black' ? '#000000' : '#ffffff',
              } })}>
              <i style={{ background: ['video', 'pattern'].includes(mode) ? 'repeating-linear-gradient(135deg, #f7f4f0 0 4px, #bebdbb 4px 5px)' : mode === 'black' ? '#000000' : '#ffffff' }} aria-hidden="true" />{label}
            </button>
          ))}
        </div>
        <label className="visualEditorGuideControl">
          <input type="checkbox" checked={draft[APPEARANCE_KEY]?.showGuides === true}
            onChange={(event) => commit({ ...draftRef.current, [APPEARANCE_KEY]: {
              ...draftRef.current[APPEARANCE_KEY], showGuides: event.target.checked,
            } })} />
          显示页面底部红线
        </label>
      </div>

      <label className="visualEditorPicker">
        <span>选择页面元素（包括已隐藏元素）</span>
        <select value={selectedElement ? selectedId : ''} onChange={(event) => setSelectedId(event.target.value)}>
          <option value="">点击画面或从列表选择</option>
          {Object.entries({ ...PAGE_NAMES, ...Object.fromEntries(
            [...document.querySelectorAll('.page[data-editor-page-name]')].map((page) => [page.id, page.dataset.editorPageName]),
          ) }).map(([page, name]) => {
            const entries = [...elementsRef.current].filter(([, element]) => editorPageKey(element) === page);
            return entries.length ? <optgroup key={page} label={name}>
              {entries.map(([id, element]) => <option key={id} value={id}>
                {draft[id]?.hidden ? '已隐藏 · ' : ''}{element.dataset.portfolioEditorName}
              </option>)}
            </optgroup> : null;
          })}
        </select>
      </label>

      {selectedElement && selectedEdit ? (
        <div className="visualEditorFields">
          <div className="visualEditorSelection">
            <span>当前选择</span>
            <strong>{selectedElement.dataset.portfolioEditorName}</strong>
          </div>

          <section>
            <h3>位置</h3>
            <NumberControl label="水平 X" value={selectedEdit.x} min={-800} max={800} suffix="px" onChange={(x) => updateSelected({ x })} />
            <NumberControl label="垂直 Y" value={selectedEdit.y} min={-800} max={800} suffix="px" onChange={(y) => updateSelected({ y })} />
          </section>

          <section>
            <h3>{selectedElement.dataset.portfolioEditorText === 'true' ? '文本框尺寸（不改变字号）' : '组件尺寸'}</h3>
            {selectedElement.dataset.portfolioEditorText === 'true' ? <>
              <NumberControl label="文本框宽度" value={selectedEdit.boxWidth} min={16} max={4000} suffix="px" onChange={(boxWidth) => updateSelected({ boxWidth })} />
              <NumberControl label="文本框高度" value={selectedEdit.boxHeight} min={16} max={4000} suffix="px" onChange={(boxHeight) => updateSelected({ boxHeight })} />
            </> : <>
            <NumberControl label="宽度" value={selectedEdit.width} min={20} max={220} suffix="%" onChange={(width) => updateSelected({ width })} />
            <NumberControl label="高度" value={selectedEdit.height} min={20} max={220} suffix="%" onChange={(height) => updateSelected({ height })} />
            </>}
          </section>

          {selectedElement.dataset.portfolioEditorText === 'true' && (
            <section>
              <h3>文字</h3>
              <label className="visualEditorPicker">
                <span>字体</span>
                <select value={selectedEdit.fontFamily} onChange={(event) => updateSelected({ fontFamily: event.target.value })}>
                  {selectedElement?.classList.contains('brandDisplayWord') && <option value={"'Brand Proximity', 'Source Han Sans CN', sans-serif"}>品牌视觉可变字体（鼠标感应）</option>}
                  <option value="Source Han Sans CN">思源黑体 Source Han Sans CN</option>
                  <option value="Arial, 'Source Han Sans CN', sans-serif">Arial（中文回退思源黑体）</option>
                </select>
              </label>
              <label className="visualEditorPicker">
                <span>字重</span>
                <select value={selectedEdit.fontWeight} onChange={(event) => updateSelected({ fontWeight: event.target.value })}>
                  <option value="">跟随页面样式（{selectedOriginal?.fontWeight || 400}）</option>
                  {FONT_WEIGHTS.map(([weight, label]) => <option key={weight} value={weight}>{label} · {weight}</option>)}
                </select>
              </label>
              <fieldset className="visualEditorTextColors">
                <legend>文字颜色</legend>
                <div className="visualEditorColorChoices">
                  {TEXT_COLORS.map(([color, name]) => <button key={color} type="button"
                    aria-label={`文字颜色：${name}`} aria-pressed={selectedEdit.textColor?.toUpperCase() === color}
                    title={`${name} ${color}`} onClick={() => updateSelected({ textColor: color })}>
                    <span className="visualEditorColorDot" style={{ backgroundColor: color }} aria-hidden="true" />{name}
                  </button>)}
                </div>
                <button type="button" aria-pressed={!selectedEdit.textColor} onClick={() => updateSelected({ textColor: '' })}>跟随页面原色</button>
              </fieldset>
              <NumberControl label="字号" value={selectedEdit.fontSize} min={6} max={512} step={0.5} suffix="px" onChange={(fontSize) => updateSelected({ fontSize })} />
              <label className="visualEditorTextField">
                <span>文字内容</span>
                {selectedElement?.dataset.editorLoopText === 'true' && <p>只需填写一份文字，所有循环内容同步更新，文字之间自动留出间距。</p>}
                <textarea value={selectedEdit.text} rows={4} onChange={(event) => updateSelected({ text: event.target.value })} />
              </label>
            </section>
          )}

          <div className="visualEditorElementActions">
            <button type="button" onClick={resetSelected}>恢复当前元素</button>
            <button className="visualEditorDelete" type="button" onClick={deleteSelected}>删除当前元素</button>
          </div>
        </div>
      ) : (
        <div className="visualEditorEmpty">请点击页面中的一个元素</div>
      )}

      <footer>
        <button type="button" onClick={restoreDeleted}>恢复已删除</button>
        <button type="button" onClick={discardChanges}>撤销未保存</button>
        <button type="button" onClick={exportLayout}>导出布局</button>
        <button className="visualEditorSave" type="button" disabled={isSaving} onClick={saveLayout}>{isSaving ? '保存中…' : '保存修改'}</button>
      </footer>
      <p className="visualEditorStatus">{saveMessage || '按 Tab 或 Esc 关闭编辑器'}</p>
    </aside>
    </>
  );
}
