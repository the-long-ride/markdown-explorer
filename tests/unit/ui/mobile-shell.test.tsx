import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { MobileThumbDock } from '../../../ui/src/components/Mobile/MobileThumbDock';
import { MobileMoreSheet } from '../../../ui/src/components/Mobile/MobileMoreSheet';

describe('MobileThumbDock', () => {
  test('hides when visible=false and renders 5 help-tagged slots + mode popover when visible', () => {
    const onToggleDrawer = vi.fn();
    const onSelectDocumentMode = vi.fn();
    const { rerender } = render(
      <MobileThumbDock
        visible={false}
        activeDrawer={null}
        documentViewMode="rendered"
        canGraph={true}
        canEdit={true}
        canToc={true}
        language="en"
        onToggleDrawer={onToggleDrawer}
        onSelectDocumentMode={onSelectDocumentMode}
      />,
    );
    expect(screen.queryByRole('navigation')).toBeNull();

    rerender(
      <MobileThumbDock
        visible={true}
        activeDrawer="mode"
        documentViewMode="rendered"
        canGraph={true}
        canEdit={true}
        canToc={true}
        language="en"
        onToggleDrawer={onToggleDrawer}
        onSelectDocumentMode={onSelectDocumentMode}
      />,
    );

    const dockButtons = screen.getByRole('navigation').querySelectorAll('button');
    expect(dockButtons).toHaveLength(5);
    for (const btn of dockButtons) {
      expect(btn.getAttribute('data-help-id')).toBeTruthy();
    }

    fireEvent.click(screen.getByRole('button', { name: 'Files' }));
    expect(onToggleDrawer).toHaveBeenCalledWith('files');

    const modeMenu = screen.getByRole('menu');
    expect(modeMenu).toHaveTextContent('Rendered');
    expect(modeMenu).toHaveTextContent('Inline Edit');
    expect(modeMenu).toHaveTextContent('Plain Source');
    expect(modeMenu).toHaveTextContent('Graph Cards');

    fireEvent.click(screen.getByRole('menuitem', { name: 'Graph Cards' }));
    expect(onSelectDocumentMode).toHaveBeenCalledWith('graph');

    // Escape & outside pointerdown close mode popover; other slots toggle drawers
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onToggleDrawer).toHaveBeenCalledWith('mode');
    fireEvent.pointerDown(document.body);
    expect(onToggleDrawer).toHaveBeenCalledWith('mode');

    fireEvent.click(screen.getByRole('button', { name: 'Search' }));
    fireEvent.click(screen.getByRole('button', { name: 'TOC' }));
    fireEvent.click(screen.getByRole('button', { name: 'More' }));
    expect(onToggleDrawer).toHaveBeenCalledWith('search');
    expect(onToggleDrawer).toHaveBeenCalledWith('toc');
    expect(onToggleDrawer).toHaveBeenCalledWith('more');

    // Mode label reflects inline-edit / plain / graph and disables edit/graph/toc cleanly
    rerender(
      <MobileThumbDock
        visible={true}
        activeDrawer="mode"
        documentViewMode="inline-edit"
        canGraph={false}
        canEdit={false}
        canToc={false}
        language="en"
        onToggleDrawer={onToggleDrawer}
        onSelectDocumentMode={onSelectDocumentMode}
      />,
    );
    expect(screen.getByRole('button', { name: 'TOC' })).toBeDisabled();
    expect(screen.getByRole('menuitem', { name: 'Inline Edit' })).toBeDisabled();
    expect(screen.getByRole('menuitem', { name: 'Graph Cards' })).toBeDisabled();

    rerender(<MobileThumbDock visible activeDrawer="mode" documentViewMode="rendered" canGraph={false} graphCardsEnabled={false} canEdit={false} canToc={false} onToggleDrawer={onToggleDrawer} onSelectDocumentMode={onSelectDocumentMode} />);
    expect(screen.queryByRole('menuitem', { name: 'Graph Cards' })).not.toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Rendered' })).toBeEnabled();

    // Cover plain & graph mode labels and other activeDrawer states
    for (const mode of ['plain', 'graph'] as const) {
      rerender(
        <MobileThumbDock
          visible={true}
          activeDrawer={mode === 'plain' ? 'files' : 'toc'}
          documentViewMode={mode}
          canGraph={true}
          canEdit={true}
          canToc={true}
          language="en"
          onToggleDrawer={onToggleDrawer}
          onSelectDocumentMode={onSelectDocumentMode}
        />,
      );
      expect(screen.getByRole('navigation')).toBeInTheDocument();
    }
  });
});

