import { useEffect, useMemo, useRef, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { suppressTouchReleaseClick } from './touchReleaseClickGuard';
import { getTranslations } from '../contexts/translations';
import { getMobileTranslations } from './mobileTranslations';
import { resolveRenderedLink } from '../dom/linkContextMenu';
import {
  requestOpenTouchActionSheet,
  TOUCH_HOLD_ARMED_MS,
  TOUCH_HOLD_CHARGE_MS,
  TOUCH_HOLD_MOVE_TOLERANCE_PX,
  type TouchActionSheetItem,
  type TouchActionSheetRequest,
} from './useTouchHoldHelp';

export function isTouchWebActive(): boolean {
  if (typeof document === 'undefined') return false;
  return Boolean(document.querySelector('.app--mobile-web, .app--tablet-web'));
}

export interface TouchRowHoldResult {
  onPointerDown: (event: ReactPointerEvent<HTMLElement>) => void;
  onPointerMove: (event: ReactPointerEvent<HTMLElement>) => void;
  onPointerUp: (event: ReactPointerEvent<HTMLElement>) => void;
  onPointerCancel: () => void;
  onContextMenu: (event: ReactMouseEvent<HTMLElement>) => boolean;
}

interface ActiveHold {
  pointerId: number;
  target: HTMLElement;
  startX: number;
  startY: number;
  armed: boolean;
  chargeTimer?: number;
  armTimer?: number;
}

function clearHoldVisuals(hold: ActiveHold | null): void {
  if (!hold) return;
  if (hold.chargeTimer !== undefined) window.clearTimeout(hold.chargeTimer);
  if (hold.armTimer !== undefined) window.clearTimeout(hold.armTimer);
  hold.target.classList.remove('is-hold-charging', 'is-hold-armed');
}

export interface TabTouchSheetArgs {
  label: string;
  subtitle?: string;
  language?: string;
  closeLabel: string;
  onSelect: () => void;
  onOpenMenu: () => void;
  onClose: () => void;
}

export function buildTabTouchSheet({
  label,
  subtitle,
  language,
  closeLabel,
  onSelect,
  onOpenMenu,
  onClose,
}: TabTouchSheetArgs): TouchActionSheetRequest {
  const { moreActions, switchToTab } = getMobileTranslations(language).actionSheet;
  return {
    title: label,
    subtitle: subtitle && subtitle !== label ? subtitle : undefined,
    helpId: 'row-tab',
    items: [
      { id: 'activate-tab', label: switchToTab, onSelect },
      { id: 'tab-menu', label: moreActions, onSelect: onOpenMenu },
      { id: 'close-tab', label: closeLabel, tone: 'danger', onSelect: onClose },
    ],
  };
}

export interface TreeRowTouchSheetArgs {
  label: string;
  subtitle?: string;
  language?: string;
  itemActionsLabel?: string;
  primaryLabel?: string;
  canMenu: boolean;
  onPrimary: () => void;
  onOpenMenu: () => void;
}

export function buildTreeRowTouchSheet({
  label,
  subtitle,
  language,
  primaryLabel,
  canMenu,
  onPrimary,
  onOpenMenu,
}: TreeRowTouchSheetArgs): TouchActionSheetRequest {
  const { moreActions, open } = getMobileTranslations(language).actionSheet;
  return {
    title: label,
    subtitle: subtitle && subtitle !== label ? subtitle : undefined,
    helpId: 'row-file',
    items: [
      { id: 'open-entry', label: primaryLabel || open, onSelect: onPrimary },
      ...(canMenu
        ? [{ id: 'entry-actions', label: moreActions, onSelect: onOpenMenu }]
        : []),
    ],
  };
}

export function createTouchRowHoldHandlers(onOpen: (target: HTMLElement) => void): TouchRowHoldResult {
  let activeHold: ActiveHold | null = null;
  let suppressUntil = 0;
  let lastTouchAt = -Infinity;

  const cancel = () => {
    clearHoldVisuals(activeHold);
    activeHold = null;
  };

  return {
    onPointerDown: (event) => {
      if (event.pointerType !== 'touch' || !isTouchWebActive()) return;
      lastTouchAt = Date.now();
      const target = event.currentTarget;
      cancel();
      const hold: ActiveHold = {
        pointerId: event.pointerId,
        target,
        startX: event.clientX,
        startY: event.clientY,
        armed: false,
      };
      hold.chargeTimer = window.setTimeout(() => {
        if (activeHold === hold) hold.target.classList.add('is-hold-charging');
      }, TOUCH_HOLD_CHARGE_MS);
      hold.armTimer = window.setTimeout(() => {
        if (activeHold !== hold) return;
        hold.armed = true;
        hold.target.classList.remove('is-hold-charging');
        hold.target.classList.add('is-hold-armed');
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          try { navigator.vibrate(12); } catch { /* ignore */ }
        }
      }, TOUCH_HOLD_ARMED_MS);
      activeHold = hold;
    },
    onPointerMove: (event) => {
      if (!activeHold || activeHold.pointerId !== event.pointerId) return;
      if (Math.hypot(event.clientX - activeHold.startX, event.clientY - activeHold.startY) > TOUCH_HOLD_MOVE_TOLERANCE_PX) {
        cancel();
      }
    },
    onPointerUp: (event) => {
      if (!activeHold || activeHold.pointerId !== event.pointerId) return;
      const hold = activeHold;
      const wasArmed = hold.armed;
      cancel();
      if (!wasArmed) return;
      lastTouchAt = -Infinity;
      suppressUntil = Date.now() + 500;
      const swallowClick = (clickEvent: MouseEvent) => {
        if (Date.now() <= suppressUntil) {
          clickEvent.preventDefault();
          clickEvent.stopPropagation();
        }
      };
      hold.target.addEventListener('click', swallowClick, { capture: true, once: true });
      suppressTouchReleaseClick(event.clientX, event.clientY);
      onOpen(hold.target);
    },
    onPointerCancel: cancel,
    onContextMenu: (event) => {
      if (!isTouchWebActive() || Date.now() - lastTouchAt > 1500) return false;
      // Native long-press contextmenu can cancel the pointer before pointerup.
      // Route it to the same action sheet, not the desktop menu underneath it.
      event.preventDefault();
      event.stopPropagation();
      const hold = activeHold;
      cancel();
      lastTouchAt = -Infinity;
      suppressTouchReleaseClick(hold?.startX ?? event.clientX, hold?.startY ?? event.clientY);
      onOpen(event.currentTarget);
      return true;
    },
  };
}

