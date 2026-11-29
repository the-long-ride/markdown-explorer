import { lazy, Suspense, useState, useCallback, useMemo, useRef, useLayoutEffect, useEffect } from "react";
import { useAppState } from "../../contexts/AppStateContext";
import type { SidebarTabId } from "../../contexts/appStateModel";
import { getHistoryTranslations } from "../../contexts/historyTranslations";
import { useRepositorySnapshot } from "../../contexts/RepositorySnapshotContext";
import { SearchIcon, FolderIcon } from "../shared/icons";
import { BookmarksPanel } from "../Bookmarks/BookmarksPanel";
import { BookmarkIcon } from "../Bookmarks/BookmarkIcons";
import type { BookmarkRecord, OpenBookmarkWorkspace } from "../../bookmarks/types.ts";
import { useBookmarks } from "../../bookmarks/useBookmarks.ts";
import { FileNode, FolderNodeView } from "./TreeNode";
import type { ScopeFocusTreeProps, SidebarItemMenuTarget, TreeOrderingProps } from "./TreeNode";
import { SidebarItemMenu } from "./SidebarItemMenu";
import { usePlatform } from "../../contexts/PlatformContext";
import { supportsShellLocation } from "../../desktop/shellLocation";
import { getTranslations } from "../../contexts/translations";
import { SidebarSearch, type RevisionSidebarSearch, type SidebarSearchStatus } from "./SidebarSearch";
import { clearPendingSnapshotSearchJump, createRevisionSidebarSearch } from "../../utils/snapshotSearchJump";
import { useSidebarCursorNavigation } from "./useSidebarCursorNavigation";
import { getEnabledShortcut } from "../../utils/shortcuts";
import { isWebRuntime } from "../../insights/runtimeCapabilities";
import { supportsLocalFileBrowserOpen } from "../../dom/localFileBrowserSupport";
import { buildSidebarItemMenuItems } from "./sidebarItemMenuItems";
import { folderHasVisibleContent, getWorkspaceScopeKey, matchesFileSearch } from "./sidebarTreeFiltering";
import { getActiveFolderPaths } from "./sidebarActiveFolders";
import { useLocateActiveFile } from "./useLocateActiveFile";
import { SidebarFilesActions } from "./SidebarFilesActions";
import { SidebarTreeEntryContext, type SidebarTreeEntryContextValue } from "./sidebarTreeContext";
import { useSidebarFileOps } from "./useSidebarFileOps";
import { useFolderExpansionCommand } from "./useFolderExpansionCommand";
import { collectHoistedPinnedItems, orderSidebarLevel } from "./sidebarTreeOrdering";
import { useSidebarPinnedSorting } from "./useSidebarPinnedSorting";
import { useSidebarScopeFocus } from "./useSidebarScopeFocus";
import { SidebarScopeControls } from "./SidebarScopeControls";
import { SidebarTabsHeader } from "./SidebarTabsHeader";
import { buildVisibleSidebarTabs, sidebarTabIndex } from "./sidebarTabs";
import { downloadWebDemoWorkspaceZip, shouldShowWorkspaceZipButton } from "../../utils/webDemoDownload";

interface SidebarProps {
  cursorMode?: boolean;
  onCursorModeClose?: () => void;
  bookmarkViewMode?: 'focus' | 'tabs';
  bookmarkWorkspaces?: readonly OpenBookmarkWorkspace[];
  activeBookmarkWorkspaceKey?: string;
  onBookmarkNavigate?: (bookmark: BookmarkRecord) => void;
}

const EMPTY_PINNED_KEYS = new Set<string>();
const NOOP_FILE_SCOPE = (_filePath: string, _checked: boolean) => undefined;
const NOOP_FOLDER_SCOPE = (_filePaths: readonly string[], _checked: boolean) => undefined;

// Loaded on first visit to the History tab so its code and git work stay off startup.
const RepositoryHistoryPanel = lazy(() => import("../History/RepositoryHistoryPanel")
  .then((module) => ({ default: module.RepositoryHistoryPanel })));

