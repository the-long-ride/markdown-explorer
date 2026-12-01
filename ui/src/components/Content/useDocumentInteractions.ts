import { useEffect, useRef, type MutableRefObject, type RefObject } from "react";
import { attachContentScrollHandler, attachScrollFlushOnHide, syncStickyTableHeaders } from "./contentUtils";
import { installMermaidContentLifecycle } from "./mermaidContentLifecycle";
import { scheduleContentEnhancements } from "./scheduleContentEnhancements";
import { applyPreviewActionTranslations, type PreviewActionLabels } from "../../dom/htmlPreviewActions";
import type { HeadingSectionState } from "./enhancements/headingSectionState";
import { getWorkspaceScopeKey } from "../../contexts/contentTabState";
import { createDocumentClickHandler } from "./documentClickHandler";
import { createDocumentContextMenuHandler } from "./documentContextMenuHandler";
import { attachDocumentTouchActionSheets } from "../../mobile/touchContextMenus";
import { useMobileWebViewport } from "../../mobile/viewportMode";
import type { DocumentInteractionCallbacks, DocumentInteractionDocument } from "./documentInteractionTypes";
import { createHeadingSectionInteractions } from "./headingSectionInteractions";
import {
  createScrollPersistHandler,
  createTrackedHeadingSections,
  restoreScrollPosition,
  useReadingProgressPersistence,
} from "./useReadingProgressPersistence";

export interface DocumentScrollMemory {
  positions: MutableRefObject<Record<string, number>>;
  lastFileRef: MutableRefObject<string | null>;
  lastVersionRef: MutableRefObject<number | null>;
}

export interface DocumentInteractionArgs extends DocumentInteractionCallbacks {
  state: any;
  document: DocumentInteractionDocument;
  bodyRef: RefObject<HTMLElement | null>;
  scrollRef: RefObject<HTMLDivElement | null>;
  bridge: any;
  previewLabels: PreviewActionLabels;
  scrollMemory?: DocumentScrollMemory;
}

// Post-render wiring for one rendered document root (main view or a split
// pane): enhancements, heading sections, click/context-menu delegation,
// sticky table headers and reading-progress persistence.
export function useDocumentInteractions({
  state,
  document: doc,
  bodyRef,
  scrollRef,
  bridge,
  previewLabels,
  scrollMemory,
  onImageClick,
  navigate,
  onOpenHtmlModal,
  onOpenLinkMenu,
  onBookmarkContextMenu,
  onBookmarkElement,
  onActionError,
}: DocumentInteractionArgs) {
  const touchViewport = useMobileWebViewport(state?.appRuntime);
  const workspaceKey = getWorkspaceScopeKey(state.workspacePath, state.workspaceName);
  const { rememberHeadingsFor } = useReadingProgressPersistence(workspaceKey);
  const mermaidRunIdRef = useRef(0);
  const lastMermaidAppearanceKeyRef = useRef<string | null>(null);
  const headingStateByFileRef = useRef<Map<string, HeadingSectionState>>(new Map());

  useEffect(() => {
    const body = bodyRef.current;
    if (!body || doc.disabled) return;

    const persistReadingProgress = doc.persistReadingProgress !== false;
    const headingSections = persistReadingProgress
      ? createTrackedHeadingSections({
          body,
          currentFile: doc.filePath,
          defaultExpanded: state.defaultExpanded !== false,
          stateByFile: headingStateByFileRef.current,
          workspaceKey,
          onPersist: rememberHeadingsFor,
        })
      : createHeadingSectionInteractions({
          body,
          currentFile: doc.filePath,
          defaultExpanded: state.defaultExpanded !== false,
          stateByFile: headingStateByFileRef.current,
        });

    applyPreviewActionTranslations(body, previewLabels);

    const callbacks = { onImageClick, navigate, onOpenHtmlModal, onOpenLinkMenu, onBookmarkContextMenu, onActionError };
    const handleContextMenu = createDocumentContextMenuHandler({ body, filePath: doc.filePath, callbacks });

    const scrollContainer = scrollRef.current;
    const persistScroll = persistReadingProgress
      ? createScrollPersistHandler(scrollRef, workspaceKey, doc.filePath)
      : null;
    const syncSticky = () => syncStickyTableHeaders(scrollContainer);
    const handleScroll = () => { syncSticky(); persistScroll?.persist(); };
    const detachScrollHandler = attachContentScrollHandler(scrollContainer, handleScroll);
    const detachScrollFlushOnHide = persistScroll ? attachScrollFlushOnHide(persistScroll.flush) : null;
    window.addEventListener("resize", syncSticky);

    const handleClick = createDocumentClickHandler({
      body, filePath: doc.filePath, appRuntime: state.appRuntime, bridge, previewLabels, headingSections, callbacks,
    });
    body.addEventListener("click", handleClick);
    body.addEventListener("contextmenu", handleContextMenu);
    const detachTouchActionSheets = attachDocumentTouchActionSheets({
      body,
      filePath: doc.filePath,
      language: state.settings?.language || "en",
      enabled: touchViewport.isTouchWeb,
      onInspectMedia: onImageClick,
      onCopyText: (text) => { void bridge?.copyToClipboard?.(text); },
      onBookmarkElement,
      onLinkContextMenu: (anchor) => {
        const rect = anchor.getBoundingClientRect();
        return !anchor.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: rect.left, clientY: rect.bottom }));
      },
    });

    if (scrollMemory) {
      restoreScrollPosition({
        scrollRef, positions: scrollMemory.positions.current, workspaceKey,
        currentFile: doc.filePath, renderVersion: doc.renderVersion,
        lastFileRef: scrollMemory.lastFileRef, lastVersionRef: scrollMemory.lastVersionRef,
      });
    }
    syncSticky();

    return () => {
      detachTouchActionSheets();
      body.removeEventListener("click", handleClick);
      body.removeEventListener("contextmenu", handleContextMenu);
      window.removeEventListener("resize", syncSticky);
      headingSections.dispose();
      detachScrollHandler?.(); detachScrollFlushOnHide?.();
      persistScroll?.flush();
    };
  }, [doc.renderVersion, doc.filePath, doc.disabled, doc.rootId, doc.persistReadingProgress,
    onImageClick, navigate, scrollRef, bridge, previewLabels, onOpenHtmlModal, onOpenLinkMenu,
    onBookmarkContextMenu, onBookmarkElement, onActionError, state.appRuntime, state.defaultExpanded, touchViewport.isTouchWeb]);

  useEffect(() => {
    const body = bodyRef.current;
    if (!body || doc.disabled) return;

    const scrollContainer = scrollRef.current;
    const handleScroll = () => syncStickyTableHeaders(scrollContainer);
    handleScroll();
    const startEnhancements = () => scheduleContentEnhancements({
      body, state, scrollRef, handleScroll, mermaidRunIdRef,
    });
    return installMermaidContentLifecycle({
      body,
      scroll: scrollContainer,
      state,
      previousAppearanceKeyRef: lastMermaidAppearanceKeyRef,
      runIdRef: mermaidRunIdRef,
      startEnhancements,
    });
  }, [doc.renderVersion, doc.filePath, doc.disabled, doc.rootId, state.theme, state.themeStyle,
    state.settings.activeCustomThemeId, state.settings.customThemes, state.settings.fontBindings]);
}
