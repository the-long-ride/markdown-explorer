import type { PointerEvent as ReactPointerEvent } from 'react';
import { suppressTouchReleaseClick } from './touchReleaseClickGuard';
import { getTranslations } from '../contexts/translations';
import { getMobileTranslations } from './mobileTranslations';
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

  const cancel = () => {
    clearHoldVisuals(activeHold);
    activeHold = null;
  };

  return {
    onPointerDown: (event) => {
      if (event.pointerType !== 'touch' || !isTouchWebActive()) return;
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
  };
}

export interface DocumentTouchActionSheetArgs {
  body: HTMLElement;
  filePath: string | null;
  language: string;
  enabled?: boolean;
  onInspectMedia?: (target: HTMLElement) => void;
  onCopyText?: (text: string) => void;
  onBookmarkElement?: (target: HTMLElement) => void;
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
    const href = anchor.getAttribute('href') || anchor.getAttribute('data-mdn-target') || '';
    const title = (anchor.textContent || href || mobileT.actionSheet.linkCategory).trim().slice(0, 64);
    return {
      title,
      subtitle: href.slice(0, 80),
      helpId: 'doc-link',
      items: [
        { id: 'open-link', label: t.previewActions.openInBrowser, onSelect: () => anchor.click() },
        ...(href && onCopyText ? [{ id: 'copy-link', label: t.previewActions.copyLink, onSelect: () => onCopyText(anchor.href || href) }] : []),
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
              .map((tr) => Array.from(tr.querySelectorAll('th,td')).map((cell) => (cell.textContent || '').trim()).join('\t'))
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
          onSelect: () => onCopyText((codeOrMath.textContent || '').trim()),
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
  let activeHold: ActiveHold | null = null;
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
    const sheet = buildDocumentTargetSheet(hold.target, args);
    if (!sheet || sheet.items.length === 0) return;
    const swallowClick = (clickEvent: MouseEvent) => {
      clickEvent.preventDefault();
      clickEvent.stopPropagation();
    };
    body.addEventListener('click', swallowClick, { capture: true, once: true });
    window.setTimeout(() => body.removeEventListener('click', swallowClick, true), 500);
    suppressTouchReleaseClick(event.clientX, event.clientY);
    requestOpenTouchActionSheet(sheet);
  };

  body.addEventListener('pointerdown', onPointerDown, { passive: true });
  body.addEventListener('pointermove', onPointerMove, { passive: true });
  body.addEventListener('pointerup', onPointerUp);
  body.addEventListener('pointercancel', cancel);

  return () => {
    cancel();
    body.removeEventListener('pointerdown', onPointerDown);
    body.removeEventListener('pointermove', onPointerMove);
    body.removeEventListener('pointerup', onPointerUp);
    body.removeEventListener('pointercancel', cancel);
  };
}
