import { useCallback, useEffect } from "react";
import { SIDEBAR_WIDTH_STORAGE_KEY, TOC_WIDTH_STORAGE_KEY } from './constants/storage';
import { useDirtyDocumentsGuard } from "./hooks/useDirtyDocumentsGuard";
import { useKeyboard } from "./hooks/useKeyboard";
import { useResize } from "./hooks/useResize";
import { requestShellLocation, supportsShellLocation } from "./desktop/shellLocation";
import { collapseAll as collapseAllHeadingSections, expandAll as expandAllHeadingSections } from './dom/globalHandlers';
import { WORKSPACE_INSIGHTS_TOGGLE_EVENT } from './components/shared/ToolbarActionMenu';
import { requestDismissWorkspaceTour } from './components/Tour/tourEvents';
import { useRepositorySnapshot } from './contexts/RepositorySnapshotContext';
import { supportsWorkspaceInsights } from './insights/runtimeCapabilities';

interface AppLayoutEffectsArgs {
  state: any;
  bridge: any;
  dispatch: (action: any) => void;
  termsAccepted: boolean;
  touchGuideOpen?: boolean;
  themeOnboardingComplete: boolean;
  updatePromptOpen?: boolean;
  setSidebarCursorMode: (value: boolean) => void;
  sidebarCursorMode: boolean;
  searchOpen: boolean;
  findOpen: boolean;
  settingsOpen: boolean;
  modalOpen: boolean;
  toggleSidebar: () => void;
  isTabView: boolean;
  createNewWorkspaceTab: () => void;
  setWorkspaceSelectionConfirmOpen: (value: boolean) => void;
  openSidebarSearch: () => void;
  openSearch: (scope?: any) => void;
  closeSearch: () => void;
  canUseCrossTabSearch?: boolean;
  openFind: () => void;
  closeFind: () => void;
  setSettingsOpen: (value: boolean) => void;
  activateTab: (tabId: string) => void;
  searchScope: any;
  toggleToc: () => void;
  toggleFocusMode: () => void;
  toggleDesktopViewMode: () => void;
  activeHtmlDocument: boolean;
  onToggleActiveHtmlDocumentPreview: () => void;
  toggleFullscreen: () => void;
}

