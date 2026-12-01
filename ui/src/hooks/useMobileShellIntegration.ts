import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { useAppState } from '../contexts/AppStateContext';
import { getTranslations } from '../contexts/translations';
import { isMarkdownEditingAvailable } from '../editor/editingFeature';
import { supportsWorkspaceInsights } from '../insights/runtimeCapabilities';
import type { DesktopTab } from '../desktop/types';
import { getTabLabel } from '../desktop/desktopTabs';
import { useMobileWebViewport } from '../mobile/viewportMode';
import {
  recordTouchGuideSeen,
  shouldShowTouchGuide,
  touchActivityHeartbeat,
} from '../mobile/touchGuideStorage';
import { useSwipeHistoryNavigation } from '../mobile/swipeNavigation';
import {
  OPEN_TOUCH_ACTION_SHEET_EVENT,
  useTouchHoldHelp,
  type TouchActionSheetRequest,
} from '../mobile/useTouchHoldHelp';
import type { MobileDocumentViewMode, MobileDrawerTarget } from '../components/Mobile/MobileThumbDock';
import type { MobileMoreTabItem } from '../components/Mobile/MobileMoreSheet';
import { useMindMapNavigation } from './useMindMapNavigation';

const HEARTBEAT_THROTTLE_MS = 15_000;

export interface MobileShellIntegrationArgs {
  scrollRef: RefObject<HTMLDivElement | null>;
  isTabView: boolean;
  tabs: DesktopTab[];
  activeTabId: string;
  activateTab: (tabId: string) => void;
  createNewWorkspaceTab: () => void;
  back: () => void;
  forward: () => void;
  canGoBack: boolean;
  canGoForward: boolean;
  hasModalOpen: boolean;
  closeTab?: (id: string) => void;
}

