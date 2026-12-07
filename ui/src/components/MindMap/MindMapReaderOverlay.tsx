import { useEffect, useMemo, useRef, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { getMindMapTranslations } from '../../mindmap/mindmapTranslations';
import type { DocumentMindMap, MindMapReaderPresentation } from '../../mindmap/types';
import { useCssVars } from '../../utils/useCssVars';
import { ChevronLeftIcon, ChevronRightIcon } from '../shared/icons';
import { MindMapReaderContent } from './MindMapReaderContent';

export type { MindMapReaderPresentation };

export interface MindMapReaderOverlayProps {
  readonly map: DocumentMindMap;
  readonly activeSectionId: string | null;
  readonly presentation: MindMapReaderPresentation;
  readonly splitPercent: number;
  readonly isMobile: boolean;
  readonly language?: string;
  readonly theme?: string;
  readonly onPresentationChange: (mode: MindMapReaderPresentation) => void;
  readonly onSplitPercentChange: (pct: number) => void;
  readonly onSelectSection: (sectionId: string) => void;
  readonly onClose: () => void;
  readonly onOpenInPage: (anchorId: string) => void;
  readonly onOpenLeaf: (leafPath: string) => void;
}

function clampSplitPercent(value: number): number {
  return Math.max(32, Math.min(68, Math.round(value)));
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(target.closest('input, textarea, select, [contenteditable="true"], .cm-editor'));
}

export function MindMapReaderOverlay({
  map,
  activeSectionId,
  presentation,
  splitPercent,
  isMobile,
  language,
  theme,
  onPresentationChange,
  onSplitPercentChange,
  onSelectSection,
  onClose,
  onOpenInPage,
  onOpenLeaf,
}: MindMapReaderOverlayProps) {
  const t = getMindMapTranslations(language);
  const panelRef = useRef<HTMLElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const clampedSplit = clampSplitPercent(splitPercent);

  const panelVars = useMemo(
    () => ({ '--mm-split-pct': presentation === 'split' && !isMobile ? `${clampedSplit}%` : undefined }),
    [clampedSplit, isMobile, presentation],
  );
  useCssVars(panelRef, panelVars);

  const activeIndex = activeSectionId
    ? map.sections.findIndex((sec) => sec.id === activeSectionId)
    : -1;
  const activeSection = activeIndex >= 0 ? map.sections[activeIndex] : null;
  const prevSection = activeIndex > 0 ? map.sections[activeIndex - 1] : null;
  const nextSection = activeIndex >= 0 && activeIndex < map.sections.length - 1 ? map.sections[activeIndex + 1] : null;

  useEffect(() => {
    if (!activeSection) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (isEditableTarget(event.target)) return;
      if (event.target instanceof HTMLElement && event.target.getAttribute('role') === 'separator') return;
      if (event.key === 'ArrowLeft' && prevSection) {
        event.preventDefault();
        onSelectSection(prevSection.id);
      } else if (event.key === 'ArrowRight' && nextSection) {
        event.preventDefault();
        onSelectSection(nextSection.id);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeSection, nextSection, onClose, onSelectSection, prevSection]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [activeSectionId]);

  if (!activeSection) return null;

  const sectionLeaves = map.leaves.filter(
    (leaf) => leaf.fromSectionId === activeSection.id || (!leaf.fromSectionId && leaf.kind === 'linked'),
  );

  const handleResizerPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    const container = panelRef.current?.parentElement;
    const rect = container?.getBoundingClientRect();
    const fallbackWidth = document.documentElement.clientWidth || window.innerWidth || 1200;
    const totalWidth = rect && rect.width > 0 ? rect.width : fallbackWidth;
    const rightEdge = rect && rect.width > 0 ? rect.right : totalWidth;

    const handleMove = (moveEvent: PointerEvent) => {
      const pct = ((rightEdge - moveEvent.clientX) / Math.max(1, totalWidth)) * 100;
      onSplitPercentChange(clampSplitPercent(pct));
    };

    const cleanup = () => {
      document.removeEventListener('pointermove', handleMove);
      document.removeEventListener('pointerup', cleanup);
      document.removeEventListener('pointercancel', cleanup);
    };

    document.addEventListener('pointermove', handleMove);
    document.addEventListener('pointerup', cleanup);
    document.addEventListener('pointercancel', cleanup);
  };

  const handleResizerKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      onSplitPercentChange(clampSplitPercent(clampedSplit + 2));
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      onSplitPercentChange(clampSplitPercent(clampedSplit - 2));
    }
  };

  const readerCard = (
    <section
      ref={panelRef}
      className={`mindmap-reader mindmap-reader--${presentation}${isMobile ? ' is-mobile' : ''}`}
      role={presentation === 'spotlight' ? 'dialog' : 'region'}
      aria-modal={presentation === 'spotlight' ? 'true' : undefined}
      aria-label={presentation === 'spotlight' ? activeSection.heading : t.readerDialogLabel}
    >
      <header className="mindmap-reader__header">
        <div className="mindmap-reader__nav">
          <button
            type="button"
            className="mindmap-reader__btn"
            disabled={!prevSection}
            onClick={() => prevSection && onSelectSection(prevSection.id)}
          >
            <ChevronLeftIcon size={13} aria-hidden="true" />
            <span>{t.prevSection}</span>
          </button>
          <span className="mindmap-reader__progress">
            {activeIndex + 1} / {map.sections.length}
          </span>
          <button
            type="button"
            className="mindmap-reader__btn"
            disabled={!nextSection}
            onClick={() => nextSection && onSelectSection(nextSection.id)}
          >
            <span>{t.nextSection}</span>
            <ChevronRightIcon size={13} aria-hidden="true" />
          </button>
        </div>

        <div className="mindmap-reader__actions">
          <button
            type="button"
            className="mindmap-reader__btn"
            onClick={() => onPresentationChange(presentation === 'spotlight' ? 'split' : 'spotlight')}
          >
            {presentation === 'spotlight' ? t.dockToSide : t.centerSpotlight}
          </button>
          <button
            type="button"
            className="mindmap-reader__btn mindmap-reader__btn--accent"
            onClick={() => onOpenInPage(activeSection.anchorId)}
          >
            <span>{t.openInPageView}</span>
            <ChevronRightIcon size={13} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="mindmap-reader__close"
            aria-label={t.closeReader}
            onClick={onClose}
          >
            ×
          </button>
        </div>
      </header>

      <div className="mindmap-reader__title-bar">
        <span className="mindmap-reader__level">H{activeSection.level}</span>
        <h2 className="mindmap-reader__heading">{activeSection.heading}</h2>
      </div>

      <MindMapReaderContent
        section={activeSection}
        leaves={sectionLeaves}
        filePath={map.filePath}
        theme={theme}
        language={language}
        labels={t}
        scrollRef={scrollRef}
        onOpenLeaf={onOpenLeaf}
      />
    </section>
  );

  if (presentation === 'spotlight') {
    return (
      <div
        className="mindmap-spotlight-backdrop"
        onClick={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        {readerCard}
      </div>
    );
  }

  return (
    <>
      {!isMobile && (
        <div
          className="mindmap-split-resizer"
          role="separator"
          aria-orientation="vertical"
          aria-label={t.resizeSplit}
          aria-valuenow={clampedSplit}
          aria-valuemin={32}
          aria-valuemax={68}
          tabIndex={0}
          onPointerDown={handleResizerPointerDown}
          onKeyDown={handleResizerKeyDown}
        />
      )}
      {readerCard}
    </>
  );
}
