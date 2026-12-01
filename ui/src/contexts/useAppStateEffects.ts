import { useEffect, useRef, type MutableRefObject } from 'react';
import {
  normalizeDesktopViewMode,
  normalizeKeybindings,
  normalizeKeybindingsForRuntime,
  normalizeThemeMode,
  normalizeThemeStyle,
} from './appStateConstants';
import {
  applyCustomThemeToRoot,
  getActiveCustomTheme,
  normalizeActiveCustomThemeId,
  normalizeCustomThemes,
} from '../theme/customThemes';
import type { HostMessage, PersistedState, WebviewMessage } from '../types';
import {
  normalizePathKey,
  type Action,
  type AppState,
  type PendingHtmlPreviewNavigation,
} from './appStateReducer';
import { acceptsWorkspaceHostMessage, clearWorkspaceOperation } from '../desktop/workspaceOperations';
import { normalizeMaxPinnedItems } from '../components/Sidebar/sidebarWorkspacePreferences';
import { applyDesktopTypography } from '../desktop/fonts/applyDesktopTypography';
import { migrateDesktopFontBindings } from '../desktop/fonts/fontModel';
import { dispatchActionNotice } from '../utils/actionNotice';
import { getTranslations } from './translations';

type AppStateEffectsArgs = {
  bridge: {
    getState: <T>() => T | null | undefined;
    setState: <T>(state: T) => void;
    onMessage: (handler: (msg: HostMessage) => void) => () => void;
    postMessage: (message: WebviewMessage) => void;
  };
  dispatch: React.Dispatch<Action>;
  state: AppState;
  isDesktop: boolean;
  shouldLogPerf: boolean;
  pendingHtmlPreviewNavigationRef: MutableRefObject<PendingHtmlPreviewNavigation | null>;
};

