import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import {
  recordTouchGuideSeen,
  shouldShowTouchGuide,
  TOUCH_GUIDE_INACTIVITY_MS,
  TOUCH_GUIDE_STORAGE_KEY,
  touchActivityHeartbeat,
} from '../../../ui/src/mobile/touchGuideStorage';
import { TouchGuideModal } from '../../../ui/src/components/Mobile/TouchGuideModal';

function createMemoryStorage(): Pick<Storage, 'getItem' | 'setItem'> {
  const store = new Map<string, string>();
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => { store.set(key, value); },
  };
}

describe('touchGuideStorage', () => {
  test('shows on empty/corrupt storage and suppresses new tabs when heartbeat is fresh', () => {
    const storage = createMemoryStorage();
    expect(TOUCH_GUIDE_INACTIVITY_MS).toBe(14 * 24 * 60 * 60 * 1000);
    expect(shouldShowTouchGuide(storage, 1_000_000)).toBe(true);

    storage.setItem(TOUCH_GUIDE_STORAGE_KEY, '{broken-json');
    expect(shouldShowTouchGuide(storage, 1_000_000)).toBe(true);

    const t0 = 1_700_000_000_000;
    recordTouchGuideSeen(storage, t0);
    expect(shouldShowTouchGuide(storage, t0 + 1000)).toBe(false);

    touchActivityHeartbeat(storage, t0 + 60_000);
    expect(shouldShowTouchGuide(storage, t0 + 10 * 60_000)).toBe(false);
    expect(shouldShowTouchGuide(storage, t0 + 60_000 + TOUCH_GUIDE_INACTIVITY_MS - 1000)).toBe(false);
    expect(shouldShowTouchGuide(storage, t0 + 60_000 + TOUCH_GUIDE_INACTIVITY_MS + 1000)).toBe(true);
  });

  test('heartbeat seeds record cleanly even if called before dismiss and survives storage errors', () => {
    const storage = createMemoryStorage();
    const now = 5_000_000;
    touchActivityHeartbeat(storage, now);
    expect(shouldShowTouchGuide(storage, now + 5000)).toBe(false);
    expect(JSON.parse(storage.getItem(TOUCH_GUIDE_STORAGE_KEY)!)).toEqual({
      seenAt: now,
      lastActiveAt: now,
    });

    const brokenStorage = {
      getItem: () => { throw new Error('denied'); },
      setItem: () => { throw new Error('quota'); },
    };
    expect(shouldShowTouchGuide(brokenStorage, now)).toBe(true);
    expect(() => recordTouchGuideSeen(brokenStorage, now)).not.toThrow();
    expect(() => touchActivityHeartbeat(brokenStorage, now)).not.toThrow();
  });
});

describe('TouchGuideModal', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test('renders nothing when closed and displays all 3 gestures when open', () => {
    const onDismiss = vi.fn();
    const { rerender } = render(
      <TouchGuideModal isOpen={false} language="en" onDismiss={onDismiss} />,
    );
    expect(screen.queryByRole('dialog')).toBeNull();

    rerender(<TouchGuideModal isOpen={true} language="en" onDismiss={onDismiss} />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /450ms/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Horizontal Swipe/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Tap ⋮ or Hold/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Got it' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);

    // Backdrop click & close button dismiss
    const backdrop = document.querySelector('.touch-guide-modal__backdrop')!;
    fireEvent.click(backdrop);
    expect(onDismiss).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByRole('button', { name: 'Close guide' }));
    expect(onDismiss).toHaveBeenCalledTimes(3);
  });

  test('interactive Practice Here button requires 450ms hold without move cancel and resists quick tap', () => {
    const onDismiss = vi.fn();
    render(<TouchGuideModal isOpen={true} language="en" onDismiss={onDismiss} />);
    const practiceBtn = screen.getByRole('button', { name: /Practice Here/i });

    // Quick tap stays unpracticed and does not dismiss modal
    fireEvent.pointerDown(practiceBtn, { pointerId: 1, clientX: 50, clientY: 50, pointerType: 'touch' });
    act(() => { vi.advanceTimersByTime(80); });
    fireEvent.pointerUp(practiceBtn, { pointerId: 1, clientX: 50, clientY: 50, pointerType: 'touch' });
    expect(practiceBtn).not.toHaveClass('is-hold-armed');
    expect(onDismiss).not.toHaveBeenCalled();

    // Move > 10px cancels hold
    fireEvent.pointerDown(practiceBtn, { pointerId: 2, clientX: 50, clientY: 50, pointerType: 'touch' });
    act(() => { vi.advanceTimersByTime(130); });
    expect(practiceBtn).toHaveClass('is-hold-charging');
    fireEvent.pointerMove(practiceBtn, { pointerId: 2, clientX: 70, clientY: 50, pointerType: 'touch' });
    expect(practiceBtn).not.toHaveClass('is-hold-charging');
    fireEvent.pointerUp(practiceBtn, { pointerId: 2, clientX: 70, clientY: 50, pointerType: 'touch' });

    // Full 450ms hold & release completes practice (plus pointerCancel / contextmenu guard)
    const vibrateMock = vi.fn();
    Object.defineProperty(navigator, 'vibrate', { configurable: true, value: vibrateMock });
    fireEvent.pointerDown(practiceBtn, { pointerId: 3, clientX: 50, clientY: 50, pointerType: 'touch' });
    fireEvent.pointerCancel(practiceBtn, { pointerId: 3, pointerType: 'touch' });
    fireEvent.contextMenu(practiceBtn);

    fireEvent.pointerDown(practiceBtn, { pointerId: 4, clientX: 50, clientY: 50, pointerType: 'touch' });
    // Small movement <= 10px does not cancel
    fireEvent.pointerMove(practiceBtn, { pointerId: 4, clientX: 54, clientY: 52, pointerType: 'touch' });
    act(() => { vi.advanceTimersByTime(460); });
    expect(practiceBtn).toHaveClass('is-hold-armed');
    expect(vibrateMock).toHaveBeenCalledWith(12);
    fireEvent.pointerUp(practiceBtn, { pointerId: 4, clientX: 54, clientY: 52, pointerType: 'touch' });
    expect(screen.getByText(/mastered Hold-Release Help/i)).toBeInTheDocument();

    // Pointer move without active down & non-Escape keydown & inside modal click stay stable
    fireEvent.pointerMove(practiceBtn, { pointerId: 4, clientX: 90, clientY: 90, pointerType: 'touch' });
    fireEvent.click(screen.getByRole('dialog'));
    fireEvent.keyDown(document, { key: 'Enter' });
    expect(onDismiss).not.toHaveBeenCalled();

    // Escape closes modal
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
