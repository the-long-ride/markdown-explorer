import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import {
  createHistoryState,
  getCurrentHistoryEntry,
  pushHistoryPath,
  pushLeafFromGraph,
  stepHistoryBack,
  stepHistoryForward,
  updateHistoryGraphState,
  updateHistoryViewMode,
} from '../../../ui/src/contexts/navigationHistoryModel';
import {
  getMindMapInsightsSnapshot,
  publishMindMapInsightsSnapshot,
  useMindMapInsightsSnapshot,
} from '../../../ui/src/mindmap/mindmapInsightsBridge';
import {
  attachDocumentTouchActionSheets,
  buildTabTouchSheet,
  buildTreeRowTouchSheet,
  createTouchRowHoldHandlers,
  isTouchWebActive,
} from '../../../ui/src/mobile/touchContextMenus';
import { OPEN_TOUCH_ACTION_SHEET_EVENT, type TouchActionSheetRequest } from '../../../ui/src/mobile/useTouchHoldHelp';
import { MobileShellOverlays } from '../../../ui/src/components/Mobile/MobileShellOverlays';
import { useMindMapNavigation } from '../../../ui/src/hooks/useMindMapNavigation';
import { useMobileShellIntegration } from '../../../ui/src/hooks/useMobileShellIntegration';
import { AppStateContext } from '../../../ui/src/contexts/AppStateContext';
import { NavigationProvider } from '../../../ui/src/contexts/NavigationContext';
import type { SavedGraphViewState } from '../../../ui/src/mindmap/types';
import type { WorkspaceInsightsSnapshot } from '../../../ui/src/insights';
import type { ReactNode } from 'react';

const SAMPLE_GRAPH_STATE: SavedGraphViewState = {
  layoutPreset: 'radial',
  camera: { x: 120, y: -45, zoom: 1.25 },
  filters: { linked: true, related: true, sibling: false },
  positions: { 'sec-1': { x: 400, y: 120 } },
  selectedNodeId: 'sec-1',
};

describe('navigationHistoryModel (ER-6 / ER-8)', () => {
  it('tracks page/graph viewMode, saved graphState, and leaf back-to-graph restoration', () => {
    const history = createHistoryState();
    expect(getCurrentHistoryEntry(history)).toBeNull();
    expect(updateHistoryViewMode(history, null, 'graph')).toBe(false);

    // Seed without prior push
    expect(updateHistoryViewMode(history, '/docs/overview.md', 'graph')).toBe(true);
    expect(updateHistoryViewMode(history, '/docs/overview.md', 'graph')).toBe(false);
    expect(getCurrentHistoryEntry(history)?.viewMode).toBe('graph');

    updateHistoryGraphState(history, '/docs/overview.md', SAMPLE_GRAPH_STATE);
    expect(getCurrentHistoryEntry(history)?.graphState).toEqual(SAMPLE_GRAPH_STATE);

    // Push leaf opened in page mode from Graph Cards
    pushLeafFromGraph(history, '/docs/overview.md', 'overview.md', SAMPLE_GRAPH_STATE, '/docs/api.md', false);
    const leafEntry = getCurrentHistoryEntry(history);
    expect(leafEntry?.fsPath).toBe('/docs/api.md');
    expect(leafEntry?.viewMode).toBe('page');
    expect(leafEntry?.openedFromGraph).toEqual({ filePath: '/docs/overview.md', label: 'overview.md' });

    // Simulated navigate effect pushing the same path while isNavigatingHistory is true
    expect(pushHistoryPath(history, '/docs/api.md')).toBe(false);
    expect(pushHistoryPath(history, '/docs/api.md')).toBe(false);

    // Back restores origin directly in graph view with saved camera/layout
    const backTarget = stepHistoryBack(history);
    expect(backTarget?.fsPath).toBe('/docs/overview.md');
    expect(backTarget?.viewMode).toBe('graph');
    expect(backTarget?.graphState).toEqual(SAMPLE_GRAPH_STATE);
    expect(stepHistoryBack(history)).toBeNull();

    // Forward returns to leaf page with openedFromGraph banner preserved
    const fwdTarget = stepHistoryForward(history);
    expect(fwdTarget?.fsPath).toBe('/docs/api.md');
    expect(fwdTarget?.openedFromGraph?.label).toBe('overview.md');
    expect(stepHistoryForward(history)).toBeNull();

    // Switching leaf to graph clears openedFromGraph
    expect(updateHistoryViewMode(history, '/docs/api.md', 'graph')).toBe(true);
    expect(getCurrentHistoryEntry(history)?.openedFromGraph).toBeUndefined();
  });

  it('handles pushing normal history, graph state seeding, and leaf opened directly as graph', () => {
    const history = createHistoryState();
    updateHistoryGraphState(history, null, SAMPLE_GRAPH_STATE);
    expect(getCurrentHistoryEntry(history)).toBeNull();

    updateHistoryGraphState(history, '/docs/root.md', SAMPLE_GRAPH_STATE);
    expect(getCurrentHistoryEntry(history)?.viewMode).toBe('graph');

    expect(pushHistoryPath(history, '/docs/second.md')).toBe(true);
    expect(getCurrentHistoryEntry(history)?.viewMode).toBe('page');

    const fresh = createHistoryState();
    pushLeafFromGraph(fresh, '/docs/a.md', 'a.md', SAMPLE_GRAPH_STATE, '/docs/b.md', true);
    expect(getCurrentHistoryEntry(fresh)?.viewMode).toBe('graph');
    expect(getCurrentHistoryEntry(fresh)?.openedFromGraph).toBeUndefined();
    expect(stepHistoryBack(fresh)?.fsPath).toBe('/docs/a.md');
  });
});

