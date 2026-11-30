import type { MindMapViewMode, SavedGraphViewState } from '../mindmap/types';

export interface OpenedFromGraphOrigin {
  readonly filePath: string;
  readonly label: string;
}

export interface NavigationHistoryEntry {
  readonly fsPath: string;
  readonly viewMode: MindMapViewMode;
  readonly graphState?: SavedGraphViewState;
  readonly openedFromGraph?: OpenedFromGraphOrigin;
}

export interface NavigationHistoryState {
  stack: NavigationHistoryEntry[];
  index: number;
  isNavigatingHistory: boolean;
}

export function createHistoryState(): NavigationHistoryState {
  return { stack: [], index: -1, isNavigatingHistory: false };
}

export function getCurrentHistoryEntry(history: NavigationHistoryState): NavigationHistoryEntry | null {
  if (history.index < 0 || history.index >= history.stack.length) return null;
  return history.stack[history.index] ?? null;
}

export function pushHistoryPath(history: NavigationHistoryState, fsPath: string): boolean {
  const current = getCurrentHistoryEntry(history);
  if (history.isNavigatingHistory) {
    history.isNavigatingHistory = false;
    return false;
  }
  if (current && current.fsPath === fsPath) return false;
  history.stack = history.stack.slice(0, history.index + 1);
  history.stack.push({ fsPath, viewMode: 'page' });
  history.index = history.stack.length - 1;
  return true;
}

export function updateHistoryViewMode(
  history: NavigationHistoryState,
  fsPath: string | null,
  viewMode: MindMapViewMode,
): boolean {
  const current = getCurrentHistoryEntry(history);
  if (current) {
    if (current.viewMode === viewMode) return false;
    history.stack[history.index] = {
      ...current,
      viewMode,
      openedFromGraph: viewMode === 'graph' ? undefined : current.openedFromGraph,
    };
    return true;
  }
  if (!fsPath) return false;
  history.stack = [{ fsPath, viewMode }];
  history.index = 0;
  return true;
}

export function updateHistoryGraphState(
  history: NavigationHistoryState,
  fsPath: string | null,
  graphState: SavedGraphViewState,
): void {
  const current = getCurrentHistoryEntry(history);
  if (current) {
    history.stack[history.index] = { ...current, graphState };
    return;
  }
  if (!fsPath) return;
  history.stack = [{ fsPath, viewMode: 'graph', graphState }];
  history.index = 0;
}

export function pushLeafFromGraph(
  history: NavigationHistoryState,
  originPath: string | null,
  originLabel: string,
  originGraphState: SavedGraphViewState,
  leafPath: string,
  openAsGraph: boolean,
): boolean {
  const current = getCurrentHistoryEntry(history);
  const resolvedOriginPath = current?.fsPath ?? originPath;
  if (resolvedOriginPath) {
    if (current) {
      history.stack[history.index] = {
        ...current,
        viewMode: 'graph',
        graphState: originGraphState,
      };
    } else {
      history.stack = [{
        fsPath: resolvedOriginPath,
        viewMode: 'graph',
        graphState: originGraphState,
      }];
      history.index = 0;
    }
  }

  history.stack = history.stack.slice(0, history.index + 1);
  history.stack.push({
    fsPath: leafPath,
    viewMode: openAsGraph ? 'graph' : 'page',
    openedFromGraph: !openAsGraph && resolvedOriginPath
      ? { filePath: resolvedOriginPath, label: originLabel }
      : undefined,
  });
  history.index = history.stack.length - 1;
  history.isNavigatingHistory = resolvedOriginPath !== leafPath;
  return true;
}

export function stepHistoryBack(history: NavigationHistoryState): NavigationHistoryEntry | null {
  if (history.index <= 0) return null;
  const previous = history.stack[history.index];
  history.index -= 1;
  const target = history.stack[history.index];
  history.isNavigatingHistory = Boolean(previous && target && previous.fsPath !== target.fsPath);
  return target ?? null;
}

export function stepHistoryForward(history: NavigationHistoryState): NavigationHistoryEntry | null {
  if (history.index >= history.stack.length - 1) return null;
  const previous = history.stack[history.index];
  history.index += 1;
  const target = history.stack[history.index];
  history.isNavigatingHistory = Boolean(previous && target && previous.fsPath !== target.fsPath);
  return target ?? null;
}
