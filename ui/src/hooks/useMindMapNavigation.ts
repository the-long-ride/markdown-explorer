import { useCallback, useEffect } from 'react';
import { useAppState } from '../contexts/AppStateContext';
import { useNavigation } from '../contexts/NavigationContext';
import { documentSessionKey, type MarkdownEditMode } from '../editor/documentSession';
import type { MindMapViewMode } from '../mindmap/types';

export function useMindMapNavigation() {
  const { state, closeSplitView, setDocumentEditMode } = useAppState();
  let navigation: ReturnType<typeof useNavigation> | null = null;
  try {
    navigation = useNavigation();
  } catch {
    navigation = null;
  }
  const viewMode: MindMapViewMode = navigation?.viewMode ?? 'page';
  const setViewMode = navigation?.setViewMode;
  const graphEnabled = state?.settings?.graphCardsEnabled !== false;
  useEffect(() => {
    if (!graphEnabled && viewMode === 'graph') setViewMode?.('page');
  }, [graphEnabled, setViewMode, viewMode]);

  const isMarkdownFile = Boolean(state?.currentFile && /\.mdx?$/i.test(state.currentFile));
  const activeSession = state?.currentFile
    ? state.documentSessions?.[documentSessionKey(state.currentFile)]
    : undefined;

  const selectMindMapMode = useCallback((nextMode: MindMapViewMode) => {
    if (nextMode === 'graph') {
      if (!graphEnabled || !isMarkdownFile || !state?.currentFile) return;
      if (state.splitView?.enabled) closeSplitView?.();
      setViewMode?.('graph');
      return;
    }
    setViewMode?.('page');
  }, [closeSplitView, graphEnabled, isMarkdownFile, setViewMode, state?.currentFile, state?.splitView?.enabled]);

  const selectDocumentEditMode = useCallback((filePath: string, nextEditMode: MarkdownEditMode) => {
    if (viewMode === 'graph') {
      setViewMode?.('page');
    }
    setDocumentEditMode?.(filePath, nextEditMode);
  }, [setDocumentEditMode, setViewMode, viewMode]);

  const effectiveDocumentMode: 'rendered' | 'inline-edit' | 'plain' | 'graph' =
    graphEnabled && viewMode === 'graph' && isMarkdownFile
      ? 'graph'
      : activeSession?.mode ?? 'rendered';

  return {
    viewMode: (graphEnabled && isMarkdownFile ? viewMode : 'page') as MindMapViewMode,
    isMarkdownFile,
    activeSession,
    effectiveDocumentMode,
    selectMindMapMode,
    selectDocumentEditMode,
  };
}