describe('mindmapInsightsBridge', () => {
  afterEach(() => {
    publishMindMapInsightsSnapshot(null);
  });

  it('publishes and subscribes to live WorkspaceInsightsSnapshot updates', () => {
    const { result } = renderHook(() => useMindMapInsightsSnapshot());
    expect(result.current).toBeNull();

    const fakeSnapshot = { scannedAt: 12345 } as unknown as WorkspaceInsightsSnapshot;
    act(() => {
      publishMindMapInsightsSnapshot(fakeSnapshot);
      publishMindMapInsightsSnapshot(fakeSnapshot);
    });
    expect(getMindMapInsightsSnapshot()).toBe(fakeSnapshot);
    expect(result.current).toBe(fakeSnapshot);

    act(() => publishMindMapInsightsSnapshot(null));
    expect(result.current).toBeNull();
  });
});

describe('touchContextMenus (ER-4)', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    vi.useRealTimers();
  });

  it('opens TouchActionSheet on 450ms hold-release for document links, media, tables, code, and headings, and cancels on move > 10px', () => {
    vi.useFakeTimers();
    const app = document.createElement('div');
    app.className = 'app app--mobile-web';
    const body = document.createElement('div');
    body.innerHTML = `
      <div class="mdn-section" data-expanded="true">
        <h2 id="intro">Introduction</h2>
        <p><a href="https://example.com/guide">Guide Link</a></p>
        <img src="diagram.png" alt="Architecture Diagram" />
        <div class="mdn-table-wrap">
          <button class="mdn-table-chart-btn" data-action="chart">Chart</button>
          <button class="mdn-table-reset-btn" data-action="reset-widths">Reset</button>
          <table class="mdn-table"><tr><th>Col</th></tr><tr><td>Val</td></tr></table>
        </div>
        <pre><code>const x = 1;</code></pre>
      </div>
    `;
    app.appendChild(body);
    document.body.appendChild(app);
    expect(isTouchWebActive()).toBe(true);

    const openedSheets: TouchActionSheetRequest[] = [];
    const onSheet = (event: Event) => openedSheets.push((event as CustomEvent<TouchActionSheetRequest>).detail);
    window.addEventListener(OPEN_TOUCH_ACTION_SHEET_EVENT, onSheet);

    const onInspectMedia = vi.fn();
    const onCopyText = vi.fn();
    const onBookmarkElement = vi.fn();
    const detach = attachDocumentTouchActionSheets({
      body,
      filePath: '/docs/guide.md',
      language: 'en',
      onInspectMedia,
      onCopyText,
      onBookmarkElement,
    });

    const holdAndRelease = (target: Element, moveDx = 0) => {
      const down = new Event('pointerdown', { bubbles: true }) as PointerEvent;
      Object.defineProperties(down, { pointerType: { value: 'touch' }, pointerId: { value: 1 }, clientX: { value: 50 }, clientY: { value: 50 } });
      target.dispatchEvent(down);
      vi.advanceTimersByTime(150);
      if (moveDx > 0) {
        const move = new Event('pointermove', { bubbles: true }) as PointerEvent;
        Object.defineProperties(move, { pointerType: { value: 'touch' }, pointerId: { value: 1 }, clientX: { value: 50 + moveDx }, clientY: { value: 50 } });
        target.dispatchEvent(move);
      }
      vi.advanceTimersByTime(350);
      const up = new Event('pointerup', { bubbles: true }) as PointerEvent;
      Object.defineProperties(up, { pointerType: { value: 'touch' }, pointerId: { value: 1 }, clientX: { value: 50 + moveDx }, clientY: { value: 50 } });
      target.dispatchEvent(up);
    };

    // Heading: cancelled by >10px slide
    const heading = body.querySelector('h2')!;
    holdAndRelease(heading, 18);
    expect(openedSheets).toHaveLength(0);

    // Heading: armed hold-release opens sheet with Copy / Bookmark / Toggle Section
    holdAndRelease(heading, 0);
    expect(openedSheets).toHaveLength(1);
    expect(openedSheets[0].helpId).toBe('doc-heading');
    expect(openedSheets[0].items.map((item) => item.id)).toEqual(['copy-heading-link', 'bookmark-heading', 'toggle-section']);
    openedSheets[0].items.forEach((item) => item.onSelect());
    expect(onCopyText).toHaveBeenCalledWith('#intro');
    expect(onBookmarkElement).toHaveBeenCalledWith(heading);
    expect(body.querySelector<HTMLElement>('.mdn-section')?.dataset.expanded).toBe('false');

    // Table: opens sheet with Copy Table and Open Chart (no extra column reset item)
    holdAndRelease(body.querySelector('td')!, 0);
    expect(openedSheets.at(-1)?.helpId).toBe('doc-table');
    expect(openedSheets.at(-1)?.items.map((item) => item.id)).toEqual(['copy-table', 'open-chart']);
    openedSheets.at(-1)?.items[0].onSelect();
    expect(onCopyText).toHaveBeenCalledWith('Col\nVal');

    // Link
    holdAndRelease(body.querySelector('a')!, 0);
    expect(openedSheets.at(-1)?.helpId).toBe('doc-link');
    openedSheets.at(-1)?.items.find((item) => item.id === 'copy-link')?.onSelect();

    // Image
    holdAndRelease(body.querySelector('img')!, 0);
    expect(openedSheets.at(-1)?.helpId).toBe('doc-image');
    openedSheets.at(-1)?.items.find((item) => item.id === 'inspect-media')?.onSelect();
    expect(onInspectMedia).toHaveBeenCalledTimes(1);

    // Code block uses doc-code helpId
    holdAndRelease(body.querySelector('code')!, 0);
    expect(openedSheets.at(-1)?.helpId).toBe('doc-code');
    openedSheets.at(-1)?.items[0].onSelect();
    expect(onCopyText).toHaveBeenCalledWith('const x = 1;');

    // Shared localized sheet builders for tabs and tree rows
    const tabSheet = buildTabTouchSheet({
      label: 'Spec.md',
      language: 'vi',
      closeLabel: 'Đóng',
      onSelect: vi.fn(),
      onOpenMenu: vi.fn(),
      onClose: vi.fn(),
    });
    expect(tabSheet.helpId).toBe('row-tab');
    expect(tabSheet.items[1].label).toBe('Thêm thao tác');

    const rowSheet = buildTreeRowTouchSheet({
      label: 'guide.md',
      language: 'fr',
      canMenu: true,
      onPrimary: vi.fn(),
      onOpenMenu: vi.fn(),
    });
    expect(rowSheet.helpId).toBe('row-file');
    expect(rowSheet.items[1].label).toBe('Plus d’actions');

    // Row hold handlers: mouse ignored, move cancels, armed release swallows click
    const row = document.createElement('div');
    const rowClick = vi.fn();
    row.addEventListener('click', rowClick);
    app.appendChild(row);
    const onOpenRow = vi.fn();
    const handlers = createTouchRowHoldHandlers(onOpenRow);
    handlers.onPointerDown({ pointerType: 'mouse', pointerId: 1, clientX: 20, clientY: 20, currentTarget: row } as unknown as React.PointerEvent<HTMLElement>);
    handlers.onPointerDown({ pointerType: 'touch', pointerId: 2, clientX: 20, clientY: 20, currentTarget: row } as unknown as React.PointerEvent<HTMLElement>);
    handlers.onPointerMove({ pointerType: 'touch', pointerId: 2, clientX: 45, clientY: 20, currentTarget: row } as unknown as React.PointerEvent<HTMLElement>);
    handlers.onPointerUp({ pointerType: 'touch', pointerId: 2, clientX: 45, clientY: 20, currentTarget: row } as unknown as React.PointerEvent<HTMLElement>);
    expect(onOpenRow).not.toHaveBeenCalled();

    handlers.onPointerDown({ pointerType: 'touch', pointerId: 3, clientX: 20, clientY: 20, currentTarget: row } as unknown as React.PointerEvent<HTMLElement>);
    vi.advanceTimersByTime(460);
    handlers.onPointerUp({ pointerType: 'touch', pointerId: 3, clientX: 20, clientY: 20, currentTarget: row } as unknown as React.PointerEvent<HTMLElement>);
    expect(onOpenRow).toHaveBeenCalledWith(row);
    row.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(rowClick).not.toHaveBeenCalled();
    handlers.onPointerCancel();

    // Math display + pointercancel path
    const math = document.createElement('div');
    math.className = 'katex-display';
    math.textContent = 'E = mc^2';
    body.appendChild(math);
    holdAndRelease(math, 0);
    expect(openedSheets.at(-1)?.helpId).toBe('doc-code');
    openedSheets.at(-1)?.items[0].onSelect();
    expect(onCopyText).toHaveBeenCalledWith('E = mc^2');

    detach();
    window.removeEventListener(OPEN_TOUCH_ACTION_SHEET_EVENT, onSheet);
  });
});

