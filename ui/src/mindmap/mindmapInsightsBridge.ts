import { useSyncExternalStore } from 'react';
import type { WorkspaceInsightsSnapshot } from '../insights';

let currentSnapshot: WorkspaceInsightsSnapshot | null = null;
const listeners = new Set<() => void>();

export function publishMindMapInsightsSnapshot(snapshot: WorkspaceInsightsSnapshot | null): void {
  if (currentSnapshot === snapshot) return;
  currentSnapshot = snapshot;
  listeners.forEach((listener) => listener());
}

export function getMindMapInsightsSnapshot(): WorkspaceInsightsSnapshot | null {
  return currentSnapshot;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useMindMapInsightsSnapshot(): WorkspaceInsightsSnapshot | null {
  return useSyncExternalStore(subscribe, getMindMapInsightsSnapshot, () => null);
}