/** Preserve an in-flight hold when focus, selection or shell state re-renders a row. */
export function useTouchRowHoldHandlers(onOpen: (target: HTMLElement) => void): TouchRowHoldResult {
  const callbackRef = useRef(onOpen);
  callbackRef.current = onOpen;
  const handlers = useMemo(() => createTouchRowHoldHandlers((target) => callbackRef.current(target)), []);
  useEffect(() => () => handlers.onPointerCancel(), [handlers]);
  return handlers;
}

export interface DocumentTouchActionSheetArgs {
  body: HTMLElement;
  filePath: string | null;
  language: string;
  enabled?: boolean;
  onInspectMedia?: (target: HTMLElement) => void;
  onCopyText?: (text: string) => void;
  onBookmarkElement?: (target: HTMLElement) => void;
  onLinkContextMenu?: (anchor: HTMLAnchorElement) => boolean;
}

function buildDocumentTargetSheet(
  rawTarget: Element,
  args: DocumentTouchActionSheetArgs,
): { title: string; subtitle?: string; helpId: string; items: TouchActionSheetItem[] } | null {
  const { body, language, onInspectMedia, onCopyText, onBookmarkElement } = args;
  const t = getTranslations(language);
  const mobileT = getMobileTranslations(language);

  const anchor = rawTarget.closest<HTMLAnchorElement>('a[href], a[data-mdn-target]');
  if (anchor && body.contains(anchor)) {
    const link = resolveRenderedLink(anchor, args.filePath || '');
    const href = link.raw;
    const title = (anchor.textContent || href || mobileT.actionSheet.linkCategory).trim().slice(0, 64);
    return {
      title,
      subtitle: href.slice(0, 80),
      helpId: 'doc-link',
      items: [
        { id: 'open-link', label: t.previewActions.openInBrowser, onSelect: () => anchor.click() },
        ...(link.copyable && onCopyText ? [{ id: 'copy-link', label: t.previewActions.copyLink, onSelect: () => onCopyText(link.resolved || href) }] : []),
      ],
    };
  }

  const media = rawTarget.closest<HTMLElement>(
    'img, .mdn-mermaid, .mdn-mermaid-wrap, .mdn-chart-container, [data-mdn-bookmark-kind="image"], [data-mdn-bookmark-kind="mermaid"]',
  );
  if (media && body.contains(media)) {
    const label = media.getAttribute('alt') || media.getAttribute('aria-label') || mobileT.actionSheet.mediaCategory;
    return {
      title: label.slice(0, 64),
      helpId: 'doc-image',
      items: [
        ...(onInspectMedia ? [{ id: 'inspect-media', label: t.previewActions.openAsModal, onSelect: () => onInspectMedia(media) }] : []),
        ...(onCopyText ? [{ id: 'copy-media-label', label: t.previewActions.copyCode, onSelect: () => onCopyText(label) }] : []),
      ],
    };
  }

  const table = rawTarget.closest<HTMLElement>('.mdn-table, table');
  if (table && body.contains(table)) {
    const tableWrap = table.closest('.mdn-table-wrap');
    const chartBtn = tableWrap?.querySelector<HTMLButtonElement>('[data-action="chart"], .mdn-table-chart-btn');
    return {
      title: mobileT.actionSheet.tableCategory,
      helpId: 'doc-table',
      items: [
        ...(onCopyText ? [{
          id: 'copy-table',
          label: mobileT.actionSheet.copyTable,
          onSelect: () => {
            const rows = Array.from(table.querySelectorAll('tr'))
              .map((tr) => Array.from(tr.querySelectorAll('th,td')).map((cell) => ((cell.querySelector('.mdn-th-text') ?? cell).textContent || '').trim()).join('\t'))
              .join('\n');
            onCopyText(rows || (table.textContent || '').trim());
          },
        }] : []),
        ...(chartBtn ? [{ id: 'open-chart', label: mobileT.actionSheet.openChart, onSelect: () => chartBtn.click() }] : []),
      ],
    };
  }

  const codeOrMath = rawTarget.closest<HTMLElement>('pre, .katex-display');
  if (codeOrMath && body.contains(codeOrMath)) {
    return {
      title: codeOrMath.matches('.katex-display') ? mobileT.actionSheet.mathCategory : mobileT.actionSheet.codeCategory,
      helpId: 'doc-code',
      items: [
        ...(onCopyText ? [{
          id: 'copy-code',
          label: t.previewActions.copyCode,
          onSelect: () => {
            let text = (codeOrMath.querySelector('code, annotation[encoding="application/x-tex"]') ?? codeOrMath).textContent || '';
            const source = codeOrMath.closest<HTMLElement>('[data-math]')?.dataset.math;
            if (source) {
              try { text = decodeURIComponent(source); } catch { /* keep the readable fallback */ }
            }
            onCopyText(text.trim());
          },
        }] : []),
      ],
    };
  }

  const heading = rawTarget.closest<HTMLElement>('h1, h2, h3, h4, h5, h6');
  if (heading && body.contains(heading)) {
    const text = (heading.textContent || '').trim().slice(0, 64);
    const id = heading.id || heading.closest('[id]')?.id || '';
    const section = heading.closest<HTMLElement>('.mdn-section');
    return {
      title: text || mobileT.actionSheet.headingCategory,
      subtitle: id ? `#${id}` : undefined,
      helpId: 'doc-heading',
      items: [
        ...(onCopyText ? [{
          id: 'copy-heading-link',
          label: mobileT.actionSheet.copyHeadingLink,
          onSelect: () => onCopyText(id ? `#${id}` : text),
        }] : []),
        ...(onBookmarkElement ? [{
          id: 'bookmark-heading',
          label: mobileT.actionSheet.bookmarkHeading,
          onSelect: () => onBookmarkElement(heading),
        }] : []),
        ...(section ? [{
          id: 'toggle-section',
          label: mobileT.actionSheet.toggleSection,
          onSelect: () => {
            section.dataset.expanded = section.dataset.expanded === 'false' ? 'true' : 'false';
          },
        }] : []),
      ],
    };
  }

  return null;
}