describe('MobileMoreSheet', () => {
  function renderSheet(isTabView: boolean) {
    const props = {
      open: true,
      language: 'en',
      isTabView,
      tabs: [
        { id: 't1', label: 'README.md', active: true },
        { id: 't2', label: 'guide.md', active: false },
      ],
      canGoBack: true,
      canGoForward: false,
      focusMode: false,
      isDark: true,
      showInsights: true,
      canInsights: true,
      onClose: vi.fn(),
      onSelectTab: vi.fn(),
      onNewTab: vi.fn(),
      onBack: vi.fn(),
      onForward: vi.fn(),
      onRefresh: vi.fn(),
      onExpandAll: vi.fn(),
      onCollapseAll: vi.fn(),
      onCopyFile: vi.fn(),
      onToggleFocus: vi.fn(),
      onToggleInsights: vi.fn(),
      onOpenExport: vi.fn(),
      onToggleTheme: vi.fn(),
      onOpenSettings: vi.fn(),
      onOpenHome: vi.fn(),
    };
    const view = render(<MobileMoreSheet {...props} />);
    return { ...view, props };
  }

  test('renders Document Tabs in focus mode and Workspace Tabs + New Tab in tabs mode with data-help-id', () => {
    const { unmount } = renderSheet(false);
    expect(screen.getByText('Document Tabs')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /New Tab/i })).toBeNull();
    unmount();

    const { props } = renderSheet(true);
    expect(screen.getByText('Workspace Tabs')).toBeInTheDocument();
    const newTabBtn = screen.getByRole('button', { name: /New Tab/i });
    fireEvent.click(newTabBtn);
    expect(props.onNewTab).toHaveBeenCalledTimes(1);

    for (const label of [
      'Back', 'Forward', 'Refresh', 'Collapse All', 'Expand All', 'Copy Markdown',
      'Focus Mode', 'Workspace Insights', 'Export Center', 'Light Mode', 'Settings', 'Home',
      'Mode Test', 'Download', 'Features', 'GitHub', 'Privacy', 'Terms',
    ]) {
      const btn = screen.getByRole('button', { name: new RegExp(label, 'i') });
      expect(btn.getAttribute('data-help-id')).toBeTruthy();
    }

    expect(screen.getByRole('button', { name: 'Forward' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(props.onBack).toHaveBeenCalledTimes(1);
    expect(props.onClose).toHaveBeenCalled();

    // Verify all other actions, tab click, web links, Escape, and backdrop close
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    fireEvent.click(screen.getByRole('button', { name: 'guide.md' }));
    expect(props.onSelectTab).toHaveBeenCalledWith('t2');
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    expect(props.onRefresh).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Collapse All' }));
    expect(props.onCollapseAll).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Expand All' }));
    expect(props.onExpandAll).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Copy Markdown' }));
    expect(props.onCopyFile).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Focus Mode' }));
    expect(props.onToggleFocus).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Workspace Insights' }));
    expect(props.onToggleInsights).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Export Center' }));
    expect(props.onOpenExport).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Light Mode' }));
    expect(props.onToggleTheme).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    expect(props.onOpenSettings).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Home' }));
    expect(props.onOpenHome).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: /GitHub/i }));
    expect(openSpy).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(document, { key: 'Enter' });
    fireEvent.keyDown(document, { key: 'Escape' });
    fireEvent.click(document.querySelector('.mobile-more-sheet__backdrop')!);
    expect(props.onClose.mock.calls.length).toBeGreaterThanOrEqual(14);
  });

  test('covers Forward, Dark Mode, Exit Focus, hidden Insights, and web link navigations', () => {
    const origLocation = window.location;
    const mockLocation = {
      ...origLocation,
      search: '?mode=test',
      pathname: '/app/',
      href: '',
    };
    Object.defineProperty(window, 'location', {
      configurable: true,
      writable: true,
      value: mockLocation,
    });
    const onForward = vi.fn();
    const onClose = vi.fn();
    try {
      render(
        <MobileMoreSheet
          open={true}
          isTabView={false}
          tabs={[{ id: 't1', label: 'doc.md', active: false }]}
          canGoBack={false}
          canGoForward={true}
          focusMode={true}
          isDark={false}
          showInsights={false}
          canInsights={false}
          onClose={onClose}
          onSelectTab={vi.fn()}
          onNewTab={vi.fn()}
          onBack={vi.fn()}
          onForward={onForward}
          onRefresh={vi.fn()}
          onExpandAll={vi.fn()}
          onCollapseAll={vi.fn()}
          onCopyFile={vi.fn()}
          onToggleFocus={vi.fn()}
          onToggleInsights={vi.fn()}
          onOpenExport={vi.fn()}
          onToggleTheme={vi.fn()}
          onOpenSettings={vi.fn()}
          onOpenHome={vi.fn()}
        />,
      );
      expect(screen.queryByRole('button', { name: /Workspace Insights/i })).toBeNull();
      expect(screen.getByRole('button', { name: 'Dark Mode' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Exit Focus' })).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Forward' }));
      expect(onForward).toHaveBeenCalledTimes(1);

      fireEvent.click(screen.getByRole('button', { name: 'Web App Mode' }));
      expect(mockLocation.href).toBe('?mode=web');
      fireEvent.click(screen.getByRole('button', { name: 'Download' }));
      expect(mockLocation.href).toBe('../landing.html#download');
      fireEvent.click(screen.getByRole('button', { name: 'Features' }));
      expect(mockLocation.href).toBe('../features/');
      fireEvent.click(screen.getByRole('button', { name: 'Privacy' }));
      expect(mockLocation.href).toBe('../privacy.html');
      fireEvent.click(screen.getByRole('button', { name: 'Terms' }));
      expect(mockLocation.href).toBe('../terms.html');
    } finally {
      Object.defineProperty(window, 'location', {
        configurable: true,
        writable: true,
        value: origLocation,
      });
    }
  });

  test('renders nothing when closed', () => {
    render(
      <MobileMoreSheet
        open={false}
        isTabView={false}
        tabs={[]}
        canGoBack={false}
        canGoForward={false}
        focusMode={true}
        isDark={false}
        showInsights={false}
        canInsights={false}
        onClose={vi.fn()}
        onSelectTab={vi.fn()}
        onNewTab={vi.fn()}
        onBack={vi.fn()}
        onForward={vi.fn()}
        onRefresh={vi.fn()}
        onExpandAll={vi.fn()}
        onCollapseAll={vi.fn()}
        onCopyFile={vi.fn()}
        onToggleFocus={vi.fn()}
        onToggleInsights={vi.fn()}
        onOpenExport={vi.fn()}
        onToggleTheme={vi.fn()}
        onOpenSettings={vi.fn()}
        onOpenHome={vi.fn()}
      />,
    );
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
