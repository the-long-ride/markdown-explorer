import { useEffect, useRef, useState, type RefObject } from 'react';

const SWIPE_TRIGGER_PX = 64;
const SWIPE_LOCK_THRESHOLD_PX = 12;

export interface SwipeIgnoreOptions {
  editModeActive: boolean;
  hasOpenOverlay: boolean;
}

export interface SwipeNavigationArgs {
  enabled: boolean;
  containerRef: RefObject<HTMLElement | null>;
  canGoBack: boolean;
  canGoForward: boolean;
  editModeActive: boolean;
  hasOpenOverlay: boolean;
  onBack: () => void;
  onForward: () => void;
}

export interface SwipeNavigationState {
  direction: 'back' | 'forward' | null;
  progress: number;
  ready: boolean;
}

const IDLE_SWIPE_STATE: SwipeNavigationState = {
  direction: null,
  progress: 0,
  ready: false,
};

const BLOCKING_SELECTOR = [
  '.cm-editor',
  'input',
  'textarea',
  'select',
  '[contenteditable="true"]',
  '[contenteditable=""]',
  '[data-swipe-ignore="true"]',
  '.mindmap-canvas',
  '.mindmap-split-resizer',
  '[role="dialog"]',
  '[role="menu"]',
  '.touch-action-sheet',
  '.mobile-more-sheet',
  '.sidebar',
  '.toc-panel',
].join(', ');

export function shouldIgnoreHorizontalSwipe(
  target: EventTarget | null,
  options: SwipeIgnoreOptions,
): boolean {
  if (options.editModeActive || options.hasOpenOverlay) return true;
  if (!target || typeof (target as Element).closest !== 'function') return false;
  const element = target as Element;
  if (element.closest(BLOCKING_SELECTOR)) return true;

  let current: Element | null = element;
  while (current) {
    if (
      current === document.body
      || current === document.documentElement
      || current.classList?.contains('content__scroll')
      || current.classList?.contains('mdn-body')
    ) {
      break;
    }
    if (current.scrollWidth > current.clientWidth + 2) {
      const overflowX = typeof window !== 'undefined' && typeof window.getComputedStyle === 'function'
        ? window.getComputedStyle(current).overflowX
        : '';
      const isScrollableOverflow = overflowX === 'auto' || overflowX === 'scroll' || overflowX === 'overlay';
      const isScrollableBlock = typeof current.matches === 'function'
        && current.matches('table, pre, .mdn-table-wrap, .mdn-table-scroll, .mdn-code-wrap, .katex-display');
      if (isScrollableOverflow || isScrollableBlock) {
        return true;
      }
    }
    current = current.parentElement;
  }
  return false;
}

export function useSwipeHistoryNavigation({
  enabled,
  containerRef,
  canGoBack,
  canGoForward,
  editModeActive,
  hasOpenOverlay,
  onBack,
  onForward,
}: SwipeNavigationArgs): SwipeNavigationState {
  const [swipeState, setSwipeState] = useState<SwipeNavigationState>(IDLE_SWIPE_STATE);
  const gestureRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    aborted: boolean;
  } | null>(null);
  const latestRef = useRef({
    canGoBack,
    canGoForward,
    editModeActive,
    hasOpenOverlay,
    onBack,
    onForward,
  });
  latestRef.current = {
    canGoBack,
    canGoForward,
    editModeActive,
    hasOpenOverlay,
    onBack,
    onForward,
  };

  useEffect(() => {
    if (!enabled || typeof window === 'undefined' || typeof document === 'undefined') {
      gestureRef.current = null;
      setSwipeState(IDLE_SWIPE_STATE);
      return;
    }

    const activePointers = new Set<number>();

    const reset = () => {
      gestureRef.current = null;
      setSwipeState(IDLE_SWIPE_STATE);
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') return;
      const container = containerRef.current;
      if (!container || !(event.target instanceof Node) || !container.contains(event.target)) return;
      activePointers.add(event.pointerId);
      if (activePointers.size > 1) {
        reset();
        return;
      }
      const latest = latestRef.current;
      if (shouldIgnoreHorizontalSwipe(event.target, {
        editModeActive: latest.editModeActive,
        hasOpenOverlay: latest.hasOpenOverlay,
      })) {
        gestureRef.current = null;
        return;
      }
      gestureRef.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        aborted: false,
      };
    };

    const handlePointerMove = (event: PointerEvent) => {
      const gesture = gestureRef.current;
      if (!gesture || gesture.aborted || gesture.pointerId !== event.pointerId) return;

      const dx = event.clientX - gesture.startX;
      const dy = event.clientY - gesture.startY;
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);

      if (absY > SWIPE_LOCK_THRESHOLD_PX && absX <= 2 * absY) {
        gesture.aborted = true;
        setSwipeState(IDLE_SWIPE_STATE);
        return;
      }

      if (absX < SWIPE_LOCK_THRESHOLD_PX || absX <= 2 * absY) return;

      const direction = dx > 0 ? 'back' : 'forward';
      const available = direction === 'back'
        ? latestRef.current.canGoBack
        : latestRef.current.canGoForward;
      if (!available) {
        setSwipeState(IDLE_SWIPE_STATE);
        return;
      }

      const progress = Math.min(1, absX / SWIPE_TRIGGER_PX);
      setSwipeState({
        direction,
        progress,
        ready: absX >= SWIPE_TRIGGER_PX,
      });
    };

    const handlePointerUp = (event: PointerEvent) => {
      activePointers.delete(event.pointerId);
      const gesture = gestureRef.current;
      if (!gesture || gesture.pointerId !== event.pointerId) return;
      const dx = event.clientX - gesture.startX;
      const dy = event.clientY - gesture.startY;
      const isValidHorizontal = !gesture.aborted
        && Math.abs(dx) >= SWIPE_TRIGGER_PX
        && Math.abs(dx) > 2 * Math.abs(dy);

      const latest = latestRef.current;
      reset();
      if (!isValidHorizontal) return;

      if (dx > 0 && latest.canGoBack) latest.onBack();
      else if (dx < 0 && latest.canGoForward) latest.onForward();
    };

    const handlePointerCancel = (event: PointerEvent) => {
      activePointers.delete(event.pointerId);
      reset();
    };

    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerCancel);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerCancel);
    };
  }, [enabled, containerRef]);

  return swipeState;
}
