import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { TooltipButton } from "./components/shared/TooltipButton";
import { EXPORT_CENTER_OPEN_EVENT, WORKSPACE_INSIGHTS_TOGGLE_EVENT } from "./components/shared/ToolbarActionMenu";
import { DesktopTabBar } from "./components/Desktop/DesktopTabBar";
import { ExitFocusIcon } from "./components/shared/icons";
import { ScrollToTopButton } from "./components/shared/ScrollToTopButton";
import { CyberpunkMatrixBackdrop } from "./components/shared/CyberpunkMatrixBackdrop";
import { HoverTooltipPortal } from "./components/shared/HoverTooltipPortal";
import { TourGuideOverlay } from "./components/Tour/TourGuideOverlay";
import { TOUR_DEMO_WORKSPACE_PATH } from "./components/Tour/tourDemoWorkspace";
import { TOUR_STAGE_CHANGE_EVENT, type TourStage, type TourStageChangeDetail } from "./components/Tour/tourEvents";
import { Topbar } from "./components/Topbar/Topbar";
import { getEnabledShortcut } from "./utils/shortcuts";
import { useModalRegionAnchor } from "./utils/useModalRegionAnchor";
import { AvailableUpdateDialog } from "./components/Settings/AvailableUpdateDialog";
import { useSupportPrompt } from "./hooks/useSupportPrompt";
import type { MediaGallery } from "./components/Modal/mediaGallery";
import { useRepositorySnapshot } from "./contexts/RepositorySnapshotContext";
import { supportsWorkspaceInsights } from "./insights/runtimeCapabilities";
import { MobileShellOverlays } from "./components/Mobile/MobileShellOverlays";

const Sidebar = lazy(() => import("./components/Sidebar/Sidebar").then((m) => ({ default: m.Sidebar })));
const Content = lazy(() => import("./components/Content/Content").then((m) => ({ default: m.Content })));
const WorkspaceSelection = lazy(() => import("./components/Workspace/WorkspaceSelection").then((m) => ({ default: m.WorkspaceSelection })));
const ContentTabs = lazy(() => import("./components/Content/ContentTabs").then((m) => ({ default: m.ContentTabs })));
const WelcomePage = lazy(() => import("./components/Content/WelcomePage").then((m) => ({ default: m.WelcomePage })));
const TableOfContents = lazy(() => import("./components/TOC/TableOfContents").then((m) => ({ default: m.TableOfContents })));
const SearchOverlay = lazy(() => import("./components/Search/SearchOverlay").then((m) => ({ default: m.SearchOverlay })));
const FindInFilePanel = lazy(() => import("./components/Search/FindInFilePanel").then((m) => ({ default: m.FindInFilePanel })));
const MediaModal = lazy(() => import("./components/Modal/MediaModal").then((m) => ({ default: m.MediaModal })));
const SettingsModal = lazy(() => import("./components/Settings/SettingsModal").then((m) => ({ default: m.SettingsModal })));
const ExportCenterModal = lazy(() => import("./components/Export/ExportCenterModal").then((m) => ({ default: m.ExportCenterModal })));
const ThemeOnboardingModal = lazy(() => import("./components/Modal/ThemeOnboardingModal").then((m) => ({ default: m.ThemeOnboardingModal })));
const SwitchWorkspaceModal = lazy(() => import("./components/Modal/SwitchWorkspaceModal").then((m) => ({ default: m.SwitchWorkspaceModal })));
const WorkspaceSelectionConfirmModal = lazy(() => import("./components/Modal/WorkspaceSelectionConfirmModal").then((m) => ({ default: m.WorkspaceSelectionConfirmModal })));
const SupportPromptModal = lazy(() => import("./components/Modal/SupportPromptModal").then((m) => ({ default: m.SupportPromptModal })));
const WorkspaceInsightsEntry = lazy(() => import("./components/Insights/WorkspaceInsightsEntry").then((m) => ({ default: m.WorkspaceInsightsEntry })));


