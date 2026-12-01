import { useCallback, useEffect, useRef, useState } from 'react';
import { resolveHelpEntry, type HelpRegistryEntry } from './helpRegistry';
import { getMobileTranslations } from './mobileTranslations';
import { suppressTouchReleaseClick } from './touchReleaseClickGuard';

export const TOUCH_HOLD_CHARGE_MS = 120;
export const TOUCH_HOLD_ARMED_MS = 450;
export const TOUCH_HOLD_MOVE_TOLERANCE_PX = 10;

const HELP_TARGET_SELECTOR = '[data-help-id], .tooltip-container, [data-hover-tooltip]';

export interface ActiveTouchHelp {
  entry: HelpRegistryEntry;
  triggerEl: HTMLElement | null;
}

export interface ArmedIndicatorState {
  visible: boolean;
  x: number;
  y: number;
  label: string;
}

export interface TouchHoldHelpArgs {
  enabled: boolean;
  language: string;
}

export interface TouchHoldHelpController {
  activeHelp: ActiveTouchHelp | null;
  armedIndicator: ArmedIndicatorState;
  closeHelp: () => void;
  tryHelpAction: () => void;
  openHelpById: (helpId: string, fallbackTitle?: string, triggerEl?: HTMLElement | null) => void;
}

export {
  OPEN_TOUCH_ACTION_SHEET_EVENT,
  requestOpenTouchActionSheet,
  type TouchActionSheetItem,
  type TouchActionSheetRequest,
} from '../components/Mobile/TouchActionSheet';

function extractFallbackTitle(element: HTMLElement): string | undefined {
  const explicit = element.getAttribute('data-help-title')
    || element.getAttribute('data-hover-tooltip')
    || element.getAttribute('aria-label');
  if (explicit?.trim()) return explicit.trim();
  const tooltipSpan = element.querySelector('.tooltip-text')?.textContent?.trim();
  if (tooltipSpan) return tooltipSpan;
  const text = element.textContent?.trim();
  return text || undefined;
}

function resolveHelpTarget(rawTarget: EventTarget | null): HTMLElement | null {
  if (!rawTarget || typeof (rawTarget as Element).closest !== 'function') return null;
  const element = rawTarget as Element;
  if (
    element.closest(
      '[role="dialog"]:not(.mobile-more-sheet), .touch-help-dialog, .touch-guide-modal, .touch-action-sheet, [data-help-ignore="true"]',
    )
  ) {
    return null;
  }

  const candidate = element.closest(HELP_TARGET_SELECTOR) as HTMLElement | null;
  if (!candidate) return null;
  // Rows own their action-sheet gesture; do not also open tooltip Help for them.
  if (candidate.matches('[data-touch-menu-row="true"]')) return null;

  const isRowWithoutHelpId = !candidate.hasAttribute('data-help-id')
    && candidate.matches('[data-touch-menu-row="true"], .content-tab, .desktop-tab, .file-node, .tree-folder__header, .mobile-more-sheet__tab');
  if (isRowWithoutHelpId) return null;

  return candidate;
}

