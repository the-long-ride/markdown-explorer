import { useCallback, useMemo, type MutableRefObject } from 'react';
import { getTabLabel } from '../../desktop/desktopTabs';
import type { DesktopTab } from '../../desktop/types';
import { CloseIcon, MoreVerticalIcon } from '../shared/icons';
import { TooltipButton } from '../shared/TooltipButton';
import { getMobileTranslations } from '../../mobile/mobileTranslations';
import { buildTabTouchSheet, createTouchRowHoldHandlers } from '../../mobile/touchContextMenus';
import { requestOpenTouchActionSheet } from '../../mobile/useTouchHoldHelp';

interface DesktopTabItemProps {
  tab: DesktopTab;
  active: boolean;
  editing: boolean;
  dragged: boolean;
  language?: string;
  closePhaseClass: string;
  draftAlias: string;
  closeLabel: string;
  draggedTabIdRef: MutableRefObject<string | null>;
  didDragRef: MutableRefObject<boolean>;
  ghostRef: React.RefObject<HTMLDivElement | null>;
  tabElementsRef: MutableRefObject<Map<string, HTMLButtonElement>>;
  onDraftAliasChange: (alias: string) => void;
  onCommitAlias: () => void;
  onCancelAlias: () => void;
  onStartEditing: (tab: DesktopTab) => void;
  onSetDraggedTabId: (tabId: string | null) => void;
  onSetGhostLabel: (label: string) => void;
  onReorder: (sourceTabId: string, targetTabId: string) => void;
  onSelect: (tabId: string) => void;
  onContextMenu: (menu: { tabId: string; x: number; y: number }) => void;
  onClose: (tabId: string) => void;
}

export function DesktopTabItem({
  tab, active, editing, dragged, language = 'en', closePhaseClass, draftAlias, closeLabel,
  draggedTabIdRef, didDragRef, ghostRef, tabElementsRef, onDraftAliasChange,
  onCommitAlias, onCancelAlias, onStartEditing, onSetDraggedTabId,
  onSetGhostLabel, onReorder, onSelect, onContextMenu, onClose,
}: DesktopTabItemProps) {
  const label = getTabLabel(tab);
  const rowActionsLabel = getMobileTranslations(language).actionSheet.rowActions.replace('{name}', label);
  const openTouchSheet = useCallback((anchorEl: HTMLElement) => {
    const rect = anchorEl.getBoundingClientRect();
    requestOpenTouchActionSheet(buildTabTouchSheet({
      label,
      subtitle: tab.workspacePath ?? undefined,
      language,
      closeLabel,
      onSelect: () => onSelect(tab.id),
      onOpenMenu: () => onContextMenu({ tabId: tab.id, x: rect.left, y: rect.bottom }),
      onClose: () => onClose(tab.id),
    }));
  }, [closeLabel, label, language, onClose, onContextMenu, onSelect, tab.id, tab.workspacePath]);
  const touchHold = useMemo(() => createTouchRowHoldHandlers(openTouchSheet), [openTouchSheet]);

  const beginDrag = (event: React.PointerEvent<HTMLButtonElement>) => {
    touchHold.onPointerDown(event);
    if (event.pointerType === 'touch') return;
    if (editing || event.button !== 0 || (event.target as HTMLElement).closest('.desktop-tab__close, .desktop-tab__menu-btn')) return;
    draggedTabIdRef.current = tab.id;
    didDragRef.current = false;
    onSetDraggedTabId(tab.id);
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
    <button
      ref={(element) => {
        if (element) {
          tabElementsRef.current.set(tab.id, element);
        } else {
          tabElementsRef.current.delete(tab.id);
        }
      }}
      type="button" role="tab" aria-selected={active}
      className={`desktop-tab${active ? ' is-active' : ''}${dragged ? ' is-dragging' : ''}${closePhaseClass}`}
      onContextMenu={(event) => { event.preventDefault(); event.stopPropagation(); onContextMenu({ tabId: tab.id, x: event.clientX, y: event.clientY }); }}
      onMouseDown={(event) => { if (event.button === 1) event.preventDefault(); }}
      onAuxClick={(event) => { if (event.button === 1) { event.preventDefault(); event.stopPropagation(); onClose(tab.id); } }}
      onDoubleClick={() => onStartEditing(tab)} data-hover-tooltip={tab.workspacePath ?? label}
      data-hover-tooltip-pos="bottom"
      data-touch-menu-row="true"
      onPointerDown={beginDrag}
      onPointerMove={touchHold.onPointerMove}
      onPointerUp={touchHold.onPointerUp}
      onPointerCancel={touchHold.onPointerCancel}
      onPointerEnter={() => {
        if (draggedTabIdRef.current && draggedTabIdRef.current !== tab.id) {
          onReorder(draggedTabIdRef.current, tab.id);
          didDragRef.current = true;
        }
      }}
      onClick={(event) => {
        if (didDragRef.current) { event.preventDefault(); didDragRef.current = false; return; }
        onSelect(tab.id);
      }}
    >
      {editing ? (
        <input className="desktop-tab__alias-input" value={draftAlias} autoFocus
          onChange={(event) => onDraftAliasChange(event.target.value)}
          onClick={(event) => event.stopPropagation()} onBlur={onCommitAlias}
          onKeyDown={(event) => { if (event.key === 'Enter') onCommitAlias(); if (event.key === 'Escape') onCancelAlias(); }} />
      ) : <span className="desktop-tab__label">{label}</span>}
      <span
        role="button"
        tabIndex={0}
        className="desktop-tab__menu-btn"
        aria-label={rowActionsLabel}
        onClick={(event) => {
          event.stopPropagation();
          openTouchSheet(event.currentTarget);
        }}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' && event.key !== ' ') return;
          event.preventDefault();
          event.stopPropagation();
          openTouchSheet(event.currentTarget);
        }}
      >
        <MoreVerticalIcon size={12} />
      </span>
      <TooltipButton
        as="span"
        className="desktop-tab__close"
        tooltip={closeLabel}
        tooltipPos="below"
        portalTooltip
        tabIndex={-1}
        icon={<CloseIcon size={11} />}
        onClick={(event) => {
          event.stopPropagation();
          onClose(tab.id);
        }}
      />
    </button>
  );
}