export function attachDocumentTouchActionSheets(args: DocumentTouchActionSheetArgs): () => void {
  const { body, enabled } = args;
  // Suppress Safari's callout only on roots with an app link-menu replacement.
  // Graph readers and other standalone Markdown keep their native link actions.
  if (args.onLinkContextMenu) body.setAttribute('data-touch-link-menu', 'true');
  let activeHold: ActiveHold | null = null;
  let lastTouchAt = -Infinity;
  const isEnabled = () => (enabled ?? isTouchWebActive());

  const cancel = () => {
    clearHoldVisuals(activeHold);
    activeHold = null;
  };

  const onPointerDown = (event: PointerEvent) => {
    if (event.pointerType !== 'touch' || !isEnabled()) return;
    if (!(event.target instanceof Element)) return;
    const sheet = buildDocumentTargetSheet(event.target, args);
    if (!sheet || sheet.items.length === 0) return;
    lastTouchAt = Date.now();
    const target = (event.target.closest('a, img, .mdn-mermaid, .mdn-chart-container, .mdn-table, table, pre, .katex-display, h1, h2, h3, h4, h5, h6') ?? event.target) as HTMLElement;
    cancel();
    const hold: ActiveHold = {
      pointerId: event.pointerId,
      target,
      startX: event.clientX,
      startY: event.clientY,
      armed: false,
    };
    hold.chargeTimer = window.setTimeout(() => {
      if (activeHold === hold) hold.target.classList.add('is-hold-charging');
    }, TOUCH_HOLD_CHARGE_MS);
    hold.armTimer = window.setTimeout(() => {
      if (activeHold !== hold) return;
      hold.armed = true;
      hold.target.classList.remove('is-hold-charging');
      hold.target.classList.add('is-hold-armed');
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try { navigator.vibrate(12); } catch { /* ignore */ }
      }
    }, TOUCH_HOLD_ARMED_MS);
    activeHold = hold;
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!activeHold || activeHold.pointerId !== event.pointerId) return;
    if (Math.hypot(event.clientX - activeHold.startX, event.clientY - activeHold.startY) > TOUCH_HOLD_MOVE_TOLERANCE_PX) {
      cancel();
    }
  };

  const onPointerUp = (event: PointerEvent) => {
    if (!activeHold || activeHold.pointerId !== event.pointerId) return;
    const hold = activeHold;
    const wasArmed = hold.armed;
    cancel();
    if (!wasArmed) return;
    lastTouchAt = -Infinity;
    const sheet = buildDocumentTargetSheet(hold.target, args);
    if (!sheet || sheet.items.length === 0) return;
    // Unlike a body-level click guard, this clears on the next pointerdown so
    // the fallback sheet's Open action can immediately call anchor.click().
    suppressTouchReleaseClick(event.clientX, event.clientY);
    const anchor = hold.target.closest<HTMLAnchorElement>('a[href], a[data-mdn-target]');
    // Use the full app link menu (including Open as scope), not a reduced
    // open/copy sheet that silently hides document actions on phones.
    if (!anchor || !args.onLinkContextMenu?.(anchor)) requestOpenTouchActionSheet(sheet);
  };

  const onContextMenu = (event: MouseEvent) => {
    if (!isEnabled() || Date.now() - lastTouchAt > 1500) return;
    cancel();
    lastTouchAt = -Infinity;
    suppressTouchReleaseClick(event.clientX, event.clientY);
    // Existing document handlers run first, preserving full link/media menus.
    // Native long-press may cancel the pointer, so provide the remaining sheets
    // here rather than waiting for a pointerup that may never arrive.
    if (event.defaultPrevented || !(event.target instanceof Element)) return;
    const sheet = buildDocumentTargetSheet(event.target, args);
    if (!sheet || sheet.items.length === 0) return;
    event.preventDefault();
    event.stopPropagation();
    requestOpenTouchActionSheet(sheet);
  };

  body.addEventListener('pointerdown', onPointerDown, { passive: true });
  body.addEventListener('pointermove', onPointerMove, { passive: true });
  body.addEventListener('pointerup', onPointerUp);
  body.addEventListener('pointercancel', cancel);
  body.addEventListener('contextmenu', onContextMenu);

  return () => {
    cancel();
    if (args.onLinkContextMenu) body.removeAttribute('data-touch-link-menu');
    body.removeEventListener('pointerdown', onPointerDown);
    body.removeEventListener('pointermove', onPointerMove);
    body.removeEventListener('pointerup', onPointerUp);
    body.removeEventListener('pointercancel', cancel);
    body.removeEventListener('contextmenu', onContextMenu);
  };
}
