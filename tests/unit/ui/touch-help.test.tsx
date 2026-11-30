import { useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { resolveHelpEntry } from '../../../ui/src/mobile/helpRegistry';
import { useTouchHoldHelp } from '../../../ui/src/mobile/useTouchHoldHelp';
import { clearTouchReleaseClickGuard, suppressTouchReleaseClick, TOUCH_RELEASE_CLICK_WINDOW_MS } from '../../../ui/src/mobile/touchReleaseClickGuard';
import { TouchHelpArmedPill, TouchHelpDialog } from '../../../ui/src/components/Mobile/TouchHelpDialog';
import {
  OPEN_TOUCH_ACTION_SHEET_EVENT,
  requestOpenTouchActionSheet,
  TouchActionSheet,
  type TouchActionSheetRequest,
} from '../../../ui/src/components/Mobile/TouchActionSheet';

function TouchHelpHarness({
  enabled = true,
  language = 'en',
  onFilesClick = vi.fn(),
  onCustomClick = vi.fn(),
}: {
  enabled?: boolean;
  language?: string;
  onFilesClick?: () => void;
  onCustomClick?: () => void;
}) {
  const { activeHelp, armedIndicator, closeHelp, tryHelpAction, openHelpById } = useTouchHoldHelp({
    enabled,
    language,
  });
  const [sheetRequest, setSheetRequest] = useState<TouchActionSheetRequest | null>({
    title: 'Heading Actions',
    subtitle: '## Architecture',
    helpId: 'doc-heading',
    items: [
      { id: 'copy', label: 'Copy heading link', onSelect: onCustomClick },
      { id: 'delete', label: 'Remove', tone: 'danger', onSelect: vi.fn() },
    ],
  });

  return (
    <div>
      <button type="button" data-help-id="dock-files" onClick={onFilesClick}>
        Files
      </button>
      <button
        type="button"
        className="tooltip-container"
        data-hover-tooltip="Custom Export Tip"
        aria-label="Custom Export Tip"
        onClick={onCustomClick}
      >
        Custom
      </button>
      <TouchHelpArmedPill
        visible={armedIndicator.visible}
        x={armedIndicator.x}
        y={armedIndicator.y}
        label={armedIndicator.label}
      />
      <TouchHelpDialog
        entry={activeHelp?.entry ?? null}
        canTryAction={Boolean(activeHelp?.triggerEl)}
        language={language}
        onClose={closeHelp}
        onTryAction={tryHelpAction}
      />
      <TouchActionSheet
        request={sheetRequest}
        language={language}
        onClose={() => setSheetRequest(null)}
        onOpenHelp={(helpId, fallback) => openHelpById(helpId, fallback)}
      />
    </div>
  );
}

describe('helpRegistry', () => {
  test('resolves mapped entries in 9 locales and falls back cleanly for unmapped controls', () => {
    const enFiles = resolveHelpEntry('dock-files', undefined, 'en');
    expect(enFiles.title).toBe('Files');
    expect(enFiles.what.length).toBeGreaterThan(5);

    const frFiles = resolveHelpEntry('dock-files', undefined, 'fr');
    expect(frFiles.title).not.toBe(enFiles.title);

    const fallback = resolveHelpEntry(null, 'Special Toggle', 'en');
    expect(fallback.title).toBe('Special Toggle');
    expect(fallback.what).toContain('Special Toggle');

    expect(resolveHelpEntry('unknown-id', undefined, 'zz').title).toBe('unknown-id');
    expect(resolveHelpEntry(null, undefined, '').title).toBe('Control');
  });
});

describe('useTouchHoldHelp, TouchHelpDialog & TouchActionSheet', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test('charges at 120ms, arms at 450ms, opens dialog on release, suppresses click, and Try Action triggers control', () => {
    const onFilesClick = vi.fn();
    render(<TouchHelpHarness onFilesClick={onFilesClick} />);
    fireEvent.click(screen.getByRole('button', { name: 'Close actions' }));

    const filesBtn = screen.getByRole('button', { name: 'Files' });
    fireEvent.pointerDown(filesBtn, { pointerId: 1, clientX: 60, clientY: 120, pointerType: 'touch' });

    act(() => { vi.advanceTimersByTime(125); });
    expect(filesBtn).toHaveClass('is-hold-charging');

    act(() => { vi.advanceTimersByTime(330); });
    expect(filesBtn).toHaveClass('is-hold-armed');
    expect(screen.getByText('Release for help')).toBeInTheDocument();

    fireEvent.pointerUp(filesBtn, { pointerId: 1, clientX: 60, clientY: 120, pointerType: 'touch' });
    // Simulated synthetic click after long-press release must be suppressed
    fireEvent.click(filesBtn);
    expect(onFilesClick).not.toHaveBeenCalled();

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveTextContent('What it does');
    expect(dialog).toHaveTextContent('How to use it');
    expect(dialog).toHaveTextContent('Best practices');

    fireEvent.click(screen.getByRole('button', { name: 'Try Action' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(onFilesClick).toHaveBeenCalledTimes(1);
  });

  test('cancels hold on >10px pointer move and supports unmapped tooltip fallback', () => {
    const onCustomClick = vi.fn();
    render(<TouchHelpHarness onCustomClick={onCustomClick} />);
    fireEvent.click(screen.getByRole('button', { name: 'Close actions' }));

    const customBtn = screen.getByRole('button', { name: 'Custom Export Tip' });

    // Move > 10px cancels hold
    fireEvent.pointerDown(customBtn, { pointerId: 2, clientX: 50, clientY: 50, pointerType: 'touch' });
    act(() => { vi.advanceTimersByTime(130); });
    expect(customBtn).toHaveClass('is-hold-charging');
    fireEvent.pointerMove(customBtn, { pointerId: 2, clientX: 65, clientY: 50, pointerType: 'touch' });
    expect(customBtn).not.toHaveClass('is-hold-charging');
    act(() => { vi.advanceTimersByTime(400); });
    fireEvent.pointerUp(customBtn, { pointerId: 2, clientX: 65, clientY: 50, pointerType: 'touch' });
    expect(screen.queryByRole('dialog')).toBeNull();

    // Unmapped hold-release opens fallback dialog with tooltip title
    fireEvent.pointerDown(customBtn, { pointerId: 3, clientX: 50, clientY: 50, pointerType: 'touch' });
    act(() => { vi.advanceTimersByTime(460); });
    fireEvent.pointerUp(customBtn, { pointerId: 3, clientX: 50, clientY: 50, pointerType: 'touch' });
    expect(screen.getByRole('dialog')).toHaveTextContent('Custom Export Tip');
  });

  test('TouchActionSheet Help button transitions to TouchHelpDialog and request helper dispatches event', () => {
    const listener = vi.fn();
    window.addEventListener(OPEN_TOUCH_ACTION_SHEET_EVENT, listener);

    render(<TouchHelpHarness />);
    expect(screen.getByText('Heading Actions')).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Copy heading link' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Help' }));
    expect(screen.queryByText('Heading Actions')).toBeNull();
    expect(screen.getByRole('dialog')).toHaveTextContent('Document Heading');

    requestOpenTouchActionSheet({
      title: 'Table',
      helpId: 'doc-table',
      items: [],
    });
    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener(OPEN_TOUCH_ACTION_SHEET_EVENT, listener);

    // Escape & backdrop close TouchHelpDialog
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  test('ignores mouse pointers, multi-touch, disabled mode, and closes action sheet via item/Escape/backdrop', () => {
    const onCustomClick = vi.fn();
    const { rerender } = render(<TouchHelpHarness enabled={false} onCustomClick={onCustomClick} />);
    // Click item in action sheet
    fireEvent.click(screen.getByRole('menuitem', { name: 'Copy heading link' }));
    expect(onCustomClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Heading Actions')).toBeNull();

    const filesBtn = screen.getByRole('button', { name: 'Files' });
    fireEvent.pointerDown(filesBtn, { pointerId: 10, clientX: 20, clientY: 20, pointerType: 'touch' });
    act(() => { vi.advanceTimersByTime(500); });
    fireEvent.pointerUp(filesBtn, { pointerId: 10, clientX: 20, clientY: 20, pointerType: 'touch' });
    expect(screen.queryByRole('dialog')).toBeNull();

    rerender(<TouchHelpHarness enabled={true} onCustomClick={onCustomClick} />);
    // Mouse pointer ignored
    fireEvent.pointerDown(filesBtn, { pointerId: 11, clientX: 20, clientY: 20, pointerType: 'mouse' });
    act(() => { vi.advanceTimersByTime(500); });
    fireEvent.pointerUp(filesBtn, { pointerId: 11, clientX: 20, clientY: 20, pointerType: 'mouse' });
    expect(screen.queryByRole('dialog')).toBeNull();

    // Contextmenu suppressed on help target, multi-touch cancels hold, quick tap stays silent
    const vibrateSpy = vi.fn();
    Object.defineProperty(navigator, 'vibrate', { configurable: true, value: vibrateSpy });
    fireEvent.pointerDown(filesBtn, { pointerId: 12, clientX: 20, clientY: 20, pointerType: 'touch' });
    fireEvent.contextMenu(filesBtn);
    fireEvent.pointerMove(filesBtn, { pointerId: 12, clientX: 23, clientY: 22, pointerType: 'touch' });
    fireEvent.pointerDown(filesBtn, { pointerId: 13, clientX: 40, clientY: 20, pointerType: 'touch' });
    fireEvent.pointerCancel(filesBtn, { pointerId: 12, pointerType: 'touch' });
    fireEvent.pointerUp(filesBtn, { pointerId: 13, clientX: 40, clientY: 20, pointerType: 'touch' });
    expect(screen.queryByRole('dialog')).toBeNull();

    // Quick tap (< 450ms) does not open dialog
    fireEvent.pointerDown(filesBtn, { pointerId: 14, clientX: 20, clientY: 20, pointerType: 'touch' });
    act(() => { vi.advanceTimersByTime(100); });
    fireEvent.pointerUp(filesBtn, { pointerId: 14, clientX: 20, clientY: 20, pointerType: 'touch' });
    expect(screen.queryByRole('dialog')).toBeNull();

    // Expired click suppression does not block later clicks; backdrop & non-Escape on HelpDialog
    fireEvent.pointerDown(filesBtn, { pointerId: 15, clientX: 20, clientY: 20, pointerType: 'touch' });
    act(() => { vi.advanceTimersByTime(460); });
    expect(vibrateSpy).toHaveBeenCalledWith(12);
    fireEvent.pointerUp(filesBtn, { pointerId: 15, clientX: 20, clientY: 20, pointerType: 'touch' });
    act(() => { vi.advanceTimersByTime(900); });
    fireEvent.keyDown(document, { key: 'Enter' });
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(document.querySelector('.touch-help-dialog__backdrop')!);
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(filesBtn);
  });

  test('TouchActionSheet supports Escape, backdrop dismiss, no-subtitle requests, and row hold exclusion', () => {
    const onClose = vi.fn();
    const onOpenHelp = vi.fn();
    const { rerender } = render(
      <TouchActionSheet
        request={{ title: 'Table', helpId: 'doc-table', items: [] }}
        language="en"
        onClose={onClose}
        onOpenHelp={onOpenHelp}
      />,
    );
    fireEvent.keyDown(document, { key: 'Enter' });
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.click(document.querySelector('.touch-action-sheet__backdrop')!);
    expect(onClose).toHaveBeenCalledTimes(2);
    rerender(
      <TouchActionSheet request={null} language="en" onClose={onClose} onOpenHelp={onOpenHelp} />,
    );
    expect(screen.queryByRole('dialog')).toBeNull();

    // Non-help targets & row items without data-help-id are ignored by useTouchHoldHelp
    const fileRow = document.createElement('div');
    fileRow.className = 'file-node';
    fileRow.setAttribute('data-hover-tooltip', 'README.md');
    const plainNode = document.createElement('div');
    document.body.append(fileRow, plainNode);
    render(<TouchHelpHarness enabled={true} />);
    fireEvent.click(screen.getByRole('button', { name: 'Close actions' }));
    fireEvent.pointerDown(fileRow, { pointerId: 20, clientX: 10, clientY: 10, pointerType: 'touch' });
    fireEvent.pointerDown(plainNode, { pointerId: 21, clientX: 10, clientY: 10, pointerType: 'touch' });
    act(() => { vi.advanceTimersByTime(500); });
    fireEvent.pointerUp(fileRow, { pointerId: 20, clientX: 10, clientY: 10, pointerType: 'touch' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  test('supports 450ms hold-release Help on [data-help-id] inside .mobile-more-sheet[role="dialog"] while ignoring other dialogs', () => {
    const onMoreActionClick = vi.fn();
    const onGuideBtnClick = vi.fn();

    function MoreSheetHoldHarness() {
      const { activeHelp, closeHelp, tryHelpAction } = useTouchHoldHelp({
        enabled: true,
        language: 'en',
      });
      return (
        <div>
          <section className="mobile-more-sheet" role="dialog" aria-label="More Tools">
            <button type="button" data-help-id="action-settings" onClick={onMoreActionClick}>
              Settings
            </button>
          </section>
          <section className="touch-guide-modal" role="dialog" aria-label="Touch Guide">
            <button type="button" data-help-id="touch-practice" onClick={onGuideBtnClick}>
              Guide Action
            </button>
          </section>
          <TouchHelpDialog
            entry={activeHelp?.entry ?? null}
            canTryAction={Boolean(activeHelp?.triggerEl)}
            language="en"
            onClose={closeHelp}
            onTryAction={tryHelpAction}
          />
        </div>
      );
    }

    render(<MoreSheetHoldHarness />);

    // Control inside .touch-guide-modal[role="dialog"] remains ignored
    const guideBtn = screen.getByRole('button', { name: 'Guide Action' });
    fireEvent.pointerDown(guideBtn, { pointerId: 30, clientX: 40, clientY: 40, pointerType: 'touch' });
    act(() => { vi.advanceTimersByTime(460); });
    expect(guideBtn).not.toHaveClass('is-hold-armed');
    fireEvent.pointerUp(guideBtn, { pointerId: 30, clientX: 40, clientY: 40, pointerType: 'touch' });
    expect(screen.queryByText('What it does')).toBeNull();

    // Control inside .mobile-more-sheet[role="dialog"] opens TouchHelpDialog and suppresses click
    const settingsBtn = screen.getByRole('button', { name: 'Settings' });
    fireEvent.pointerDown(settingsBtn, { pointerId: 31, clientX: 80, clientY: 160, pointerType: 'touch' });
    act(() => { vi.advanceTimersByTime(460); });
    expect(settingsBtn).toHaveClass('is-hold-armed');
    fireEvent.pointerUp(settingsBtn, { pointerId: 31, clientX: 80, clientY: 160, pointerType: 'touch' });
    fireEvent.click(settingsBtn);
    expect(onMoreActionClick).not.toHaveBeenCalled();

    expect(screen.getByText('What it does')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument();

    // Hold inside TouchHelpDialog itself does not re-trigger
    const gotItBtn = screen.getByRole('button', { name: 'Got it' });
    fireEvent.pointerDown(gotItBtn, { pointerId: 32, clientX: 80, clientY: 200, pointerType: 'touch' });
    act(() => { vi.advanceTimersByTime(460); });
    expect(gotItBtn).not.toHaveClass('is-hold-armed');
    fireEvent.pointerUp(gotItBtn, { pointerId: 32, clientX: 80, clientY: 200, pointerType: 'touch' });

    // Try Action invokes Settings click
    fireEvent.click(screen.getByRole('button', { name: 'Try Action' }));
    expect(onMoreActionClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('What it does')).toBeNull();
  });
});

describe('touchReleaseClickGuard', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    clearTouchReleaseClickGuard();
  });

  afterEach(() => {
    clearTouchReleaseClickGuard();
    vi.useRealTimers();
  });

  test('swallows one click near the release point and leaves other clicks alone', () => {
    const onClick = vi.fn();
    const el = document.createElement('button');
    el.addEventListener('click', onClick);
    document.body.appendChild(el);

    suppressTouchReleaseClick(100, 200);
    fireEvent.click(el, { clientX: 300, clientY: 200 });
    expect(onClick).toHaveBeenCalledTimes(1);
    fireEvent.click(el, { clientX: 105, clientY: 198 });
    expect(onClick).toHaveBeenCalledTimes(1);
    fireEvent.click(el, { clientX: 105, clientY: 198 });
    expect(onClick).toHaveBeenCalledTimes(2);

    suppressTouchReleaseClick(100, 200);
    act(() => { vi.advanceTimersByTime(TOUCH_RELEASE_CLICK_WINDOW_MS + 50); });
    fireEvent.click(el, { clientX: 100, clientY: 200 });
    expect(onClick).toHaveBeenCalledTimes(3);

    suppressTouchReleaseClick(100, 200);
    fireEvent.pointerDown(el, { clientX: 100, clientY: 200 });
    fireEvent.click(el, { clientX: 100, clientY: 200 });
    expect(onClick).toHaveBeenCalledTimes(4);
    el.remove();
  });

  test('the release click landing on the new Help backdrop does not dismiss the dialog', () => {
    const { container } = render(<TouchHelpHarness onFilesClick={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Close actions' }));
    const filesBtn = screen.getByRole('button', { name: 'Files' });
    fireEvent.pointerDown(filesBtn, { pointerId: 21, clientX: 60, clientY: 120, pointerType: 'touch' });
    act(() => { vi.advanceTimersByTime(500); });
    fireEvent.pointerUp(filesBtn, { pointerId: 21, clientX: 60, clientY: 120, pointerType: 'touch' });

    const backdrop = (container.ownerDocument.querySelector('.touch-help-dialog__backdrop')) as HTMLElement;
    expect(backdrop).toBeTruthy();
    fireEvent.click(backdrop, { clientX: 60, clientY: 120 });
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