function HistorySidebarIcon({ size = 14 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /><path d="M12 7v5l4 2" /></svg>;
}

export function Sidebar({
  cursorMode = false,
  onCursorModeClose,
  bookmarkViewMode = 'focus',
  bookmarkWorkspaces = [],
  activeBookmarkWorkspaceKey = '',
  onBookmarkNavigate = () => {},
}: SidebarProps) {
  const { state, updateSettings, dispatch, navigate } = useAppState();
  const {
    state: snapshotState,
    repositoryView,
    revisionWorkspace,
    openSnapshotFile,
    searchRevision,
  } = useRepositorySnapshot();
  const bridge = usePlatform();
  const bookmarkDocument = useBookmarks();
  const [filter, setFilter] = useState("");
  const [scopeFocusEditing, setScopeFocusEditing] = useState(false);
  const { folderExpansionCommand, collapseAllFolders, expandAllFolders } = useFolderExpansionCommand();
  const currentLang = state.settings.language || "en";
  const t = getTranslations(currentLang);
  const historyT = getHistoryTranslations(currentLang);
  const isRevisionMode = repositoryView.mode === 'revision';
  const displayedTree = isRevisionMode ? revisionWorkspace?.tree ?? null : state.tree;
  const displayedFileList = isRevisionMode ? revisionWorkspace?.fileList ?? [] : state.fileList;
  const displayedCurrentFile = isRevisionMode
    ? revisionWorkspace?.fileList.find((file) => file.relativePath === snapshotState.activePath)?.fsPath ?? null
    : state.currentFile;

  const navRef = useRef<HTMLElement>(null);
  const treeRef = useRef<HTMLDivElement>(null);
  const scrollPosRef = useRef(0);
  const lastWorkspaceRef = useRef(state.workspaceName);
  const [itemMenu, setItemMenu] = useState<SidebarItemMenuTarget | null>(null);
  const canOpenItemLocations = supportsShellLocation(state.appRuntime);
  const canOpenHtmlInBrowser = supportsLocalFileBrowserOpen(state.appRuntime);

  const [searchStatus, setSearchStatus] = useState<SidebarSearchStatus>({
    isSearching: false,
    resultCount: 0,
    showCount: false,
  });

  const handleSearchStatus = useCallback((status: SidebarSearchStatus) => {
    setSearchStatus(status);
  }, []);

  const handleRequestItemMenu = useCallback((target: SidebarItemMenuTarget) => {
    setItemMenu((current) => current?.path === target.path ? null : target);
  }, []);

  const canRequestItemMenu = useCallback(() => !isRevisionMode, [isRevisionMode]);

  const isFiles = state.sidebarActiveTab === "files";
  const isSearch = state.sidebarActiveTab === "search";
  const isBookmarks = state.sidebarActiveTab === "bookmarks";
  const isHistory = state.sidebarActiveTab === "history";
  const bookmarkCount = bookmarkViewMode === 'tabs'
    ? bookmarkDocument.items.filter((item) => bookmarkWorkspaces.some((workspace) => workspace.workspaceKey === item.workspaceKey)).length
    : bookmarkDocument.items.filter((item) => item.workspaceKey === activeBookmarkWorkspaceKey).length;
  const historyEnabled = state.settings.historySidebarEnabled && !isWebRuntime();
  const visibleTabs = useMemo(() => buildVisibleSidebarTabs({
    bookmarksEnabled: state.settings.bookmarksEnabled,
    historyEnabled,
    filesLabel: t.sidebar.files,
    searchLabel: t.sidebar.search,
    bookmarksLabel: t.bookmarks.tab,
    historyLabel: historyT.history,
    filesShortcut: getEnabledShortcut(state.settings, 'openFiles'),
    searchShortcut: getEnabledShortcut(state.settings, 'searchCurrent'),
    bookmarksShortcut: getEnabledShortcut(state.settings, 'openBookmarks'),
    fileCount: displayedFileList.length,
    bookmarkCount,
    icons: {
      files: <FolderIcon size={14} />,
      search: <SearchIcon size={14} />,
      bookmarks: <BookmarkIcon size={14} />,
      history: <HistorySidebarIcon size={14} />,
    },
  }), [bookmarkCount, displayedFileList.length, historyEnabled, historyT.history, state.settings, t.bookmarks.tab, t.sidebar.files, t.sidebar.search]);
  const prevTabRef = useRef<SidebarTabId>(state.sidebarActiveTab);
  const [slideDirection, setSlideDirection] = useState<'from-right' | 'from-left'>('from-right');
  const [hasOpenedHistory, setHasOpenedHistory] = useState(isHistory);
  if (isHistory && !hasOpenedHistory) setHasOpenedHistory(true);

  useEffect(() => {
    const prevTab = prevTabRef.current;
    const currentTab = state.sidebarActiveTab;
    if (currentTab !== prevTab) {
      const prevIdx = sidebarTabIndex(visibleTabs, prevTab);
      const currIdx = sidebarTabIndex(visibleTabs, currentTab);
      setSlideDirection(currIdx < prevIdx ? 'from-right' : 'from-left');
      prevTabRef.current = currentTab;
    }
  }, [state.sidebarActiveTab, visibleTabs]);

  useEffect(() => {
    if (!isFiles || isRevisionMode) setItemMenu(null);
  }, [isFiles, isRevisionMode]);
  useEffect(() => {
    const activeUnavailable = (isBookmarks && !state.settings.bookmarksEnabled) || (isHistory && !historyEnabled);
    if (activeUnavailable) dispatch({ type: "SET_SIDEBAR_ACTIVE_TAB", tab: "files" });
  }, [dispatch, historyEnabled, isBookmarks, isHistory, state.settings.bookmarksEnabled]);

  const scrollToActiveFile = useCallback(() => {
    if (!displayedCurrentFile) return;
    window.dispatchEvent(new CustomEvent("locate-active-file"));
  }, [displayedCurrentFile]);

  const locateRequest = useLocateActiveFile(treeRef);
  const onFilterChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => setFilter(e.target.value), []);
  const scopeKey = getWorkspaceScopeKey(state.workspacePath, state.workspaceName);
  const {
    pinnedKeys,
    sortMode,
    hasPins,
    pinLimitReached,
    clearPins,
    removePins,
    togglePin,
    setSortMode,
  } = useSidebarPinnedSorting({
    tree: state.tree,
    workspaceKey: scopeKey,
    settings: state.settings,
    updateSettings,
  });
  const leaveScopeEditing = useCallback(() => setScopeFocusEditing(false), []);
  const fileOps = useSidebarFileOps({ enabled: !isRevisionMode, bridge, t, workspaceKey: scopeKey, pinnedKeys, removePins, expandAllFolders, collapseAllFolders, onEnterSelection: leaveScopeEditing });
  const liveTreeOrdering = useMemo<TreeOrderingProps>(() => ({ pinnedKeys, sortMode }), [pinnedKeys, sortMode]);
  const displayedTreeOrdering = useMemo<TreeOrderingProps>(() => isRevisionMode
    ? { pinnedKeys: EMPTY_PINNED_KEYS, sortMode: 'name-asc' }
    : liveTreeOrdering, [isRevisionMode, liveTreeOrdering]);
  const {
    allFilePaths,
    selectedFilePaths,
    hideUnselected,
    hasScopeEntry,
    count: scopeFocusCount,
    allSelected: allFilesSelected,
    clear: clearScopeFocus,
    toggleAll: toggleAllScopeFiles,
    treeProps: scopeFocusTree,
  } = useSidebarScopeFocus({
    fileList: state.fileList,
    settings: state.settings,
    workspaceKey: scopeKey,
    editing: scopeFocusEditing,
    updateSettings,
  });
  const revisionScopeFocus = useMemo<ScopeFocusTreeProps>(() => ({
    editing: false,
    hideUnselected: false,
    selectedFilePaths: new Set(displayedFileList.map((file) => file.fsPath)),
    onFileChange: NOOP_FILE_SCOPE,
    onFolderChange: NOOP_FOLDER_SCOPE,
  }), [displayedFileList]);
  const displayedScopeFocus = isRevisionMode ? revisionScopeFocus : scopeFocusTree;
  const displayedSelectedPaths = isRevisionMode ? revisionScopeFocus.selectedFilePaths : selectedFilePaths;
  const displayedHideUnselected = isRevisionMode ? false : hideUnselected;
  const displayedHasScopeEntry = isRevisionMode ? false : hasScopeEntry;
  const cursorItemId = useSidebarCursorNavigation({
    cursorMode,
    currentFile: displayedCurrentFile,
    treeRef,
    filter,
    hideUnselected: displayedHideUnselected,
    scopeFocusEditing: isRevisionMode ? false : scopeFocusEditing,
    selectedFilePaths: displayedSelectedPaths,
    onCursorModeClose,
  });
  const activeFolderPaths = useMemo(
    () => getActiveFolderPaths(displayedCurrentFile, displayedFileList),
    [displayedCurrentFile, displayedFileList],
  );

  const { hoistedFiles, hoistedFolders } = useMemo(
    () => (!isRevisionMode && state.tree
      ? collectHoistedPinnedItems(state.tree, pinnedKeys)
      : { hoistedFiles: [], hoistedFolders: [] }),
    [isRevisionMode, state.tree, pinnedKeys],
  );

  const visibleRootFiles = useMemo(() => {
    const direct = displayedTree?.files.filter(
      (file) => matchesFileSearch(file, filter)
        && (!displayedHideUnselected || displayedSelectedPaths.has(file.fsPath)),
    ) ?? [];
    const hoisted = hoistedFiles.filter(
      (file) => matchesFileSearch(file, filter)
        && (!displayedHideUnselected || displayedSelectedPaths.has(file.fsPath)),
    );
    return [...direct, ...hoisted];
  }, [displayedTree, hoistedFiles, filter, displayedHideUnselected, displayedSelectedPaths]);

  const visibleRootChildren = useMemo(() => {
    const direct = displayedTree?.children.filter((child) =>
      folderHasVisibleContent(child, filter, displayedHideUnselected, displayedSelectedPaths),
    ) ?? [];
    const hoisted = hoistedFolders.filter((child) =>
      folderHasVisibleContent(child, filter, displayedHideUnselected, displayedSelectedPaths),
    );
    return [...direct, ...hoisted];
  }, [displayedTree, hoistedFolders, filter, displayedHideUnselected, displayedSelectedPaths]);

  const orderedRootItems = useMemo(
    () => orderSidebarLevel(visibleRootFiles, visibleRootChildren, {
      ...displayedTreeOrdering,
      showTitle: state.settings.showTitle,
    }),
    [state.settings.showTitle, displayedTreeOrdering, visibleRootChildren, visibleRootFiles],
  );
  const hasVisibleTreeItems = orderedRootItems.length > 0;

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    scrollPosRef.current = e.currentTarget.scrollTop;
  }, []);

  useLayoutEffect(() => {
    if (treeRef.current && isFiles) {
      if (lastWorkspaceRef.current !== state.workspaceName) {
        lastWorkspaceRef.current = state.workspaceName;
        scrollPosRef.current = 0;
        treeRef.current.scrollTop = 0;
      } else {
        treeRef.current.scrollTop = scrollPosRef.current;
      }
    }
  }, [displayedTree, state.workspaceName, isFiles]);

  const itemMenuItems = useMemo(() => isRevisionMode ? [] : buildSidebarItemMenuItems({
    state,
    target: itemMenu,
    canOpenHtmlInBrowser,
    canOpenItemLocations,
    translations: t,
    bridge,
    navigate,
    isPinned: itemMenu ? pinnedKeys.has(`${itemMenu.kind}:${itemMenu.path}`) : false,
    pinLimitReached,
    onTogglePin: togglePin,
    onCreateEntry: fileOps.capability.create ? fileOps.startCreate : undefined,
    onRenameEntry: fileOps.capability.create ? fileOps.entryActions.startRename : undefined,
    onDeleteEntry: fileOps.capability.deleteMode ? fileOps.entryActions.requestDelete : undefined,
    canChangeEntry: fileOps.entryActions.canChange,
  }), [
    bridge, canOpenHtmlInBrowser, canOpenItemLocations, fileOps.capability.create,
    fileOps.capability.deleteMode, fileOps.entryActions, fileOps.startCreate, isRevisionMode,
    itemMenu, navigate, pinLimitReached, pinnedKeys, state, t, togglePin,
  ]);

  const activeSnapshotPathRef = useRef<string | null>(null);
  activeSnapshotPathRef.current = snapshotState.activeFile?.path ?? null;
  const openRevisionFile = useCallback((file: { relativePath: string }) => {
    clearPendingSnapshotSearchJump();
    void openSnapshotFile(file.relativePath);
  }, [openSnapshotFile]);
  const revisionSearch = useMemo<RevisionSidebarSearch | undefined>(
    () => createRevisionSidebarSearch(repositoryView, () => activeSnapshotPathRef.current, searchRevision, openSnapshotFile),
    [openSnapshotFile, repositoryView, searchRevision],
  );

  const treeEntryContextValue = useMemo<SidebarTreeEntryContextValue>(() => ({
    inlineParentPath: fileOps.treeContext?.inlineParentPath ?? null,
    inlineInput: fileOps.treeContext?.inlineInput ?? null,
    revealPath: fileOps.treeContext?.revealPath ?? null,
    selectionActive: fileOps.treeContext?.selectionActive ?? false,
    focusedKey: fileOps.treeContext?.focusedKey,
    renameKey: fileOps.treeContext?.renameKey,
    renameInput: fileOps.treeContext?.renameInput,
    isSelected: fileOps.treeContext?.isSelected ?? (() => false),
    toggleSelected: fileOps.treeContext?.toggleSelected ?? (() => {}),
    selectItemLabel: fileOps.treeContext?.selectItemLabel ?? t.sidebar.selectItem,
    rememberFocus: fileOps.treeContext?.rememberFocus ?? (() => {}),
    onFolderCollapsed: fileOps.treeContext?.onFolderCollapsed,
    currentFile: displayedCurrentFile,
    showTitle: state.settings.showTitle,
    language: state.settings.language,
    navigate,
  }), [fileOps.treeContext, displayedCurrentFile, state.settings.showTitle, state.settings.language, navigate, t.sidebar.selectItem]);

  const isWeb = typeof (window as any).__webBus !== 'undefined';
  const canDownloadWorkspaceZip = shouldShowWorkspaceZipButton(isWeb, state.fileList, state.workspacePath);
  const handleDownloadWorkspaceZip = useCallback(() => {
    void downloadWebDemoWorkspaceZip(state);
  }, [state]);

  if (!displayedTree) return null;

  return (
    <nav
      ref={navRef}
      className={`sidebar${state.sidebarCollapsed ? " is-collapsed" : ""}${cursorMode ? " is-cursor-mode" : ""}${state.settings.bookmarksEnabled ? " has-bookmarks-feature" : ""}${isRevisionMode ? " is-revision-workspace" : ""}`}
      id="sidebar"
      aria-label={cursorMode ? t.ui.fileNavigationCursorMode : t.ui.fileNavigation}
    >
      <SidebarTabsHeader
        activeTab={state.sidebarActiveTab}
        tabs={visibleTabs}
        searchStatus={searchStatus}
        onSelect={(tab) => dispatch({ type: 'SET_SIDEBAR_ACTIVE_TAB', tab })}
        onDownloadWorkspaceZip={canDownloadWorkspaceZip ? handleDownloadWorkspaceZip : undefined}
        downloadWorkspaceLabel={t.sidebar.downloadWorkspaceZip}
      />

      <div className={`sidebar__tab-panel${isFiles ? ` is-active is-${slideDirection}` : " is-hidden"}`}>
        <div className="sidebar__header-fields">
          <div className="sidebar__search">
            <SearchIcon size={15} />
            <input type="text" placeholder={t.sidebar.filterPlaceholder} autoComplete="off" value={filter} onChange={onFilterChange} aria-label={t.sidebar.filterAriaLabel} />
          </div>
          {!isRevisionMode && (
            <>
              <div className="sidebar__files-second-row">
                <SidebarScopeControls editing={scopeFocusEditing} hasEntry={hasScopeEntry} count={scopeFocusCount} total={allFilePaths.length} allSelected={allFilesSelected} labels={{ focus: t.sidebar.scopeFocus, applyFocus: t.sidebar.applyScopeFocus, clear: t.sidebar.clearScopeFocus, checkAll: t.sidebar.checkAll, uncheckAll: t.sidebar.uncheckAll }} onToggleEditing={() => { fileOps.exitSelection(); setScopeFocusEditing((editing) => !editing); }} onToggleAll={toggleAllScopeFiles} onClear={clearScopeFocus} />
              </div>
              {fileOps.selectionToolbar ?? <SidebarFilesActions leftActions={fileOps.createActions} canLocate={Boolean(displayedCurrentFile)} hasPins={hasPins} workspaceKey={scopeKey} locateLabel={t.tooltips.locateFile} clearPinsLabel={t.sidebar.clearPinnedItems} clearPinsConfirmBody={t.sidebar.clearPinnedItemsConfirmBody} cancelLabel={t.bookmarks.cancel} sortLabel={t.sidebar.sortFiles} sortNameAscLabel={t.sidebar.sortNameAsc} sortNameDescLabel={t.sidebar.sortNameDesc} sortModifiedDescLabel={t.sidebar.sortModifiedDesc} sortModifiedAscLabel={t.sidebar.sortModifiedAsc} collapseLabel={t.sidebar.collapseAllFolders} expandLabel={t.sidebar.expandAllFolders} locateShortcut={getEnabledShortcut(state.settings, 'locateFile')} sortMode={sortMode} onLocate={scrollToActiveFile} onClearPins={clearPins} onSortChange={setSortMode} onCollapseAll={fileOps.collapseAll} onExpandAll={expandAllFolders} />}
            </>
          )}
        </div>
        <div className="sidebar__tree sidebar__tree--from-left" id="sidebarTree" role="tree" ref={treeRef} onScroll={handleScroll} onClick={fileOps.onTreeClick} onKeyDown={fileOps.entryActions.onTreeKeyDown}>
          <SidebarTreeEntryContext.Provider value={treeEntryContextValue}>
          {fileOps.entryActions.deleteDialog}
          {fileOps.rootInput}
          {orderedRootItems.map((item) => item.kind === "file" ? (
            <FileNode key={item.key} file={item.file} scopeFocus={displayedScopeFocus} ordering={displayedTreeOrdering} cursorMode={cursorMode} cursorItemId={cursorItemId} onRequestItemMenu={isRevisionMode ? undefined : handleRequestItemMenu} canRequestItemMenu={canRequestItemMenu} openMenuPath={itemMenu?.path ?? null} itemActionsLabel={isRevisionMode ? undefined : t.sidebarItemActions} pinnedLabel={t.sidebar.pinned} onNavigate={isRevisionMode ? openRevisionFile : undefined} />
          ) : (
            <FolderNodeView key={item.key} node={item.folder} filter={filter} scopeFocus={displayedScopeFocus} ordering={displayedTreeOrdering} cursorMode={cursorMode} cursorItemId={cursorItemId} onRequestItemMenu={isRevisionMode ? undefined : handleRequestItemMenu} canRequestItemMenu={canRequestItemMenu} openMenuPath={itemMenu?.path ?? null} itemActionsLabel={isRevisionMode ? undefined : t.sidebarItemActions} pinnedLabel={t.sidebar.pinned} activeFolderPaths={activeFolderPaths} locateRequest={locateRequest} expansionCommand={folderExpansionCommand} onNavigate={isRevisionMode ? openRevisionFile : undefined} />
          ))}
          {!hasVisibleTreeItems && <div className="sidebar__empty-scope">{displayedHasScopeEntry ? t.sidebar.noScopeFiles : t.sidebar.noFiles}</div>}
          </SidebarTreeEntryContext.Provider>
        </div>
      </div>

      <div className={`sidebar__tab-panel${isSearch ? ` is-active is-${slideDirection}` : " is-hidden"}`}>
        <SidebarSearch
          isVisible={isSearch}
          selectedFilePaths={isRevisionMode ? undefined : selectedFilePaths}
          hasScopeEntry={isRevisionMode ? false : hasScopeEntry}
          onStatusChange={handleSearchStatus}
          revisionSearch={revisionSearch}
        />
      </div>

      {state.settings.bookmarksEnabled && (
        <div className={`sidebar__tab-panel${isBookmarks ? ` is-active is-${slideDirection}` : " is-hidden"}`}>
          <BookmarksPanel visible={isBookmarks} viewMode={bookmarkViewMode} workspaces={bookmarkWorkspaces} activeWorkspaceKey={activeBookmarkWorkspaceKey} translations={t.bookmarks} onNavigate={onBookmarkNavigate} />
        </div>
      )}

      {historyEnabled && (
        <div className={`sidebar__tab-panel${isHistory ? ` is-active is-${slideDirection}` : " is-hidden"}`}>
          {hasOpenedHistory && (
            <Suspense fallback={<div className="repository-history__status" role="status" />}>
              <RepositoryHistoryPanel visible={isHistory} language={currentLang} hasWorkspace={Boolean(state.workspacePath || state.workspaceName)} />
            </Suspense>
          )}
        </div>
      )}

      {!isRevisionMode && itemMenu && navRef.current && itemMenuItems.length > 0 && (
        <SidebarItemMenu
          anchor={itemMenu.anchor}
          sidebar={navRef.current}
          menuLabel={t.sidebarItemActions.replace("{name}", itemMenu.path.split(/[\\/]/).filter(Boolean).pop() ?? itemMenu.path)}
          items={itemMenuItems}
          onClose={() => setItemMenu(null)}
        />
      )}
    </nav>
  );
}