describe('MobileShellOverlays drawer backdrop', () => {
  it('renders backdrop when a slide-over drawer is open, forwards action sheet help, and returns null when not touch web', () => {
    const onCloseDrawers = vi.fn();
    const openHelpById = vi.fn();
    const noop = vi.fn();
    const fakeShell = {
      viewport: { mode: 'phone-web', isPhoneWeb: true, isTabletWeb: false, isTouchWeb: true, isKeyboardOpen: false, width: 390, height: 844 },
      rootClassNames: ' app--mobile-web app--has-thumb-dock',
      dockVisible: true,
      suppressPhoneTour: true,
      touchGuideOpen: false,
      dismissTouchGuide: noop,
      touchHoldHelp: {
        activeHelp: null,
        armedIndicator: { visible: false, x: 0, y: 0, label: '' },
        closeHelp: noop,
        tryHelpAction: noop,
        openHelpById,
      },
      actionSheetRequest: {
        title: 'Spec Heading',
        helpId: 'doc-heading',
        items: [{ id: 'copy', label: 'Copy', onSelect: noop }],
      },
      closeActionSheet: noop,
      swipeState: { direction: null, progress: 0, ready: false },
      activeDrawer: 'files' as const,
      effectiveDocumentMode: 'rendered' as const,
      canGraph: true,
      canEdit: true,
      canToc: true,
      mobileMoreOpen: false,
      closeMobileMore: noop,
      moreTabs: [],
      canInsights: false,
      onToggleDrawer: noop,
      onSelectDocumentMode: noop,
      onSelectMoreTab: noop,
      onNewMoreTab: noop,
      closeDrawers: onCloseDrawers,
    };

    const { container, rerender } = render(
      <MobileShellOverlays
        shell={fakeShell}
        language="en"
        isTabView={false}
        canGoBack={false}
        canGoForward={false}
        focusMode={false}
        isDark={false}
        showInsights={false}
        onBack={noop}
        onForward={noop}
        onRefresh={noop}
        onExpandAll={noop}
        onCollapseAll={noop}
        onCopyFile={noop}
        onToggleFocus={noop}
        onToggleInsights={noop}
        onOpenExport={noop}
        onToggleTheme={noop}
        onOpenSettings={noop}
        onOpenHome={noop}
        onCloseDrawers={onCloseDrawers}
      />,
    );

    const backdrop = container.querySelector('.mobile-drawer-backdrop') as HTMLElement;
    expect(backdrop).not.toBeNull();
    fireEvent.click(backdrop);
    expect(onCloseDrawers).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Help' }));
    expect(openHelpById).toHaveBeenCalledWith('doc-heading', 'Spec Heading');

    rerender(
      <MobileShellOverlays
        shell={{ ...fakeShell, viewport: { ...fakeShell.viewport, isTouchWeb: false } }}
        language="en"
        isTabView={false}
        canGoBack={false}
        canGoForward={false}
        focusMode={false}
        isDark={false}
        showInsights={false}
        onBack={noop}
        onForward={noop}
        onRefresh={noop}
        onExpandAll={noop}
        onCollapseAll={noop}
        onCopyFile={noop}
        onToggleFocus={noop}
        onToggleInsights={noop}
        onOpenExport={noop}
        onToggleTheme={noop}
        onOpenSettings={noop}
        onOpenHome={noop}
      />,
    );
    expect(container.firstChild).toBeNull();
  });
});

