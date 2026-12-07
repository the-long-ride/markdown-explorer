import { memo, useMemo, useRef, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from 'react';
import type { MindMapTranslations } from '../../mindmap/mindmapTranslations';
import type { PositionedMindMapNode } from '../../mindmap/types';
import { useCssVars } from '../../utils/useCssVars';
import { TooltipButton } from '../shared/TooltipButton';

export interface MindMapCardProps {
  readonly node: PositionedMindMapNode;
  readonly selected: boolean;
  readonly zoom: number;
  readonly labels: MindMapTranslations;
  readonly tags?: readonly string[];
  readonly summary?: string;
  readonly onDragMove: (nodeId: string, dx: number, dy: number) => void;
  readonly onSelectSection: (sectionId: string) => void;
  readonly onOpenLeaf: (leafPath: string, openAsGraph: boolean) => void;
}

function MindMapCardImpl({
  node,
  selected,
  zoom,
  labels,
  tags,
  summary,
  onDragMove,
  onSelectSection,
  onOpenLeaf,
}: MindMapCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const draggedRef = useRef(false);
  const vars = useMemo(
    () => ({
      '--mm-x': `${node.x}px`,
      '--mm-y': `${node.y}px`,
      '--mm-w': `${node.width}px`,
      '--mm-h': `${node.height}px`,
    }),
    [node.x, node.y, node.width, node.height],
  );
  useCssVars(cardRef, vars);

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    if ((event.target as HTMLElement | null)?.closest('button')) return;
    event.stopPropagation();

    let lastX = event.clientX;
    let lastY = event.clientY;
    const startX = event.clientX;
    const startY = event.clientY;
    let moved = false;
    draggedRef.current = false;

    const handleMove = (moveEvent: PointerEvent) => {
      const totalDist = Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY);
      if (!moved && totalDist > 4) moved = true;
      if (!moved) return;
      draggedRef.current = true;
      const safeZoom = Math.max(0.25, zoom);
      const dx = (moveEvent.clientX - lastX) / safeZoom;
      const dy = (moveEvent.clientY - lastY) / safeZoom;
      lastX = moveEvent.clientX;
      lastY = moveEvent.clientY;
      onDragMove(node.id, dx, dy);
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

  const handleCardClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (draggedRef.current) {
      draggedRef.current = false;
      return;
    }
    if ((event.target as HTMLElement | null)?.closest('button')) return;
    if (node.kind === 'section' && node.section) {
      onSelectSection(node.section.id);
    } else if (node.kind === 'leaf' && node.leaf) {
      onOpenLeaf(node.leaf.path, false);
    }
  };

  const kindClass = node.kind === 'leaf' && node.leaf ? `mindmap-card--leaf mindmap-card--${node.leaf.kind}` : `mindmap-card--${node.kind}`;

  return (
    <div
      ref={cardRef}
      className={`mindmap-card ${kindClass}${selected ? ' is-selected' : ''}`}
      data-node-id={node.id}
      data-node-kind={node.kind}
      onPointerDown={handlePointerDown}
      onClick={handleCardClick}
    >
      {node.kind === 'root' && (
        <>
          <div className="mindmap-card__header">
            <span className="mindmap-card__pill mindmap-card__pill--accent">{labels.frameRoot}</span>
          </div>
          <div className="mindmap-card__title">{node.title}</div>
          {summary && <p className="mindmap-card__summary">{summary}</p>}
          {tags && tags.length > 0 && (
            <div className="mindmap-card__chips">
              {tags.slice(0, 4).map((tag) => (
                <span className="mindmap-card__chip" key={tag}>#{tag}</span>
              ))}
            </div>
          )}
        </>
      )}

      {node.kind === 'section' && node.section && (
        <>
          <div className="mindmap-card__header">
            <span className="mindmap-card__pill">H{node.section.level}</span>
            <div className="mindmap-card__badges">
              {node.section.badges.slice(0, 3).map((badge) => (
                <span className="mindmap-card__badge" key={badge}>{badge}</span>
              ))}
            </div>
          </div>
          <div className="mindmap-card__title">{node.section.heading}</div>
          {node.section.summary && <p className="mindmap-card__summary">{node.section.summary}</p>}
          {node.section.subHeadings.length > 0 && (
            <div className="mindmap-card__chips">
              {node.section.subHeadings.slice(0, 3).map((sub) => (
                <span className="mindmap-card__chip" key={sub}>{sub}</span>
              ))}
            </div>
          )}
          <div className="mindmap-card__actions">
            <TooltipButton
              type="button"
              className="mindmap-card__btn mindmap-card__btn--primary"
              tooltip={labels.expandToRead}
              portalTooltip
              onClick={(event) => {
                event.stopPropagation();
                onSelectSection(node.section!.id);
              }}
            >
              {labels.expandToRead}
            </TooltipButton>
          </div>
        </>
      )}

      {node.kind === 'leaf' && node.leaf && (
        <>
          <div className="mindmap-card__header">
            <span className={`mindmap-card__pill mindmap-card__pill--${node.leaf.kind}`}>{node.leaf.badge}</span>
          </div>
          <div className="mindmap-card__title">{node.leaf.title}</div>
          <div className="mindmap-card__meta">{node.leaf.reason}</div>
          <div className="mindmap-card__actions">
            <TooltipButton
              type="button"
              className="mindmap-card__btn mindmap-card__btn--primary"
              tooltip={labels.readPage}
              portalTooltip
              onClick={(event) => {
                event.stopPropagation();
                onOpenLeaf(node.leaf!.path, false);
              }}
            >
              {labels.readPage}
            </TooltipButton>
            <TooltipButton
              type="button"
              className="mindmap-card__btn"
              tooltip={labels.pivotGraph}
              portalTooltip
              onClick={(event) => {
                event.stopPropagation();
                onOpenLeaf(node.leaf!.path, true);
              }}
            >
              {labels.pivotGraph}
            </TooltipButton>
          </div>
        </>
      )}
    </div>
  );
}

export const MindMapCard = memo(MindMapCardImpl);