export function useMobileShellIntegration({
  scrollRef,
  isTabView,
  tabs,
  activeTabId,
  activateTab,
  createNewWorkspaceTab,
  back,
  forward,
  canGoBack,
  canGoForward,
  hasModalOpen,
  closeTab,
}: MobileShellIntegrationArgs) {
  const {
    state,
    dispatch,
    toggleSidebar,
    toggleToc,
    activateContentTab,
    closeContentTab,
  } = useAppState();
  const currentLang = state.settings.language || 'en';
  const viewport = useMobileWebViewport(state.appRuntime);
  const {
    isMarkdownFile,
    activeSession,
    effectiveDocumentMode,
    selectMindMapMode,
    selectDocumentEditMode,
  } = useMindMapNavigation();

  const [touchGuideOpen, setTouchGuideOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [mobileModeOpen, setMobileModeOpen] = useState(false);
  const [actionSheetRequest, setActionSheetRequest] = useState<TouchActionSheetRequest | null>(null);
  const touchGuideEvaluatedRef = useRef(false);
  const drawersInitializedRef = useRef(false);
  const lastFileRef = useRef<string | null>(state.currentFile);

  // Evaluate TouchGuideModal ONCE before writing lastActiveAt heartbeat
  useEffect(() => {
    if (!viewport.isTouchWeb || touchGuideEvaluatedRef.current) return;
    touchGuideEvaluatedRef.current = true;
    try {
      if (shouldShowTouchGuide(window.localStorage)) {
        setTouchGuideOpen(true);
      } else {
        touchActivityHeartbeat(window.localStorage);
      }
    } catch {
      // Ignore storage access errors in private browsing
    }
  }, [viewport.isTouchWeb]);

  const dismissTouchGuide = useCallback(() => {
    try {
      recordTouchGuideSeen(window.localStorage);
    } catch {
      // Ignore storage errors
    }
    setTouchGuideOpen(false);
  }, []);

  // Cross-tab localStorage activity heartbeat while touch web is active
  useEffect(() => {
    if (!viewport.isTouchWeb || touchGuideOpen || typeof window === 'undefined') return;
    let lastBeat = 0;
    const pulse = () => {
      const now = Date.now();
      if (now - lastBeat < HEARTBEAT_THROTTLE_MS) return;
      lastBeat = now;
      try {
        touchActivityHeartbeat(window.localStorage, now);
      } catch {
        // Ignore storage errors
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') pulse();
    };
    window.addEventListener('pointerdown', pulse, { passive: true });
    window.addEventListener('scroll', pulse, { passive: true, capture: true });
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pointerdown', pulse);
      window.removeEventListener('scroll', pulse, true);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [viewport.isTouchWeb, touchGuideOpen]);

  // Collapse drawers on initial touch Web entry so document starts full-width
  useEffect(() => {
    if (!viewport.isTouchWeb || drawersInitializedRef.current) return;
    drawersInitializedRef.current = true;
    if (!state.sidebarCollapsed) dispatch({ type: 'SET_SIDEBAR_COLLAPSED', collapsed: true });
    if (!state.tocCollapsed) toggleToc();
  }, [dispatch, state.sidebarCollapsed, state.tocCollapsed, toggleToc, viewport.isTouchWeb]);

  // Auto-close slide-over sidebar drawer after selecting a file on touch Web
  useEffect(() => {
    if (!viewport.isTouchWeb) {
      lastFileRef.current = state.currentFile;
      return;
    }
    if (state.currentFile && state.currentFile !== lastFileRef.current && !state.sidebarCollapsed) {
      dispatch({ type: 'SET_SIDEBAR_COLLAPSED', collapsed: true });
    }
    lastFileRef.current = state.currentFile;
  }, [dispatch, state.currentFile, state.sidebarCollapsed, viewport.isTouchWeb]);

  // Listen for global TouchActionSheet open requests
  useEffect(() => {
    if (!viewport.isTouchWeb) {
      setActionSheetRequest(null);
      return;
    }
    const handleOpen = (event: Event) => {
      const detail = (event as CustomEvent<TouchActionSheetRequest>).detail;
      if (detail?.items) setActionSheetRequest(detail);
    };
    window.addEventListener(OPEN_TOUCH_ACTION_SHEET_EVENT, handleOpen);
    return () => window.removeEventListener(OPEN_TOUCH_ACTION_SHEET_EVENT, handleOpen);
  }, [viewport.isTouchWeb]);

  const touchHoldHelp = useTouchHoldHelp({
    enabled: viewport.isTouchWeb,
    language: currentLang,
  });

  const hasOpenOverlay = Boolean(
    hasModalOpen
    || touchGuideOpen
    || touchHoldHelp.activeHelp
    || actionSheetRequest
    || mobileMoreOpen
    || mobileModeOpen
    || !state.sidebarCollapsed
    || !state.tocCollapsed,
  );

  const editModeActive = effectiveDocumentMode === 'inline-edit' || effectiveDocumentMode === 'plain';
  const swipeState = useSwipeHistoryNavigation({
    enabled: viewport.isTouchWeb,
    containerRef: scrollRef,
    canGoBack,
    canGoForward,
    editModeActive,
    hasOpenOverlay,
    onBack: back,
    onForward: forward,
  });

  const handleToggleDrawer = useCallback((target: MobileDrawerTarget) => {
    if (target === 'mode') {
      setMobileMoreOpen(false);
      setMobileModeOpen((open) => !open);
      return;
    }
    setMobileModeOpen(false);
    if (target === 'more') {
      setMobileMoreOpen((open) => !open);
      return;
    }
    setMobileMoreOpen(false);
    if (target === 'toc') {
      if (!state.sidebarCollapsed) dispatch({ type: 'SET_SIDEBAR_COLLAPSED', collapsed: true });
      toggleToc();
      return;
    }
    if (!state.tocCollapsed) toggleToc();
    const desiredTab = target === 'search' ? 'search' : 'files';
    if (!state.sidebarCollapsed && state.sidebarActiveTab === desiredTab) {
      toggleSidebar();
    } else {
      dispatch({ type: 'SET_SIDEBAR_ACTIVE_TAB', tab: desiredTab });
      if (state.sidebarCollapsed) dispatch({ type: 'SET_SIDEBAR_COLLAPSED', collapsed: false });
    }
  }, [dispatch, state.sidebarActiveTab, state.sidebarCollapsed, state.tocCollapsed, toggleSidebar, toggleToc]);

  const handleSelectDocumentMode = useCallback((mode: MobileDocumentViewMode) => {
    setMobileModeOpen(false);
    if (mode === 'graph') {
      selectMindMapMode('graph');
      return;
    }
    selectMindMapMode('page');
    if (state.currentFile && (activeSession || mode === 'rendered')) {
      if (activeSession && activeSession.mode !== mode) {
        selectDocumentEditMode(state.currentFile, mode);
      }
    }
  }, [activeSession, selectDocumentEditMode, selectMindMapMode, state.currentFile]);

  const activeDrawer: MobileDrawerTarget | null = mobileMoreOpen
    ? 'more'
    : mobileModeOpen
      ? 'mode'
      : !state.tocCollapsed
        ? 'toc'
        : !state.sidebarCollapsed
          ? (state.sidebarActiveTab === 'search' ? 'search' : 'files')
          : null;

  const moreTabs = useMemo<MobileMoreTabItem[]>(() => {
    if (isTabView) {
      return tabs
        .filter((tab) => tab.kind !== 'home')
        .map((tab) => ({ id: tab.id, label: getTabLabel(tab), active: tab.id === activeTabId }));
    }
    return state.contentTabs.map((tab) => ({
      id: tab.filePath,
      label: state.settings.showTitle ? (tab.title || tab.fileName) : tab.fileName,
      active: tab.filePath === state.activeContentTabPath,
    }));
  }, [activeTabId, isTabView, state.activeContentTabPath, state.contentTabs, state.settings.showTitle, tabs]);

  const handleSelectMoreTab = useCallback((id: string) => {
    if (isTabView) activateTab(id);
    else activateContentTab(id);
  }, [activateContentTab, activateTab, isTabView]);

  const handleCloseMoreTab = useCallback((id: string) => {
    if (isTabView) closeTab?.(id);
    else closeContentTab(id);
  }, [closeContentTab, closeTab, isTabView]);

  const handleNewMoreTab = useCallback(() => {
    if (isTabView) createNewWorkspaceTab();
    else handleToggleDrawer('files');
  }, [createNewWorkspaceTab, handleToggleDrawer, isTabView]);

  const canEdit = Boolean(
    state.currentFile
    && isMarkdownFile
    && isMarkdownEditingAvailable(state.settings)
    && activeSession,
  );
  const dockVisible = viewport.isPhoneWeb
    && !state.focusMode
    && !viewport.isKeyboardOpen
    && Boolean(state.workspaceName);
  const rootClassNames = `${viewport.isPhoneWeb ? ' app--mobile-web' : ''}${viewport.isTabletWeb ? ' app--tablet-web' : ''}${dockVisible ? ' app--has-thumb-dock' : ''}`;

  return {
    viewport,
    rootClassNames,
    dockVisible,
    suppressPhoneTour: viewport.isPhoneWeb,
    touchGuideOpen,
    dismissTouchGuide,
    touchHoldHelp,
    actionSheetRequest,
    closeActionSheet: useCallback(() => setActionSheetRequest(null), []),
    swipeState,
    activeDrawer,
    effectiveDocumentMode,
    canGraph: state.settings.graphCardsEnabled !== false && Boolean(state.currentFile && isMarkdownFile),
    graphCardsEnabled: state.settings.graphCardsEnabled !== false,
    canEdit,
    canToc: state.toc.length > 0 && Boolean(state.currentFile),
    mobileMoreOpen,
    closeMobileMore: useCallback(() => setMobileMoreOpen(false), []),
    moreTabs,
    canInsights: supportsWorkspaceInsights(state.appRuntime) && state.settings.insightsEnabled && Boolean(state.workspacePath || state.workspaceName),
    onToggleDrawer: handleToggleDrawer,
    onSelectDocumentMode: handleSelectDocumentMode,
    onSelectMoreTab: handleSelectMoreTab,
    onNewMoreTab: handleNewMoreTab,
    onCloseMoreTab: handleCloseMoreTab,
    closeTabLabel: getTranslations(currentLang).tooltips.closeTab,
    closeDrawers: useCallback(() => {
      if (!state.sidebarCollapsed) dispatch({ type: 'SET_SIDEBAR_COLLAPSED', collapsed: true });
      if (!state.tocCollapsed) toggleToc();
    }, [dispatch, state.sidebarCollapsed, state.tocCollapsed, toggleToc]),
  };
}
