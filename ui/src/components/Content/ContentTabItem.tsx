import { useCallback, type MutableRefObject } from 'react';
import type { ContentTab } from '../../types';
import { CloseIcon, MoreVerticalIcon } from '../shared/icons';
import { TooltipButton } from '../shared/TooltipButton';
import { getMobileTranslations } from '../../mobile/mobileTranslations';
import { buildTabTouchSheet, useTouchRowHoldHandlers } from '../../mobile/touchContextMenus';
import { requestOpenTouchActionSheet } from '../../mobile/useTouchHoldHelp';

interface ContentTabItemProps {
  tab: ContentTab;
  active: boolean;
  label: string;
  language?: string;
  closePhaseClass: string;
  dragged: boolean;
  closeLabel: string;
  dirty?: boolean;
  dirtyLabel?: string;
  draggedTabPathRef: MutableRefObject<string | null>;
  didDragRef: MutableRefObject<boolean>;
  ghostRef: React.RefObject<HTMLDivElement | null>;
  tabElementsRef: MutableRefObject<Map<string, HTMLDivElement>>;
  onSetDraggedPath: (path: string | null) => void;
  onSetGhostLabel: (label: string) => void;
  onReorder: (sourcePath: string, targetPath: string) => void;
  onActivate: (path: string) => void;
  onOpenContextMenu: (menu: { filePath: string; x: number; y: number }) => void;
  onClose: (path: string) => void;
}

export function ContentTabItem({
  tab, active, label, language = 'en', closePhaseClass, dragged, closeLabel, dirty = false,
  dirtyLabel = 'Unsaved changes', draggedTabPathRef, didDragRef, ghostRef,
  tabElementsRef, onSetDraggedPath, onSetGhostLabel, onReorder, onActivate,
  onOpenContextMenu, onClose,
}: ContentTabItemProps) {
  const rowActionsLabel = getMobileTranslations(language).actionSheet.rowActions.replace('{name}', label);
  const openTouchSheet = useCallback((anchorEl: HTMLElement) => {
    const rect = anchorEl.getBoundingClientRect();
    requestOpenTouchActionSheet(buildTabTouchSheet({
      label,
      subtitle: tab.relativePath,
      language,
      closeLabel,
      onSelect: () => onActivate(tab.filePath),
      onOpenMenu: () => onOpenContextMenu({ filePath: tab.filePath, x: rect.left, y: rect.bottom }),
      onClose: () => onClose(tab.filePath),
    }));
  }, [closeLabel, label, language, onActivate, onClose, onOpenContextMenu, tab.filePath, tab.relativePath]);
  const touchHold = useTouchRowHoldHandlers(openTouchSheet);

  const startDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    touchHold.onPointerDown(event);
    if (event.pointerType === 'touch') return;
    if (event.button !== 0 || (event.target as HTMLElement).closest('.content-tab__close, .content-tab__menu-btn')) return;
    draggedTabPathRef.current = tab.filePath;
    didDragRef.current = false;
    onSetDraggedPath(tab.filePath);
    onSetGhostLabel(label);
    const handlePointerMove = (moveEvent: PointerEvent) => {
      if (!ghostRef.current) return;
      ghostRef.current.style.transform = `translate3d(${moveEvent.clientX + 10}px, ${moveEvent.clientY + 10}px, 0)`;
      ghostRef.current.style.display = 'flex';
    };
    const cleanUpMove = () => {
      document.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerup', cleanUpMove);
      document.removeEventListener('pointercancel', cleanUpMove);
      if (ghostRef.current) ghostRef.current.style.display = 'none';
    };
    document.addEventListener('pointermove', handlePointerMove);
    document.addEventListener('pointerup', cleanUpMove);
    document.addEventListener('pointercancel', cleanUpMove);
  };

  return (
    <div
      ref={(element) => {
        if (element) {
          tabElementsRef.current.set(tab.filePath, element);
        } else {
          tabElementsRef.current.delete(tab.filePath);
        }
      }}
      className={`content-tab${active ? ' is-active' : ''}${dragged ? ' is-dragging' : ''}${closePhaseClass}`}
      role="tab" aria-selected={active} tabIndex={0} data-hover-tooltip={tab.relativePath}
      data-hover-tooltip-pos="bottom"
      data-touch-menu-row="true"
      onPointerDown={startDrag}
      onPointerMove={touchHold.onPointerMove}
      onPointerUp={touchHold.onPointerUp}
      onPointerCancel={touchHold.onPointerCancel}
      onPointerEnter={() => {
        if (draggedTabPathRef.current && draggedTabPathRef.current !== tab.filePath) {
          onReorder(draggedTabPathRef.current, tab.filePath);
          didDragRef.current = true;
        }
      }}
      onClick={(event) => {
        if (didDragRef.current) { event.preventDefault(); didDragRef.current = false; return; }
        onActivate(tab.filePath);
      }}
      onContextMenu={(event) => {
        if (touchHold.onContextMenu(event)) return;
        event.preventDefault(); event.stopPropagation();
        onOpenContextMenu({ filePath: tab.filePath, x: event.clientX, y: event.clientY });
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault(); onActivate(tab.filePath);
      }}
      onMouseDown={(event) => { if (event.button === 1) event.preventDefault(); }}
      onAuxClick={(event) => { if (event.button === 1) { event.preventDefault(); onClose(tab.filePath); } }}
    >
      <span className="content-tab__label">{label}</span>
      {dirty && <span className="content-tab__dirty" aria-label={dirtyLabel} data-hover-tooltip={dirtyLabel}>●</span>}
      <button
        type="button"
        className="content-tab__menu-btn"
        aria-label={rowActionsLabel}
        onClick={(event) => {
          event.stopPropagation();
          openTouchSheet(event.currentTarget);
        }}
      >
        <MoreVerticalIcon size={12} />
      </button>
      <TooltipButton
        type="button"
        className="content-tab__close"
        tooltip={closeLabel}
        tooltipPos="below"
        portalTooltip
        tabIndex={-1}
        icon={<CloseIcon size={11} />}
        onClick={(event) => {
          event.stopPropagation();
          onClose(tab.filePath);
        }}
      />
    </div>
  );
}