export function AppView(props: any) {
  const [exportCenterOpen, setExportCenterOpen] = useState(false);
  const [isInsightsOpen, setIsInsightsOpen] = useState(false);
  const [tourStage, setTourStage] = useState<TourStage | null>(null);
  const [isTourOpen, setIsTourOpen] = useState(false);
  const [showStandaloneHomepage, setShowStandaloneHomepage] = useState(false);
  const toggleInsights = () => window.dispatchEvent(new Event(WORKSPACE_INSIGHTS_TOGGLE_EVENT));
  const {
    isTabView, sidebarCursorMode, closeSidebarCursorMode, state, activeTabId, tabs,
    bookmarkWorkspaces, activeBookmarkWorkspaceKey, handleBookmarkNavigate, activateTab,
    createNewWorkspaceTab, closeTab, reorderTabs, closeTabsToRight, closeOtherTabs, closeAllTabs,
    cancelCurrentWorkspaceScan, updateTabAlias, toggleTheme, setSettingsOpen, toggleSidebar, isDark,
    updateCheck, updateNotification, isFullscreen, toggleFullscreen, prepareWorkspaceOpen,
    reopenUnavailableWorkspace, workspaceAliases, updateWorkspaceAlias, scrollRef, t,
    expandAll, collapseAll, copyCurrentFileContent, refresh, back, forward, canGoBack, canGoForward,
    searchOpen, closeSearch, searchScope, isAllTabsSearch, allTabsSearchShortcutLabel,
    currentSearchShortcutLabel, crossTabSearchItems, handleWorkspaceSearchSelect, handleCrossTabSelect,
    isIndexingAcrossTabs, findOpen, closeFind, findShortcutLabel, mediaGallery, setMediaGallery,
    settingsOpen, downloadUpdate, scheduleUpdateOnExit, restartAndApplyUpdate, openUpdateChangelog,
    themeOnboardingOpen, handleThemeOnboardingComplete, pendingDroppedPath, setPendingDroppedPath,
    confirmSwitchWorkspace, workspaceSelectionConfirmOpen, setWorkspaceSelectionConfirmOpen,
    closeWorkspaceToSelection, toggleFocusMode, isDragging, onImageClick, onOpenExternal,
    termsAccepted, initialUpdateSettled, baseModalBlocked, mobileShell,
  } = props;

  const hasMountedWorkspaceRef = useRef(false);
  useEffect(() => {
    if (!hasMountedWorkspaceRef.current) {
      hasMountedWorkspaceRef.current = true;
      return;
    }
    if (state.workspacePath === TOUR_DEMO_WORKSPACE_PATH || !state.workspaceName) return;
    setShowStandaloneHomepage(false);
  }, [state.workspaceName, state.currentFile, state.workspacePath]);

  const activeTab = isTabView
    ? tabs?.find((tab: { id: string; kind: string; workspacePath?: string; workspaceName?: string }) => tab.id === activeTabId)
    : undefined;
  const isEmptyWorkspaceTab = Boolean(
    isTabView
    && activeTab
    && activeTab.kind !== 'home'
    && !activeTab.workspacePath
    && !activeTab.workspaceName,
  );
  const snapshotContext = useRepositorySnapshot();
  const isRevisionMode = snapshotContext?.repositoryView?.mode === 'revision';
  const displayedToc = isRevisionMode ? (snapshotContext.activeToc ?? []) : state.toc;
  const tocDocumentKey = isRevisionMode ? `${snapshotContext.repositoryView.oid}:${snapshotContext.state?.activeFile?.path ?? ''}` : undefined;
  const isTourActive = Boolean(isTourOpen || tourStage !== null);

  const hasExternalBlockers = Boolean(
    baseModalBlocked ?? (searchOpen || findOpen || settingsOpen || mediaGallery || pendingDroppedPath !== null || workspaceSelectionConfirmOpen),
  );
  const isModalBlocked = Boolean(
    termsAccepted === false || initialUpdateSettled === false || mobileShell?.touchGuideOpen || themeOnboardingOpen ||
    hasExternalBlockers || exportCenterOpen || updateNotification?.promptOpen || isInsightsOpen || isTourActive
  );

  const {
    isOpen: supportPromptOpen,
    handleClose: handleCloseSupportPrompt,
    handleStar: handleSupportStar,
    handleDonate: handleSupportDonate,
  } = useSupportPrompt({
    enabled: true,
    isBlocked: isModalBlocked,
    onOpenExternal,
    currentFile: state.currentFile,
  });

  const isTourBlocked = Boolean(
    termsAccepted === false || updateNotification?.promptOpen || initialUpdateSettled === false ||
    mobileShell?.touchGuideOpen || mobileShell?.suppressPhoneTour ||
    themeOnboardingOpen || (settingsOpen && !isTourOpen) || exportCenterOpen || searchOpen || findOpen ||
    mediaGallery || pendingDroppedPath !== null || workspaceSelectionConfirmOpen ||
    supportPromptOpen || isInsightsOpen
  );

  useEffect(() => {
    const openExportCenter = () => setExportCenterOpen(true);
    const openHomepage = () => { if (isTabView) activateTab('home'); else setShowStandaloneHomepage(true); };
    const openWorkspaceSel = () => setShowStandaloneHomepage(false);
    const handleTourStage = (e: Event) => {
      const detail = (e as CustomEvent<TourStageChangeDetail>).detail;
      setTourStage(detail?.active ? detail.stage : null);
      if (detail && typeof detail.openSettings === 'boolean') setSettingsOpen(detail.openSettings);
    };
    window.addEventListener(EXPORT_CENTER_OPEN_EVENT, openExportCenter);
    window.addEventListener('open-homepage', openHomepage);
    window.addEventListener('open-workspace-selection', openWorkspaceSel);
    window.addEventListener(TOUR_STAGE_CHANGE_EVENT, handleTourStage);
    return () => {
      window.removeEventListener(EXPORT_CENTER_OPEN_EVENT, openExportCenter);
      window.removeEventListener('open-homepage', openHomepage);
      window.removeEventListener('open-workspace-selection', openWorkspaceSel);
      window.removeEventListener(TOUR_STAGE_CHANGE_EVENT, handleTourStage);
    };
  }, [activateTab, isTabView, setSettingsOpen]);

  useEffect(() => {
    const handleOpenMedia = (e: Event) => {
      const detail = (e as CustomEvent<MediaGallery>).detail;
      if (detail?.items?.length) setMediaGallery(detail);
    };
    window.addEventListener('markdown-explorer-open-media-modal', handleOpenMedia);
    return () => window.removeEventListener('markdown-explorer-open-media-modal', handleOpenMedia);
  }, [setMediaGallery]);

  useModalRegionAnchor();

  return (
    <div className={`app${isTabView ? ' app--tab-view' : ''}${sidebarCursorMode ? ' app--sidebar-cursor-mode' : ''}${state.focusMode ? ' app--focus-mode' : ''}${state.appRuntime === 'tauri' ? ' app--tauri' : ''}${isFullscreen ? ' app--fullscreen' : ''}${state.isMaximized && state.hostPlatform === 'windows' ? ' is-maximized-windows' : ''}${state.hostPlatform === 'windows' ? ' is-windows' : ''}${mobileShell?.rootClassNames ?? ''}`}>
      <CyberpunkMatrixBackdrop />
      <HoverTooltipPortal />
      <TourGuideOverlay isBlocked={isTourBlocked} updatePromptOpen={updateNotification?.promptOpen} onOpenChange={setIsTourOpen} />
      <div className="sidebar-cursor-backdrop" aria-hidden="true" />
      {isTabView && (
        <DesktopTabBar
          tabs={tabs} activeTabId={activeTabId} onSelectTab={activateTab} onNewTab={createNewWorkspaceTab}
          onCloseTab={closeTab} onReorderTabs={reorderTabs} onCloseTabsToRight={closeTabsToRight}
          onCloseOtherTabs={closeOtherTabs} onCloseAllTabs={closeAllTabs} onAliasChange={updateTabAlias}
          onThemeToggle={toggleTheme} onSettingsOpen={() => setSettingsOpen(true)} onSidebarToggle={toggleSidebar}
          onBack={back} onForward={forward} onRefresh={refresh} canGoBack={canGoBack} canGoForward={canGoForward}
          onCollapseAll={collapseAll} onExpandAll={expandAll} onCopyFile={copyCurrentFileContent}
          isDark={isDark} isMaximized={state.isMaximized} hasUpdate={updateNotification.attention}
          isFullscreen={isFullscreen} onFullscreenToggle={toggleFullscreen}
          isInsightsOpen={isInsightsOpen} onInsightsToggle={toggleInsights}
        />
      )}
      {state.isWorkspaceScanning && (
        <div className="workspace-scan-progress" role="status" aria-live="polite">
          <span>{t.ui.scanningFiles.replace('{count}', state.scannedFiles.toLocaleString(state.settings.language || 'en'))}</span>
          {isTabView && (
            <button type="button" className="workspace-scan-progress__cancel" onClick={cancelCurrentWorkspaceScan}>
              {t.tooltips.cancelScan}
            </button>
          )}
        </div>
      )}
      <Suspense fallback={null}>
        {tourStage !== 'workspace' && tourStage !== 'selection' && ((isTabView && activeTabId === 'home') || tourStage === 'home' || (!isTabView && showStandaloneHomepage)) ? (
          <>
            {!isTabView && showStandaloneHomepage && tourStage !== 'home' && (
              <Topbar
                onSettingsOpen={() => setSettingsOpen(true)}
                onExportOpen={() => setExportCenterOpen(true)}
                onExpandAll={expandAll}
                onCollapseAll={collapseAll}
                onCopyFile={copyCurrentFileContent}
                hasUpdate={updateNotification.attention}
                isFullscreen={isFullscreen}
                onFullscreenToggle={toggleFullscreen}
                isInsightsOpen={isInsightsOpen}
                onInsightsToggle={toggleInsights}
              />
            )}
            <main className="tab-home">
              <div className="content__scroll" id="homeContentScroll">
                <WelcomePage />
              </div>
            </main>
          </>
        ) : isEmptyWorkspaceTab || (tourStage === 'selection' && state.appRuntime !== 'vscode') || (tourStage !== 'workspace' && (!state.workspaceName || (!state.workspacePath && state.fileList.length === 0))) ? (
          state.appRuntime === 'vscode' ? (
            <main className="tab-home">
              <div className="content__scroll" id="homeContentScroll">
                <WelcomePage />
              </div>
            </main>
          ) : tourStage !== 'selection' && isTabView && (state.isLoading || state.isWorkspaceScanning) ? (
            <main className="tab-loading">
              <div className="state-screen state-screen--tab-loading">
                <div className="spinner" />
                <div className="state-screen__title">{state.loadingLabel || t.ui.loadingDocs}</div>
                {state.isWorkspaceScanning && (
                  <div className="state-screen__sub">
                    {t.ui.scanningFiles.replace('{count}', state.scannedFiles.toLocaleString(state.settings.language || 'en'))}
                  </div>
                )}
                {state.loadingDetail && <div className="state-screen__sub">{state.loadingDetail}</div>}
                <button type="button" className="btn state-screen__cancel" onClick={cancelCurrentWorkspaceScan}>
                  {t.tooltips.cancelScan}
                </button>
              </div>
            </main>
          ) : (
            <WorkspaceSelection
              onBeforeOpenWorkspace={prepareWorkspaceOpen}
              onOpenHomepage={() => (isTabView ? activateTab('home') : setShowStandaloneHomepage(true))}
              embeddedInTabs={isTabView}
              workspaceAliases={workspaceAliases}
              onWorkspaceAliasChange={updateWorkspaceAlias}
            />
          )
        ) : (
          <>
            {!isTabView && (
              <Topbar
                onSettingsOpen={() => setSettingsOpen(true)}
                onExportOpen={() => setExportCenterOpen(true)}
                onExpandAll={expandAll}
                onCollapseAll={collapseAll}
                onCopyFile={copyCurrentFileContent}
                hasUpdate={updateNotification.attention}
                isFullscreen={isFullscreen}
                onFullscreenToggle={toggleFullscreen}
                isInsightsOpen={isInsightsOpen}
                onInsightsToggle={toggleInsights}
              />
            )}
            <div className="body">
              <Sidebar
                cursorMode={sidebarCursorMode}
                onCursorModeClose={closeSidebarCursorMode}
                bookmarkViewMode={isTabView ? 'tabs' : 'focus'}
                bookmarkWorkspaces={bookmarkWorkspaces}
                activeBookmarkWorkspaceKey={activeBookmarkWorkspaceKey}
                onBookmarkNavigate={handleBookmarkNavigate}
              />
              <div className="sidebar-resize" id="sidebarResize" role="separator" aria-label={t.ui.resizeSidebar} />
              <div className="content-shell">
                <ContentTabs />

                <div className="content-shell__main">
                  <Content
                    onImageClick={onImageClick}
                    scrollRef={scrollRef}
                    suppressWelcome={isTabView}
                    onCancelWorkspaceScan={isTabView ? cancelCurrentWorkspaceScan : undefined}
                    onOpenWorkspaceAgain={reopenUnavailableWorkspace}
                  />
                  <ScrollToTopButton
                    scrollRef={scrollRef}
                    observeKey={`${state.workspaceName}:${state.currentFile}:${state.renderVersion}`}
                    tooltip={t.tooltips.scrollToTop}
                    withToc={displayedToc.length > 0 && !state.tocCollapsed && !state.focusMode}
                  />
                </div>

              </div>
              {displayedToc.length > 0 && (
                <>
                  <div className={`toc-resize${state.tocCollapsed ? ' is-collapsed' : ''}`} id="tocResize" role="separator" aria-label={t.ui.resizeToc} />
                  <Suspense fallback={null}><TableOfContents variant="panel" entries={isRevisionMode ? displayedToc : undefined} rootId={isRevisionMode ? 'snapshot' : undefined} documentKey={tocDocumentKey} /></Suspense>
                </>
              )}
            </div>
          </>
        )}
      </Suspense>

      <Suspense fallback={null}>
      <SearchOverlay
        isOpen={searchOpen}
        onClose={closeSearch}
        scopeKey={searchScope}
        scopeLabel={
          isAllTabsSearch
            ? `${t.actions.searchAllTabs}... (${allTabsSearchShortcutLabel})`
            : isTabView
              ? `${t.actions.searchCurrent}... (${currentSearchShortcutLabel})`
              : undefined
        }
        crossTabItems={isAllTabsSearch ? crossTabSearchItems : undefined}
        onWorkspaceSelect={handleWorkspaceSearchSelect}
        onCrossTabSelect={isAllTabsSearch ? handleCrossTabSelect : undefined}
        isIndexing={isAllTabsSearch && isIndexingAcrossTabs}
      />
      <FindInFilePanel
        isOpen={findOpen}
        onClose={closeFind}
        renderVersion={state.renderVersion}
        shortcutLabel={findShortcutLabel}
      />
      <MediaModal gallery={mediaGallery} onClose={() => setMediaGallery(null)} />
      <ExportCenterModal isOpen={exportCenterOpen} onClose={() => setExportCenterOpen(false)} />
      {supportsWorkspaceInsights(state.appRuntime) && state.settings.insightsEnabled && <Suspense fallback={null}><WorkspaceInsightsEntry onPanelOpenChange={setIsInsightsOpen} onOpenMedia={setMediaGallery} /></Suspense>}
      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        updateCheck={updateCheck}
        hostUpdateState={state.updateState}
        onDownloadUpdate={downloadUpdate}
        onScheduleUpdateOnExit={scheduleUpdateOnExit}
        onRestartAndApplyUpdate={restartAndApplyUpdate}
        onOpenChangelog={openUpdateChangelog}
        onOpenExternal={onOpenExternal}
        hasUpdateAttention={updateNotification.attention}
      />
      {updateNotification.promptOpen && (
        <AvailableUpdateDialog
          version={updateCheck.latestVersion}
          currentVersion={updateCheck.currentVersion || state.appVersion}
          t={t}
          canDownloadUpdate={state.appRuntime !== 'vscode'}
          onDownload={updateNotification.download}
          onLater={updateNotification.later}
          onSkipVersion={updateNotification.skipVersion}
          onChangelog={openUpdateChangelog}
        />
      )}
      <ThemeOnboardingModal
        isOpen={themeOnboardingOpen} onComplete={handleThemeOnboardingComplete}
        onOpenSettings={() => { handleThemeOnboardingComplete(); setSettingsOpen(true); }}
      />
      <SwitchWorkspaceModal isOpen={pendingDroppedPath !== null} onClose={() => setPendingDroppedPath(null)} onConfirm={confirmSwitchWorkspace} targetPath={pendingDroppedPath || ''} />
      <WorkspaceSelectionConfirmModal isOpen={workspaceSelectionConfirmOpen} onClose={() => setWorkspaceSelectionConfirmOpen(false)} onConfirm={() => { setWorkspaceSelectionConfirmOpen(false); closeWorkspaceToSelection(); }} />
      <SupportPromptModal isOpen={supportPromptOpen} onClose={handleCloseSupportPrompt} onStar={handleSupportStar} onDonate={handleSupportDonate} />
      </Suspense>

      {state.focusMode && (
        <TooltipButton
          type="button" className="exit-focus-btn focus-mode-btn" onClick={toggleFocusMode}
          tooltip={t.actions.toggleFocusMode} shortcut={getEnabledShortcut(state.settings, 'toggleFocusMode')}
          tooltipPos="below" tooltipAlign="right" icon={<ExitFocusIcon size={12} />}
        />
      )}

      {mobileShell && (
        <MobileShellOverlays
          shell={mobileShell} language={state.settings.language || 'en'} isTabView={isTabView}
          canGoBack={canGoBack} canGoForward={canGoForward} focusMode={state.focusMode}
          isDark={isDark} showInsights={isInsightsOpen} onBack={back} onForward={forward}
          onRefresh={refresh} onExpandAll={expandAll} onCollapseAll={collapseAll}
          onCopyFile={copyCurrentFileContent} onToggleFocus={toggleFocusMode}
          onToggleInsights={toggleInsights} onOpenExport={() => setExportCenterOpen(true)}
          onToggleTheme={toggleTheme} onOpenSettings={() => setSettingsOpen(true)}
          onOpenHome={() => (isTabView ? activateTab('home') : setShowStandaloneHomepage(true))}
          onCloseDrawers={mobileShell.closeDrawers}
        />
      )}

      {isDragging && (
        <div className="drop-overlay">
          <div className="drop-overlay__title">{t.ui.dropOpenTitle}</div>
          <div className="drop-overlay__detail">
            {t.ui.dropOpenSupported}
          </div>
        </div>
      )}
    </div>
  );
}