export function useAppLayoutEffects({
  state,
  bridge,
  dispatch,
  termsAccepted,
  touchGuideOpen = false,
  themeOnboardingComplete,
  updatePromptOpen = false,
  setSidebarCursorMode,
  sidebarCursorMode,
  searchOpen,
  findOpen,
  settingsOpen,
  modalOpen,
  toggleSidebar,
  isTabView,
  createNewWorkspaceTab,
  setWorkspaceSelectionConfirmOpen,
  openSidebarSearch,
  openSearch,
  closeSearch,
  canUseCrossTabSearch = false,
  openFind,
  closeFind,
  setSettingsOpen,
  activateTab,
  searchScope,
  toggleToc,
  toggleFocusMode,
  toggleDesktopViewMode,
  activeHtmlDocument,
  onToggleActiveHtmlDocumentPreview,
  toggleFullscreen,
}: AppLayoutEffectsArgs) {
  const themeOnboardingOpen = termsAccepted && !touchGuideOpen && !themeOnboardingComplete && !updatePromptOpen;

  const closeSidebarCursorMode = useCallback(() => {
    setSidebarCursorMode(false);
  }, []);

  const toggleSidebarCursorMode = useCallback(() => {
    if (
      !state.workspaceName ||
      searchOpen ||
      findOpen ||
      settingsOpen ||
      modalOpen ||
      !termsAccepted ||
      themeOnboardingOpen
    ) {
      return;
    }
    if (sidebarCursorMode) {
      setSidebarCursorMode(false);
      return;
    }
    if (state.sidebarCollapsed) {
      toggleSidebar();
    }
    setSidebarCursorMode(true);
  }, [
    findOpen,
    modalOpen,
    searchOpen,
    settingsOpen,
    sidebarCursorMode,
    state.sidebarCollapsed,
    state.workspaceName,
    termsAccepted,
    themeOnboardingOpen,
    toggleSidebar,
  ]);

  useEffect(() => {
    if (
      !state.workspaceName ||
      state.sidebarCollapsed ||
      searchOpen ||
      findOpen ||
      settingsOpen ||
      modalOpen ||
      !termsAccepted ||
      themeOnboardingOpen
    ) {
      setSidebarCursorMode(false);
    }
  }, [
    findOpen,
    modalOpen,
    searchOpen,
    settingsOpen,
    state.sidebarCollapsed,
    state.workspaceName,
    termsAccepted,
    themeOnboardingOpen,
  ]);

  // Initialize sidebar width from localStorage
  useEffect(() => {
    const stored = localStorage.getItem(SIDEBAR_WIDTH_STORAGE_KEY);
    if (stored) {
      document.documentElement.style.setProperty('--sidebar-width', `${stored}px`);
    }
  }, []);

  // Initialize TOC width from localStorage
  useEffect(() => {
    const stored = localStorage.getItem(TOC_WIDTH_STORAGE_KEY);
    if (stored) {
      document.documentElement.style.setProperty('--toc-width', `${stored}px`);
    }
  }, []);

  // Sidebar resize handle
  useResize('sidebarResize', 'sidebar', state.workspaceName, {
    min: 290,
    max: 800,
    mode: 'synchronized',
    freezeContentId: 'sidebarTree',
  });

  const snapshotContext = useRepositorySnapshot();
  const effectiveTocLength = snapshotContext?.repositoryView?.mode === 'revision'
    ? (snapshotContext.activeToc?.length ?? 0)
    : state.toc.length;

  // Table of contents resize handle
  useResize('tocResize', 'tocPanel', `${state.workspaceName}:${effectiveTocLength}`, {
    min: 180,
    max: 360,
    cssVar: '--toc-width',
    storageKey: TOC_WIDTH_STORAGE_KEY,
    direction: 'rtl',
  });

  // Expand / Collapse all sections
  const expandAll = useCallback(() => {
    expandAllHeadingSections();
  }, []);

  const collapseAll = useCallback(() => {
    collapseAllHeadingSections();
  }, []);

  const guardWorkspaceLeave = useDirtyDocumentsGuard();
  // Every "back to workspace selection" entry point (shortcut, confirm modal,
  // user manual) lands here, so the unsaved-changes prompt lives in one place.
  const closeWorkspaceToSelection = useCallback(() => {
    guardWorkspaceLeave(() => {
      requestDismissWorkspaceTour();
      dispatch({
        type: 'READY_ACK',
        fileList: [],
        tree: null,
        theme: state.theme,
        themeStyle: state.themeStyle,
        defaultExpanded: state.defaultExpanded,
        workspaceName: '',
        workspacePath: undefined,
        recentWorkspaces: state.recentWorkspaces,
      });
      bridge.postMessage({ command: 'closeWorkspace' });
    });
  }, [bridge, dispatch, guardWorkspaceLeave, state.defaultExpanded, state.recentWorkspaces, state.theme, state.themeStyle]);

  const requestWorkspaceSelection = useCallback(() => {
    if (isTabView) {
      createNewWorkspaceTab();
      return;
    }
    if (!isTabView && state.workspaceName) {
      setWorkspaceSelectionConfirmOpen(true);
      return;
    }
    closeWorkspaceToSelection();
  }, [closeWorkspaceToSelection, createNewWorkspaceTab, isTabView, state.workspaceName]);

  const openSidebarFiles = useCallback(() => {
    if (state.sidebarCollapsed) toggleSidebar();
    dispatch({ type: 'SET_SIDEBAR_ACTIVE_TAB', tab: 'files' });
  }, [dispatch, state.sidebarCollapsed, toggleSidebar]);

  const openSidebarBookmarks = useCallback(() => {
    if (!state.settings.bookmarksEnabled) {
      setSettingsOpen(true);
      window.setTimeout(() => window.dispatchEvent(new CustomEvent('focus-bookmark-setting')), 80);
      return;
    }
    if (state.sidebarCollapsed) toggleSidebar();
    dispatch({ type: 'SET_SIDEBAR_ACTIVE_TAB', tab: 'bookmarks' });
  }, [dispatch, setSettingsOpen, state.settings.bookmarksEnabled, state.sidebarCollapsed, toggleSidebar]);

  const copyCurrentFileContent = useCallback((button?: HTMLElement | null) => {
    if (state.currentFile && state.markdownSource !== null) {
      bridge.copyToClipboard(state.markdownSource);
      (window as any).UI?.markCopyButtonCopied?.(button);
      return;
    }

    if (!state.currentFile) {
      (window as any).UI?.copyDocument?.(button);
    }
  }, [bridge, state.currentFile, state.markdownSource]);

  const toggleWorkspaceInsights = useCallback(() => {
    if (!supportsWorkspaceInsights(state.appRuntime) || !state.settings.insightsEnabled) return;
    window.dispatchEvent(new CustomEvent(WORKSPACE_INSIGHTS_TOGGLE_EVENT));
  }, [state.appRuntime, state.settings.insightsEnabled]);

  // Keyboard shortcuts
  useKeyboard({
    onSearchOpen: openSidebarSearch,
    onCrossTabSearchOpen: canUseCrossTabSearch ? () => openSearch('all-tabs') : undefined,
    onSearchClose: closeSearch,
    onFindOpen: openFind,
    onFindClose: closeFind,
    onSettingsOpen: () => setSettingsOpen(true),
    onSettingsClose: () => setSettingsOpen(false),
    onWelcome: isTabView ? () => activateTab('home') : undefined,
    onExpandAll: expandAll,
    onCollapseAll: collapseAll,
    onSidebarCursorModeToggle: toggleSidebarCursorMode,
    onSidebarCursorModeClose: closeSidebarCursorMode,
    isSearchOpen: searchOpen,
    isFindOpen: findOpen,
    activeSearchScope: searchScope,
    isSidebarCursorMode: sidebarCursorMode,
    isSettingsOpen: settingsOpen,
    isModalOpen: modalOpen,
    isTermsOpen: !termsAccepted || themeOnboardingOpen,
    onToggleToc: toggleToc,
    onToggleWorkspaceInsights: supportsWorkspaceInsights(state.appRuntime) && state.settings.insightsEnabled ? toggleWorkspaceInsights : undefined,
    onLocateFile: () => {
      window.dispatchEvent(new CustomEvent('locate-active-file'));
    },
    onFilesOpen: openSidebarFiles,
    onBookmarksOpen: openSidebarBookmarks,
    onOpenCurrentDocumentLocation: supportsShellLocation(state.appRuntime) && state.currentFile
      ? () => requestShellLocation(bridge, state.currentFile, 'open-parent-directory')
      : undefined,
    onToggleFocusMode: toggleFocusMode,
    onToggleDesktopViewMode: toggleDesktopViewMode,
    activeHtmlDocument,
    onToggleActiveHtmlDocumentPreview,
    onToggleFullscreen: toggleFullscreen,
    onWorkspaceSelection: requestWorkspaceSelection,
  });

  return {
    themeOnboardingOpen,
    closeWorkspaceToSelection,
    closeSidebarCursorMode,
    toggleSidebarCursorMode,
    expandAll,
    collapseAll,
    requestWorkspaceSelection,
    openSidebarBookmarks,
    copyCurrentFileContent,
  };
}