export function useAppStateEffects({
  bridge,
  dispatch,
  state,
  isDesktop,
  shouldLogPerf,
  pendingHtmlPreviewNavigationRef,
}: AppStateEffectsArgs) {
  const readyId = useRef(globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`);
  // Load persisted settings on mount
  useEffect(() => {
    const saved = bridge.getState<PersistedState>();
    if (saved) {
      const customThemes = normalizeCustomThemes(saved.customThemes);
      const activeCustomThemeId = normalizeActiveCustomThemeId(saved.activeCustomThemeId, customThemes);
      dispatch({
        type: 'UPDATE_SETTINGS',
        settings: {
          showTitle: saved.showTitle === true,
          defaultHtmlPreview: saved.defaultHtmlPreview !== false,
          allowUpstreamHtmlPreview: saved.allowUpstreamHtmlPreview === true,
          defaultCsvPreview: saved.defaultCsvPreview !== false,
          fileTabs: saved.fileTabs !== false,
          bookmarksEnabled: saved.bookmarksEnabled !== false,
          insightsEnabled: saved.insightsEnabled === true,
          documentConversion: saved.documentConversion === true,
          historySidebarEnabled: saved.historySidebarEnabled === true,
          markdownEditingEnabled: saved.markdownEditingEnabled !== false,
          graphCardsEnabled: saved.graphCardsEnabled !== false,
          scopeFocus: saved.scopeFocus ?? {},
          searchScopeFocus: saved.searchScopeFocus ?? {},
          sidebarPinnedItems: saved.sidebarPinnedItems ?? {},
          sidebarSortModes: saved.sidebarSortModes ?? {},
          maxPinnedItems: normalizeMaxPinnedItems(saved.maxPinnedItems),
          desktopViewMode: normalizeDesktopViewMode(saved.desktopViewMode),
          tableColumnAlignment: saved.tableColumnAlignment === 'left' || saved.tableColumnAlignment === 'center' || saved.tableColumnAlignment === 'right' || saved.tableColumnAlignment === 'intelligent' ? saved.tableColumnAlignment : 'intelligent',
          fontBindings: migrateDesktopFontBindings(saved.fontBindings, saved.appFont, saved.codeFont),
          keybindings: normalizeKeybindings(saved.keybindings, isDesktop),
          disabledKeybindings: saved.disabledKeybindings ?? {},
          language: saved.language || 'en',
          customThemes,
          activeCustomThemeId,
        },
      });
      if (saved.theme) {
        dispatch({ type: 'SET_THEME', theme: normalizeThemeMode(saved.theme) });
      }
      if (activeCustomThemeId) {
        dispatch({ type: 'SELECT_CUSTOM_THEME', themeId: activeCustomThemeId });
      } else if (saved.themeStyle) {
        dispatch({
          type: 'SET_THEME_STYLE',
          themeStyle: normalizeThemeStyle(saved.themeStyle),
        });
      }
    }
  }, [bridge, isDesktop]);

  // Listen for host messages
  useEffect(() => {
    const unsub = bridge.onMessage((msg) => {
      const workspaceScopedCommands = new Set([
        'readyAck',
        'workspaceFilesChanged',
        'currentFileChanged',
        'renderContent',
        'workspaceUnavailable',
        'setLoading',
        'workspaceScanProgress',
      ]);
      if (workspaceScopedCommands.has(msg.command) && !acceptsWorkspaceHostMessage(msg)) {
        return;
      }
      switch (msg.command) {
        case 'restorePersistedState': {
          const localPersisted = bridge.getState<PersistedState>();
          bridge.setState<PersistedState>({
            ...localPersisted,
            ...msg.state,
            repositoryRevisionSelections:
              msg.state?.repositoryRevisionSelections ?? localPersisted?.repositoryRevisionSelections,
            fileHistoryView: msg.state?.fileHistoryView ?? localPersisted?.fileHistoryView,
            fileHistoryLayout: msg.state?.fileHistoryLayout ?? localPersisted?.fileHistoryLayout,
          });
          dispatch({ type: 'RESTORE_PERSISTED_STATE', persistedState: msg.state });
          bridge.postMessage({ command: 'stateHydrated' });
          break;
        }
        case 'readyAck':
          // Check saved appearance state because mount effects can race host ready.
          const savedAppearance = bridge.getState<PersistedState>();
          dispatch({
            type: 'READY_ACK',
            fileList: msg.fileList,
            tree: msg.tree,
            theme: normalizeThemeMode(savedAppearance?.theme ?? msg.theme),
            themeStyle: normalizeThemeStyle(savedAppearance?.themeStyle ?? msg.themeStyle),
            defaultExpanded: msg.defaultExpanded,
            workspaceName: msg.workspaceName,
            workspacePath: msg.workspacePath,
            recentWorkspaces: msg.recentWorkspaces,
            appVersion: msg.appVersion,
            appRuntime: msg.appRuntime,
            hostPlatform: msg.hostPlatform,
            hostArch: msg.hostArch,
            canInstallUpdates: msg.canInstallUpdates,
            documentConversionEnabled: msg.documentConversionEnabled,
            isMaximized: msg.isMaximized,
          });
          break;
        case 'workspaceFilesChanged':
          dispatch({
            type: 'WORKSPACE_FILES_CHANGED',
            fileList: msg.fileList,
            tree: msg.tree,
            workspaceName: msg.workspaceName,
            workspacePath: msg.workspacePath,
            documentConversionEnabled: msg.documentConversionEnabled,
          });
          break;
        case 'currentFileChanged':
          dispatch({ type: 'CURRENT_FILE_CHANGED', filePath: msg.filePath });
          break;
        case 'recentWorkspacesChanged':
          dispatch({
            type: 'RECENT_WORKSPACES_CHANGED',
            recentWorkspaces: msg.recentWorkspaces,
          });
          break;
        case 'renderContent': {
          const pendingHtmlPreview = pendingHtmlPreviewNavigationRef.current;
          const matchesPendingPreview = Boolean(
            pendingHtmlPreview &&
            msg.filePath &&
            normalizePathKey(pendingHtmlPreview.filePath) === normalizePathKey(msg.filePath),
          );
          dispatch({
            type: 'RENDER_CONTENT',
            msg,
            htmlPreviewOverride: matchesPendingPreview ? pendingHtmlPreview?.enabled : undefined,
          });
          if (matchesPendingPreview) pendingHtmlPreviewNavigationRef.current = null;
          break;
        }
        case 'navNotFound':
          pendingHtmlPreviewNavigationRef.current = null;
          dispatch({ type: 'NAV_NOT_FOUND', href: msg.href });
          break;
        case 'workspaceUnavailable':
          pendingHtmlPreviewNavigationRef.current = null;
          dispatch({
            type: 'WORKSPACE_UNAVAILABLE',
            workspacePath: msg.workspacePath,
            workspaceName: msg.workspaceName,
            reason: msg.reason,
            recentWorkspaces: msg.recentWorkspaces,
            appVersion: msg.appVersion,
            appRuntime: msg.appRuntime,
            hostPlatform: msg.hostPlatform,
            hostArch: msg.hostArch,
            canInstallUpdates: msg.canInstallUpdates,
            isMaximized: msg.isMaximized,
          });
          break;
        case 'setLoading':
          dispatch({ type: 'SET_LOADING', label: msg.label, detail: msg.detail });
          break;
        case 'workspaceScanProgress':
          dispatch({
            type: 'WORKSPACE_SCAN_PROGRESS',
            scannedFiles: msg.scannedFiles,
            active: msg.active,
          });
          break;
        case 'desktopFontsResult':
          dispatch({ type: 'SET_DESKTOP_FONTS', fonts: msg.fonts, requestId: msg.requestId, importedId: msg.importedId, error: msg.error });
          break;
        case 'chartPngSaveResult': {
          // The onMessage closure intentionally avoids state deps, so read the
          // persisted language preference — same pattern as savedAppearance.
          // Image-save callers pass a requestId and await this event to drive
          // their own notice; skip their events so the host outcome shows up
          // exactly once. Events without a requestId come from the chart
          // context-menu save and are toasted here as before.
          if (msg.requestId) break;
          const savedNotice = bridge.getState<PersistedState>();
          const labels = getTranslations(savedNotice?.language || 'en').rendererUi;
          if (msg.ok) dispatchActionNotice(labels.chartSaveSuccess, 'success');
          else dispatchActionNotice(labels.chartSaveFailed, 'error');
          break;
        }
        case 'updateStateChanged':
          dispatch({ type: 'SET_UPDATE_STATE', updateState: msg.state });
          break;
        case 'window-state-changed':
          dispatch({ type: 'SET_MAXIMIZED', isMaximized: msg.isMaximized });
          break;
      }
    });

    const saved = bridge.getState<PersistedState>();
    clearWorkspaceOperation();
    if (shouldLogPerf) {
      performance.mark('renderer:ready-post');
      console.info('[perf] mark renderer:ready-post');
    }
    bridge.postMessage({
      command: 'ready',
      readyId: readyId.current,
      documentConversionEnabled:
        typeof saved?.documentConversion === 'boolean'
          ? saved.documentConversion
          : undefined,
    });

    return unsub;
  }, [bridge, pendingHtmlPreviewNavigationRef, shouldLogPerf]);

  // Sync theme to document
  useEffect(() => {
    const activeCustomTheme = getActiveCustomTheme(state.settings);
    const resolvedStyle = activeCustomTheme?.baseStyle ?? state.themeStyle;

    document.documentElement.dataset.theme = state.theme;
    document.documentElement.dataset.themeStyle = resolvedStyle;
    applyCustomThemeToRoot(document.documentElement, activeCustomTheme, state.theme);

    if (state.theme !== 'auto') {
      return;
    }
    const media = window.matchMedia?.('(prefers-color-scheme: light)');
    if (!media) {
      return;
    }
    const handleChange = () => {
      applyCustomThemeToRoot(
        document.documentElement,
        getActiveCustomTheme(state.settings),
        state.theme,
      );
    };
    media.addEventListener('change', handleChange);
    return () => {
      media.removeEventListener('change', handleChange);
    };
  }, [state.settings, state.theme, state.themeStyle]);

  useEffect(() => {
    const tableAlign = state.settings.tableColumnAlignment ?? 'intelligent';
    document.documentElement.dataset.tableAlign = tableAlign;
    document.documentElement.style.setProperty(
      '--mdn-table-default-align',
      tableAlign === 'intelligent' ? 'left' : tableAlign,
    );
  }, [state.settings.tableColumnAlignment]);

  // Persist settings on change without dropping repository-scoped view state.
  useEffect(() => {
    const currentPersisted = bridge.getState<PersistedState>();
    bridge.setState<PersistedState>({
      ...currentPersisted,
      showTitle: state.settings.showTitle,
      defaultHtmlPreview: state.settings.defaultHtmlPreview,
      allowUpstreamHtmlPreview: state.settings.allowUpstreamHtmlPreview,
      defaultHtmlCodeBlockPreview: state.settings.defaultHtmlCodeBlockPreview,
      defaultCsvPreview: state.settings.defaultCsvPreview,
      fileTabs: state.settings.fileTabs,
      bookmarksEnabled: state.settings.bookmarksEnabled,
      insightsEnabled: state.settings.insightsEnabled,
      documentConversion: state.settings.documentConversion,
      historySidebarEnabled: state.settings.historySidebarEnabled,
      markdownEditingEnabled: state.settings.markdownEditingEnabled,
      graphCardsEnabled: state.settings.graphCardsEnabled,
      scopeFocus: state.settings.scopeFocus,
      searchScopeFocus: state.settings.searchScopeFocus,
      sidebarPinnedItems: state.settings.sidebarPinnedItems,
      sidebarSortModes: state.settings.sidebarSortModes,
      maxPinnedItems: normalizeMaxPinnedItems(state.settings.maxPinnedItems),
      desktopViewMode: state.settings.desktopViewMode,
      tableColumnAlignment: state.settings.tableColumnAlignment,
      fontBindings: migrateDesktopFontBindings(state.settings.fontBindings),
      keybindings: state.settings.keybindings,
      disabledKeybindings: state.settings.disabledKeybindings,
      sidebarCollapsed: state.sidebarCollapsed,
      theme: state.theme,
      themeStyle: state.themeStyle,
      language: state.settings.language,
      customThemes: state.settings.customThemes,
      activeCustomThemeId: state.settings.activeCustomThemeId,
      repositoryRevisionSelections: currentPersisted?.repositoryRevisionSelections,
      fileHistoryView: currentPersisted?.fileHistoryView,
      fileHistoryLayout: currentPersisted?.fileHistoryLayout,
    });
  }, [bridge, state.settings, state.sidebarCollapsed, state.theme, state.themeStyle]);

  useEffect(() => {
    const normalized = normalizeKeybindingsForRuntime(state.settings.keybindings, state.appRuntime);
    if (JSON.stringify(normalized) === JSON.stringify(state.settings.keybindings)) return;
    dispatch({ type: 'UPDATE_SETTINGS', settings: { keybindings: normalized } });
  }, [dispatch, state.appRuntime, state.settings.keybindings]);

  useEffect(() => {
    const typographyRuntime = state.appRuntime === 'desktop' || state.appRuntime === 'tauri' || state.appRuntime === 'vscode' || state.appRuntime === 'web';
    if (!typographyRuntime) return;
    bridge.postMessage({ command: 'listDesktopFonts', requestId: `startup-${Date.now()}` });
  }, [bridge, state.appRuntime]);

  useEffect(() => {
    const typographyRuntime = state.appRuntime === 'desktop' || state.appRuntime === 'tauri' || state.appRuntime === 'vscode' || state.appRuntime === 'web';
    applyDesktopTypography(
      document,
      { fontBindings: state.settings.fontBindings },
      state.desktopFonts,
      typographyRuntime,
    );
  }, [state.appRuntime, state.desktopFonts, state.settings.fontBindings]);

  // Actions

}
