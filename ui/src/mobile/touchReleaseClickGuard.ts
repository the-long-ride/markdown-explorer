export const TOUCH_RELEASE_CLICK_WINDOW_MS = 700;
export const TOUCH_RELEASE_CLICK_RADIUS_PX = 40;

interface PendingReleaseClick {
  x: number;
  y: number;
  expiresAt: number;
}

let pending: PendingReleaseClick | null = null;
let installedOn: Window | null = null;

function handlePointerDownCapture() {
  pending = null;
}

function handleClickCapture(event: MouseEvent) {
  const guard = pending;
  if (!guard) return;
  if (Date.now() > guard.expiresAt) {
    pending = null;
    return;
  }
  if (Math.hypot(event.clientX - guard.x, event.clientY - guard.y) > TOUCH_RELEASE_CLICK_RADIUS_PX) return;
  pending = null;
  event.preventDefault();
  event.stopPropagation();
  event.stopImmediatePropagation();
}

/**
 * A touch hold that opens an overlay on release is followed by a browser-generated click at the
 * release point. That click lands on whatever is now under the finger (often the new backdrop),
 * so swallow it once at the window level before any overlay can react.
 */
export function suppressTouchReleaseClick(x: number, y: number): void {
  if (typeof window === 'undefined') return;
  if (installedOn !== window) {
    window.addEventListener('click', handleClickCapture, true);
    window.addEventListener('pointerdown', handlePointerDownCapture, true);
    installedOn = window;
  }
  pending = { x, y, expiresAt: Date.now() + TOUCH_RELEASE_CLICK_WINDOW_MS };
}

export function clearTouchReleaseClickGuard(): void {
  pending = null;
}