export function useTouchHoldHelp({ enabled, language }: TouchHoldHelpArgs): TouchHoldHelpController {
  const [activeHelp, setActiveHelp] = useState<ActiveTouchHelp | null>(null);
  const [armedIndicator, setArmedIndicator] = useState<ArmedIndicatorState>({
    visible: false,
    x: 0,
    y: 0,
    label: '',
  });
  const languageRef = useRef(language);
  languageRef.current = language;

  const activeHoldRef = useRef<{
    pointerId: number;
    target: HTMLElement;
    startX: number;
    startY: number;
    armed: boolean;
    chargeTimer?: number;
    armTimer?: number;
  } | null>(null);
  const suppressedClickRef = useRef<{ target: HTMLElement; expiresAt: number } | null>(null);

  const openHelpById = useCallback(
    (helpId: string | null, fallbackTitle?: string, triggerEl: HTMLElement | null = null) => {
      const entry = resolveHelpEntry(helpId, fallbackTitle, languageRef.current);
      setActiveHelp({ entry, triggerEl });
    },
    [],
  );

  const closeHelp = useCallback(() => {
    suppressedClickRef.current = null;
    setActiveHelp(null);
  }, []);

  const tryHelpAction = useCallback(() => {
    setActiveHelp((current) => {
      const target = current?.triggerEl;
      if (target) {
        suppressedClickRef.current = null;
        target.click();
      }
      return null;
    });
  }, []);

  useEffect(() => {
    const clearActiveHold = () => {
      const current = activeHoldRef.current;
      if (!current) return;
      if (current.chargeTimer !== undefined) window.clearTimeout(current.chargeTimer);
      if (current.armTimer !== undefined) window.clearTimeout(current.armTimer);
      current.target.classList.remove('is-hold-charging', 'is-hold-armed');
      activeHoldRef.current = null;
      setArmedIndicator((prev) => (prev.visible ? { ...prev, visible: false } : prev));
    };

    if (!enabled || typeof document === 'undefined') {
      clearActiveHold();
      return;
    }

    const activePointers = new Set<number>();

    const handlePointerDown = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') return;
      activePointers.add(event.pointerId);
      if (activePointers.size > 1) {
        clearActiveHold();
        return;
      }
      const target = resolveHelpTarget(event.target);
      if (!target) return;

      clearActiveHold();
      const startX = event.clientX;
      const startY = event.clientY;
      const hold = {
        pointerId: event.pointerId,
        target,
        startX,
        startY,
        armed: false,
      } as NonNullable<typeof activeHoldRef.current>;

      hold.chargeTimer = window.setTimeout(() => {
        if (activeHoldRef.current !== hold) return;
        target.classList.add('is-hold-charging');
      }, TOUCH_HOLD_CHARGE_MS);

      hold.armTimer = window.setTimeout(() => {
        if (activeHoldRef.current !== hold) return;
        hold.armed = true;
        target.classList.remove('is-hold-charging');
        target.classList.add('is-hold-armed');
        const label = getMobileTranslations(languageRef.current).helpDialog.armedPill;
        setArmedIndicator({ visible: true, x: startX, y: startY, label });
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(12);
        }
      }, TOUCH_HOLD_ARMED_MS);

      activeHoldRef.current = hold;
    };

    const handlePointerMove = (event: PointerEvent) => {
      const hold = activeHoldRef.current;
      if (!hold || hold.pointerId !== event.pointerId) return;
      const distance = Math.hypot(event.clientX - hold.startX, event.clientY - hold.startY);
      if (distance > TOUCH_HOLD_MOVE_TOLERANCE_PX) {
        clearActiveHold();
      }
    };

    const handlePointerUp = (event: PointerEvent) => {
      activePointers.delete(event.pointerId);
      const hold = activeHoldRef.current;
      if (!hold || hold.pointerId !== event.pointerId) return;
      const wasArmed = hold.armed;
      const target = hold.target;
      clearActiveHold();
      if (!wasArmed) return;

      suppressedClickRef.current = { target, expiresAt: Date.now() + 800 };
      suppressTouchReleaseClick(event.clientX, event.clientY);
      openHelpById(
        target.getAttribute('data-help-id'),
        extractFallbackTitle(target),
        target,
      );
    };

    const handlePointerCancel = (event: PointerEvent) => {
      activePointers.delete(event.pointerId);
      clearActiveHold();
    };

    const handleClickCapture = (event: MouseEvent) => {
      const suppressed = suppressedClickRef.current;
      if (!suppressed) return;
      if (Date.now() > suppressed.expiresAt) {
        suppressedClickRef.current = null;
        return;
      }
      const clickTarget = event.target as Node | null;
      if (clickTarget && (clickTarget === suppressed.target || suppressed.target.contains(clickTarget))) {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation?.();
        suppressedClickRef.current = null;
      }
    };

    const handleContextMenuCapture = (event: MouseEvent) => {
      if (activeHoldRef.current || resolveHelpTarget(event.target)) {
        event.preventDefault();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown, true);
    window.addEventListener('pointermove', handlePointerMove, true);
    window.addEventListener('pointerup', handlePointerUp, true);
    window.addEventListener('pointercancel', handlePointerCancel, true);
    document.addEventListener('click', handleClickCapture, true);
    document.addEventListener('contextmenu', handleContextMenuCapture, true);

    return () => {
      clearActiveHold();
      document.removeEventListener('pointerdown', handlePointerDown, true);
      window.removeEventListener('pointermove', handlePointerMove, true);
      window.removeEventListener('pointerup', handlePointerUp, true);
      window.removeEventListener('pointercancel', handlePointerCancel, true);
      document.removeEventListener('click', handleClickCapture, true);
      document.removeEventListener('contextmenu', handleContextMenuCapture, true);
    };
  }, [enabled, openHelpById]);

  return {
    activeHelp,
    armedIndicator,
    closeHelp,
    tryHelpAction,
    openHelpById,
  };
}
