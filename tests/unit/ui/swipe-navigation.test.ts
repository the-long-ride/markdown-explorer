import { createElement, useRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import {
  shouldIgnoreHorizontalSwipe,
  useSwipeHistoryNavigation,
} from '../../../ui/src/mobile/swipeNavigation';
import { SwipeEdgeIndicator } from '../../../ui/src/components/Mobile/SwipeEdgeIndicator';

interface SwipeHarnessProps {
  enabled?: boolean;
  canGoBack?: boolean;
  canGoForward?: boolean;
  editModeActive?: boolean;
  hasOpenOverlay?: boolean;
  onBack?: () => void;
  onForward?: () => void;
}

function SwipeHarness({
  enabled = true,
  canGoBack = true,
  canGoForward = true,
  editModeActive = false,
  hasOpenOverlay = false,
  onBack = vi.fn(),
  onForward = vi.fn(),
}: SwipeHarnessProps) {
  const ref = useRef<HTMLDivElement>(null);
  const swipe = useSwipeHistoryNavigation({
    enabled,
    containerRef: ref,
    canGoBack,
    canGoForward,
    editModeActive,
    hasOpenOverlay,
    onBack,
    onForward,
  });

  return createElement(
    'div',
    { ref, 'data-testid': 'swipe-surface' },
    createElement(
      'div',
      { className: 'mdn-body' },
      createElement('p', { 'data-testid': 'normal-text' }, 'Normal document paragraph'),
      createElement(
        'div',
        { className: 'mdn-table-scroll', 'data-testid': 'wide-table-wrap' },
        createElement(
          'table',
          null,
          createElement('tbody', null, createElement('tr', null, createElement('td', { 'data-testid': 'table-cell' }, 'Wide Cell'))),
        ),
      ),
      createElement(
        'div',
        { className: 'cm-editor' },
        createElement('div', { 'data-testid': 'cm-content' }, 'Editor line'),
      ),
      createElement('div', { className: 'mindmap-canvas', 'data-testid': 'mindmap-surface' }, 'Graph'),
    ),
    createElement(SwipeEdgeIndicator, {
      direction: swipe.direction,
      progress: swipe.progress,
      ready: swipe.ready,
      backLabel: 'Back',
      forwardLabel: 'Forward',
    }),
  );
}

describe('shouldIgnoreHorizontalSwipe', () => {
  test('blocks swipe on editModeActive, overlays, editors, mindmap canvas, and horizontally scrollable ancestors', () => {
    const body = document.createElement('div');
    body.className = 'mdn-body';
    const p = document.createElement('p');
    body.appendChild(p);

    const tableWrap = document.createElement('div');
    tableWrap.style.overflowX = 'auto';
    Object.defineProperty(tableWrap, 'scrollWidth', { configurable: true, value: 800 });
    Object.defineProperty(tableWrap, 'clientWidth', { configurable: true, value: 320 });
    const cell = document.createElement('td');
    tableWrap.appendChild(cell);
    body.appendChild(tableWrap);

    const nonScrollWrap = document.createElement('div');
    nonScrollWrap.className = 'mdn-section';
    nonScrollWrap.style.overflowX = 'visible';
    Object.defineProperty(nonScrollWrap, 'scrollWidth', { configurable: true, value: 800 });
    Object.defineProperty(nonScrollWrap, 'clientWidth', { configurable: true, value: 320 });
    const heading = document.createElement('h1');
    nonScrollWrap.appendChild(heading);
    body.appendChild(nonScrollWrap);

    const cm = document.createElement('div');
    cm.className = 'cm-editor';
    const cmChild = document.createElement('span');
    cm.appendChild(cmChild);

    const input = document.createElement('input');
    const textarea = document.createElement('textarea');
    const mindmap = document.createElement('div');
    mindmap.className = 'mindmap-canvas';
    const card = document.createElement('div');
    mindmap.appendChild(card);

    expect(shouldIgnoreHorizontalSwipe(null, { editModeActive: false, hasOpenOverlay: false })).toBe(false);
    expect(shouldIgnoreHorizontalSwipe(p, { editModeActive: false, hasOpenOverlay: false })).toBe(false);
    expect(shouldIgnoreHorizontalSwipe(p, { editModeActive: true, hasOpenOverlay: false })).toBe(true);
    expect(shouldIgnoreHorizontalSwipe(p, { editModeActive: false, hasOpenOverlay: true })).toBe(true);
    expect(shouldIgnoreHorizontalSwipe(cell, { editModeActive: false, hasOpenOverlay: false })).toBe(true);
    expect(shouldIgnoreHorizontalSwipe(heading, { editModeActive: false, hasOpenOverlay: false })).toBe(false);
    expect(shouldIgnoreHorizontalSwipe(cmChild, { editModeActive: false, hasOpenOverlay: false })).toBe(true);
    expect(shouldIgnoreHorizontalSwipe(input, { editModeActive: false, hasOpenOverlay: false })).toBe(true);
    expect(shouldIgnoreHorizontalSwipe(textarea, { editModeActive: false, hasOpenOverlay: false })).toBe(true);
    expect(shouldIgnoreHorizontalSwipe(card, { editModeActive: false, hasOpenOverlay: false })).toBe(true);
  });
});

describe('useSwipeHistoryNavigation & SwipeEdgeIndicator', () => {
  test('triggers Back and Forward on dominant horizontal swipes >= 64px and ignores vertical/guarded gestures', () => {
    const onBack = vi.fn();
    const onForward = vi.fn();
    const { rerender } = render(createElement(SwipeHarness, { onBack, onForward }));

    const normalText = screen.getByTestId('normal-text');
    const wideTableWrap = screen.getByTestId('wide-table-wrap');
    Object.defineProperty(wideTableWrap, 'scrollWidth', { configurable: true, value: 720 });
    Object.defineProperty(wideTableWrap, 'clientWidth', { configurable: true, value: 320 });

    // Swipe right -> Back
    fireEvent.pointerDown(normalText, { pointerId: 1, clientX: 40, clientY: 120, pointerType: 'touch' });
    fireEvent.pointerMove(normalText, { pointerId: 1, clientX: 112, clientY: 124, pointerType: 'touch' });
    const indicator = screen.getByRole('status');
    expect(indicator).toHaveTextContent('Back');
    expect(indicator).toHaveClass('is-ready');
    expect(indicator.style.getPropertyValue('--swipe-progress')).toBe('1.000');
    fireEvent.pointerUp(normalText, { pointerId: 1, clientX: 112, clientY: 124, pointerType: 'touch' });
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('status')).toBeNull();

    // Swipe left -> Forward
    fireEvent.pointerDown(normalText, { pointerId: 2, clientX: 260, clientY: 120, pointerType: 'touch' });
    fireEvent.pointerMove(normalText, { pointerId: 2, clientX: 170, clientY: 125, pointerType: 'touch' });
    expect(screen.getByRole('status')).toHaveTextContent('Forward');
    fireEvent.pointerUp(normalText, { pointerId: 2, clientX: 170, clientY: 125, pointerType: 'touch' });
    expect(onForward).toHaveBeenCalledTimes(1);

    // Vertical scroll does not trigger
    fireEvent.pointerDown(normalText, { pointerId: 3, clientX: 100, clientY: 100, pointerType: 'touch' });
    fireEvent.pointerMove(normalText, { pointerId: 3, clientX: 120, clientY: 220, pointerType: 'touch' });
    fireEvent.pointerUp(normalText, { pointerId: 3, clientX: 120, clientY: 220, pointerType: 'touch' });
    expect(onBack).toHaveBeenCalledTimes(1);

    // Wide table cell blocks swipe
    const tableCell = screen.getByTestId('table-cell');
    fireEvent.pointerDown(tableCell, { pointerId: 4, clientX: 40, clientY: 120, pointerType: 'touch' });
    fireEvent.pointerMove(tableCell, { pointerId: 4, clientX: 140, clientY: 120, pointerType: 'touch' });
    fireEvent.pointerUp(tableCell, { pointerId: 4, clientX: 140, clientY: 120, pointerType: 'touch' });
    expect(onBack).toHaveBeenCalledTimes(1);

    // Mind map canvas blocks swipe
    const mindmap = screen.getByTestId('mindmap-surface');
    fireEvent.pointerDown(mindmap, { pointerId: 5, clientX: 40, clientY: 120, pointerType: 'touch' });
    fireEvent.pointerMove(mindmap, { pointerId: 5, clientX: 140, clientY: 120, pointerType: 'touch' });
    fireEvent.pointerUp(mindmap, { pointerId: 5, clientX: 140, clientY: 120, pointerType: 'touch' });
    expect(onBack).toHaveBeenCalledTimes(1);

    // Mouse pointer & multi-touch & pointercancel ignored cleanly
    fireEvent.pointerDown(normalText, { pointerId: 6, clientX: 40, clientY: 120, pointerType: 'mouse' });
    fireEvent.pointerMove(normalText, { pointerId: 6, clientX: 140, clientY: 120, pointerType: 'mouse' });
    fireEvent.pointerUp(normalText, { pointerId: 6, clientX: 140, clientY: 120, pointerType: 'mouse' });
    expect(onBack).toHaveBeenCalledTimes(1);

    fireEvent.pointerDown(normalText, { pointerId: 7, clientX: 40, clientY: 120, pointerType: 'touch' });
    fireEvent.pointerDown(normalText, { pointerId: 8, clientX: 60, clientY: 120, pointerType: 'touch' });
    fireEvent.pointerCancel(normalText, { pointerId: 7, pointerType: 'touch' });
    fireEvent.pointerUp(normalText, { pointerId: 8, clientX: 160, clientY: 120, pointerType: 'touch' });
    expect(onBack).toHaveBeenCalledTimes(1);

    // Disabled / unavailable history directions stay silent
    rerender(createElement(SwipeHarness, { canGoBack: false, canGoForward: false, onBack, onForward }));
    fireEvent.pointerDown(normalText, { pointerId: 9, clientX: 40, clientY: 120, pointerType: 'touch' });
    fireEvent.pointerMove(normalText, { pointerId: 9, clientX: 130, clientY: 120, pointerType: 'touch' });
    expect(screen.queryByRole('status')).toBeNull();
    fireEvent.pointerUp(normalText, { pointerId: 9, clientX: 130, clientY: 120, pointerType: 'touch' });

    rerender(createElement(SwipeHarness, { enabled: false, onBack, onForward }));
    fireEvent.pointerDown(normalText, { pointerId: 10, clientX: 40, clientY: 120, pointerType: 'touch' });
    fireEvent.pointerMove(normalText, { pointerId: 10, clientX: 130, clientY: 120, pointerType: 'touch' });
    fireEvent.pointerUp(normalText, { pointerId: 10, clientX: 130, clientY: 120, pointerType: 'touch' });
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
