import { memo, useEffect, useRef, type MouseEvent as ReactMouseEvent, type RefObject } from 'react';
import { applyPreviewActionTranslations } from '../../dom/htmlPreviewActions';
import { getTranslations } from '../../contexts/translations';
import type { MindMapTranslations } from '../../mindmap/mindmapTranslations';
import type { MindMapLeafNode, MindMapSectionNode } from '../../mindmap/types';
import { attachContentScrollHandler, isWorkspaceNavigationHref, syncStickyTableHeaders } from '../Content/contentUtils';
import { useDocumentEnvironment } from '../Content/DocumentEnvironmentContext';
import { findDocumentMediaTarget } from '../Content/documentMediaTarget';
import { createHeadingSectionInteractions } from '../Content/headingSectionInteractions';
import { installMermaidContentLifecycle } from '../Content/mermaidContentLifecycle';
import { scheduleContentEnhancements } from '../Content/scheduleContentEnhancements';

const HtmlSectionBody = memo(function HtmlSectionBody({ html }: { readonly html: string }) {
  return <div dangerouslySetInnerHTML={{ __html: html }} />;
});

export interface MindMapReaderContentProps {
  readonly section: MindMapSectionNode;
  readonly leaves: readonly MindMapLeafNode[];
  readonly filePath: string;
  readonly theme?: string;
  readonly language?: string;
  readonly labels: MindMapTranslations;
  readonly scrollRef: RefObject<HTMLDivElement | null>;
  readonly onOpenLeaf: (leafPath: string) => void;
}

function resolveDocumentTheme(explicitTheme?: string, envTheme?: string): string {
  return explicitTheme || envTheme || document.documentElement.dataset.theme || 'auto';
}

export function MindMapReaderContent({
  section,
  leaves,
  filePath,
  theme,
  language,
  labels,
  scrollRef,
  onOpenLeaf,
}: MindMapReaderContentProps) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const mermaidRunIdRef = useRef(0);
  const previousAppearanceKeyRef = useRef<string | null>(null);
  const headingStateRef = useRef(new Map());
  const docEnv = useDocumentEnvironment();
  const resolvedTheme = resolveDocumentTheme(theme, docEnv?.state.theme);
  const resolvedLang = language ?? docEnv?.state.settings.language ?? 'en';

  useEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    body.querySelectorAll('a[data-mdn-target][onclick]').forEach((anchor) => anchor.removeAttribute('onclick'));

    const translations = getTranslations(resolvedLang);
    applyPreviewActionTranslations(body, translations.previewActions);

    const headingSections = createHeadingSectionInteractions({
      body,
      currentFile: `${filePath}#${section.anchorId}`,
      defaultExpanded: true,
      stateByFile: headingStateRef.current,
    });

    if (typeof requestAnimationFrame !== 'function' || typeof MutationObserver !== 'function') {
      return () => headingSections.dispose();
    }

    const enhancementState = docEnv?.state ?? { theme: resolvedTheme };
    const scrollContainer = scrollRef.current;
    const handleScroll = () => syncStickyTableHeaders(scrollContainer);
    const detachScrollHandler = attachContentScrollHandler(scrollContainer, handleScroll);
    window.addEventListener('resize', handleScroll);
    handleScroll();
    const startEnhancements = () =>
      scheduleContentEnhancements({
        body,
        state: enhancementState,
        scrollRef,
        handleScroll,
        mermaidRunIdRef,
      });
    const disposeMermaid = installMermaidContentLifecycle({
      body,
      scroll: scrollRef.current,
      state: enhancementState,
      previousAppearanceKeyRef,
      runIdRef: mermaidRunIdRef,
      startEnhancements,
    });

    return () => {
      disposeMermaid();
      headingSections.dispose();
      detachScrollHandler?.();
      window.removeEventListener('resize', handleScroll);
    };
  }, [docEnv?.state, filePath, resolvedLang, resolvedTheme, scrollRef, section.anchorId, section.htmlSlice]);

  const handleBodyClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    const rawTarget = event.target as Node | null;
    const target = (rawTarget instanceof Element ? rawTarget : rawTarget?.parentElement) as HTMLElement | null;
    if (!target) return;

    const media = findDocumentMediaTarget(target, (img) => Boolean(img.closest('.mdn-body')));
    if (media && docEnv?.onImageClick) {
      docEnv.onImageClick(media);
      return;
    }

    const anchor = target.closest<HTMLAnchorElement>('a[href], a[data-mdn-target]');
    if (!anchor) return;
    const href = anchor.dataset.mdnTarget ?? anchor.getAttribute('href') ?? '';
    if (isWorkspaceNavigationHref(href)) {
      event.preventDefault();
      event.stopPropagation();
      const matchedLeaf = leaves.find((leaf) =>
        href.endsWith(leaf.relativePath) || leaf.relativePath.endsWith(href.replace(/^\.\//, '')),
      );
      if (matchedLeaf) onOpenLeaf(matchedLeaf.path);
      else if (docEnv?.navigate) docEnv.navigate(href);
      else onOpenLeaf(href);
    } else if (href.startsWith('#') && href.length > 1) {
      event.preventDefault();
      const targetId = decodeURIComponent(href.slice(1));
      const el = bodyRef.current?.querySelector<HTMLElement>(`[id="${CSS.escape(targetId)}"]`);
      el?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="mindmap-reader__scroll" ref={scrollRef}>
      <div
        ref={bodyRef}
        className="mdn-body mindmap-reader__body"
        data-file-path={filePath}
        onClick={handleBodyClick}
      >
        <HtmlSectionBody html={section.htmlSlice} />
      </div>

      {leaves.length > 0 && (
        <div className="mindmap-reader__leaves">
          <span className="mindmap-reader__leaves-label">{labels.connectedLeaves}</span>
          <div className="mindmap-reader__leaf-chips">
            {leaves.map((leaf) => (
              <button
                key={leaf.id}
                type="button"
                className={`mindmap-reader__leaf-chip mindmap-reader__leaf-chip--${leaf.kind}`}
                onClick={() => onOpenLeaf(leaf.path)}
              >
                <span className="mindmap-reader__leaf-badge">{leaf.badge}</span>
                <span>{leaf.title}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