describe('useMindMapNavigation & useMobileShellIntegration', () => {
  afterEach(() => {
    window.localStorage.clear();
  });

  it('toggles Graph Cards mode, closes split view, and exits Graph Cards on edit mode change', () => {
    const closeSplitView = vi.fn();
    const setDocumentEditMode = vi.fn();
    const appCtx = {
      state: {
        currentFile: '/docs/spec.md',
        splitView: { enabled: true },
        documentSessions: { '/docs/spec.md': { mode: 'rendered', source: '# Spec', savedSource: '# Spec' } },
      },
      navigate: vi.fn(),
      closeSplitView,
      setDocumentEditMode,
    } as any;

    const wrapper = ({ children }: { children: ReactNode }) => (
      <AppStateContext.Provider value={appCtx}>
        <NavigationProvider>{children}</NavigationProvider>
      </AppStateContext.Provider>
    );

    const { result } = renderHook(() => useMindMapNavigation(), { wrapper });
    expect(result.current.isMarkdownFile).toBe(true);
    expect(result.current.viewMode).toBe('page');

    act(() => result.current.selectMindMapMode('graph'));
    expect(closeSplitView).toHaveBeenCalledTimes(1);
    expect(result.current.viewMode).toBe('graph');
    expect(result.current.effectiveDocumentMode).toBe('graph');

    act(() => result.current.selectDocumentEditMode('/docs/spec.md', 'inline-edit'));
    expect(result.current.viewMode).toBe('page');
    expect(setDocumentEditMode).toHaveBeenCalledWith('/docs/spec.md', 'inline-edit');

    act(() => result.current.selectMindMapMode('page'));
    expect(result.current.viewMode).toBe('page');

    // Non-markdown file ignores graph switch and works without NavigationProvider
    const nonMdCtx = { state: { currentFile: '/docs/data.csv', documentSessions: {} }, navigate: vi.fn() } as any;
    const { result: nonMd } = renderHook(() => useMindMapNavigation(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <AppStateContext.Provider value={nonMdCtx}>{children}</AppStateContext.Provider>
      ),
    });
    expect(nonMd.current.isMarkdownFile).toBe(false);
    act(() => nonMd.current.selectMindMapMode('graph'));
    expect(nonMd.current.viewMode).toBe('page');
  });

  it('coordinates phone web drawers, touch guide modal, mode switching, and more sheet tabs', () => {
    Object.defineProperty(window, 'innerWidth', { value: 390, configurable: true });
    Object.defineProperty(window, 'innerHeight', { value: 844, configurable: true });
    Object.defineProperty(navigator, 'maxTouchPoints', { value: 5, configurable: true });
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('pointer: coarse'),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));

    const dispatch = vi.fn();
    const toggleSidebar = vi.fn();
    const toggleToc = vi.fn();
    const activateContentTab = vi.fn();
    const setDocumentEditMode = vi.fn();
    const activateTab = vi.fn();
    const createNewWorkspaceTab = vi.fn();

    const appCtx = {
      state: {
        appRuntime: 'web',
        workspaceName: 'Demo',
        workspacePath: '/demo',
        currentFile: '/demo/readme.md',
        sidebarCollapsed: false,
        tocCollapsed: false,
        sidebarActiveTab: 'files',
        focusMode: false,
        toc: [{ id: 'intro', text: 'Intro', level: 2 }],
        contentTabs: [{ filePath: '/demo/readme.md', fileName: 'readme.md', title: 'Readme' }],
        activeContentTabPath: '/demo/readme.md',
        documentSessions: { '/demo/readme.md': { mode: 'rendered', source: '# Readme', savedSource: '# Readme' } },
        settings: { language: 'en', showTitle: true, markdownEditingEnabled: true, insightsEnabled: false },
      },
      dispatch,
      navigate: vi.fn(),
      toggleSidebar,
      toggleToc,
      activateContentTab,
      closeSplitView: vi.fn(),
      setDocumentEditMode,
    } as any;

    const wrapper = ({ children }: { children: ReactNode }) => (
      <AppStateContext.Provider value={appCtx}>
        <NavigationProvider>{children}</NavigationProvider>
      </AppStateContext.Provider>
    );

    const scrollRef = { current: document.createElement('div') };
    const { result } = renderHook(
      () => useMobileShellIntegration({
        scrollRef,
        isTabView: false,
        tabs: [{ id: 't1', kind: 'workspace', workspaceName: 'Demo' } as any],
        activeTabId: 't1',
        activateTab,
        createNewWorkspaceTab,
        back: vi.fn(),
        forward: vi.fn(),
        canGoBack: true,
        canGoForward: false,
        hasModalOpen: false,
      }),
      { wrapper },
    );

    expect(result.current.viewport.isPhoneWeb).toBe(true);
    expect(result.current.touchGuideOpen).toBe(true);
    expect(result.current.dockVisible).toBe(true);

    act(() => result.current.dismissTouchGuide());
    expect(result.current.touchGuideOpen).toBe(false);

    act(() => result.current.onToggleDrawer('mode'));
    expect(result.current.activeDrawer).toBe('mode');
    act(() => result.current.onToggleDrawer('more'));
    expect(result.current.activeDrawer).toBe('more');
    act(() => result.current.closeMobileMore());
    act(() => result.current.onToggleDrawer('toc'));
    expect(toggleToc).toHaveBeenCalled();
    act(() => result.current.onToggleDrawer('search'));
    expect(dispatch).toHaveBeenCalledWith({ type: 'SET_SIDEBAR_ACTIVE_TAB', tab: 'search' });
    act(() => result.current.onToggleDrawer('files'));
    expect(toggleSidebar).toHaveBeenCalled();

    act(() => result.current.onSelectDocumentMode('graph'));
    expect(result.current.effectiveDocumentMode).toBe('graph');
    act(() => result.current.onSelectDocumentMode('inline-edit'));
    expect(setDocumentEditMode).toHaveBeenCalledWith('/demo/readme.md', 'inline-edit');

    act(() => result.current.onSelectMoreTab('/demo/readme.md'));
    expect(activateContentTab).toHaveBeenCalledWith('/demo/readme.md');
    act(() => result.current.onNewMoreTab());
    act(() => result.current.closeDrawers());

    // Action sheet event + heartbeat
    act(() => {
      window.dispatchEvent(new CustomEvent(OPEN_TOUCH_ACTION_SHEET_EVENT, {
        detail: { title: 'Row', helpId: 'row-file', items: [{ id: 'a', label: 'A', onSelect: vi.fn() }] },
      }));
    });
    expect(result.current.actionSheetRequest?.title).toBe('Row');
    act(() => result.current.closeActionSheet());
    expect(result.current.actionSheetRequest).toBeNull();
    act(() => {
      window.dispatchEvent(new Event('pointerdown'));
      document.dispatchEvent(new Event('visibilitychange'));
    });

    // Multi-workspace tab mode branches
    const { result: tabResult } = renderHook(
      () => useMobileShellIntegration({
        scrollRef,
        isTabView: true,
        tabs: [
          { id: 'home', kind: 'home' } as any,
          { id: 'ws-1', kind: 'workspace', workspaceName: 'Alpha' } as any,
        ],
        activeTabId: 'ws-1',
        activateTab,
        createNewWorkspaceTab,
        back: vi.fn(),
        forward: vi.fn(),
        canGoBack: false,
        canGoForward: false,
        hasModalOpen: false,
      }),
      { wrapper },
    );
    expect(tabResult.current.moreTabs).toHaveLength(1);
    act(() => tabResult.current.onSelectMoreTab('ws-1'));
    expect(activateTab).toHaveBeenCalledWith('ws-1');
    act(() => tabResult.current.onNewMoreTab());
    expect(createNewWorkspaceTab).toHaveBeenCalledTimes(1);

    // Non-touch desktop runtime clears action sheets and keeps dock hidden
    const desktopCtx = {
      ...appCtx,
      state: { ...appCtx.state, appRuntime: 'desktop', currentFile: '/demo/other.md', sidebarCollapsed: true, tocCollapsed: true },
    };
    const { result: desktopShell } = renderHook(
      () => useMobileShellIntegration({
        scrollRef, isTabView: false, tabs: [], activeTabId: 't1',
        activateTab, createNewWorkspaceTab, back: vi.fn(), forward: vi.fn(),
        canGoBack: false, canGoForward: false, hasModalOpen: false,
      }),
      {
        wrapper: ({ children }: { children: ReactNode }) => (
          <AppStateContext.Provider value={desktopCtx}>
            <NavigationProvider>{children}</NavigationProvider>
          </AppStateContext.Provider>
        ),
      },
    );
    expect(desktopShell.current.viewport.isTouchWeb).toBe(false);
    expect(desktopShell.current.dockVisible).toBe(false);
    expect(desktopShell.current.activeDrawer).toBeNull();
  });
});
