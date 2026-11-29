import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type WheelEvent as ReactWheelEvent } from 'react';
import { buildDocumentMindMap } from '../../mindmap/buildDocumentMindMap';
import { computeMindMapLayout } from '../../mindmap/mindmapLayouts';
import { getMindMapTranslations } from '../../mindmap/mindmapTranslations';
import type {
  MindMapBounds,
  MindMapCamera,
  MindMapFrame,
  MindMapLayoutPreset,
  MindMapLeafKind,
  MindMapReaderPresentation,
  SavedGraphViewState,
} from '../../mindmap/types';
import type { WorkspaceInsightsSnapshot } from '../../insights';
import type { ContentTab, MdFile, TocEntry } from '../../types';
import { useCssVars } from '../../utils/useCssVars';
import { MindMapCard } from './MindMapCard';
import { MindMapHud } from './MindMapHud';
import { MindMapMinimap } from './MindMapMinimap';
import { MindMapReaderOverlay } from './MindMapReaderOverlay';

const DEFAULT_FILTERS: Record<MindMapLeafKind, boolean> = { linked: true, related: true, sibling: true };

function clampZoom(value: number): number {
  return Math.max(0.25, Math.min(2.2, Math.round(value * 100) / 100));
}

function computeFitCamera(bounds: MindMapBounds, viewport: { width: number; height: number }): MindMapCamera {
  const pad = 48;
  const availW = Math.max(240, viewport.width - pad * 2);
  const availH = Math.max(180, viewport.height - pad * 2);
  const zoom = clampZoom(Math.min(1, availW / Math.max(1, bounds.width), availH / Math.max(1, bounds.height)));
  const x = Math.round((viewport.width - bounds.width * zoom) / 2 - bounds.minX * zoom);
  const y = Math.round((viewport.height - bounds.height * zoom) / 2 - bounds.minY * zoom);
  return { x, y, zoom };
}

function MindMapFrameBox({ frame, label }: { readonly frame: MindMapFrame; readonly label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const vars = useMemo(
    () => ({ '--mm-x': `${frame.x}px`, '--mm-y': `${frame.y}px`, '--mm-w': `${frame.width}px`, '--mm-h': `${frame.height}px` }),
    [frame.height, frame.width, frame.x, frame.y],
  );
  useCssVars(ref, vars);
  return (
    <div ref={ref} className={`mindmap-frame mindmap-frame--${frame.kind}`}>
      <span className="mindmap-frame__label">{label}</span>
    </div>
  );
}

export interface DocumentMindMapViewProps {
  readonly filePath: string;
  readonly relativePath: string;
  readonly markdownSource: string;
  readonly renderedHtml: string;
  readonly toc: readonly TocEntry[];
  readonly frontmatter?: Record<string, unknown>;
  readonly fileList: readonly MdFile[];
  readonly contentTabs?: readonly ContentTab[];
  readonly insightsSnapshot?: WorkspaceInsightsSnapshot | null;
  readonly language?: string;
  readonly theme?: string;
  readonly initialGraphState?: SavedGraphViewState;
  readonly isMobile?: boolean;
  readonly onOpenSectionInPage: (anchorId: string) => void;
  readonly onOpenLeafFile: (leafPath: string, openAsGraph: boolean, snapshot: SavedGraphViewState) => void;
  readonly onGraphStateChange?: (snapshot: SavedGraphViewState) => void;
}

export function DocumentMindMapView({
  filePath,
  relativePath,
  markdownSource,
  renderedHtml,
  toc,
  frontmatter,
  fileList,
  contentTabs,
  insightsSnapshot,
  language,
  theme,
  initialGraphState,
  isMobile = false,
  onOpenSectionInPage,
  onOpenLeafFile,
  onGraphStateChange,
}: DocumentMindMapViewProps) {
  const t = getMindMapTranslations(language);
  const boardRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const [viewportSize, setViewportSize] = useState({ width: 960, height: 620 });

  const mindMap = useMemo(
    () => buildDocumentMindMap({ filePath, relativePath, markdownSource, renderedHtml, toc, frontmatter, fileList, contentTabs, insightsSnapshot, language }),
    [contentTabs, fileList, filePath, frontmatter, insightsSnapshot, language, markdownSource, relativePath, renderedHtml, toc],
  );

  const [layoutPreset, setLayoutPreset] = useState<MindMapLayoutPreset>(initialGraphState?.layoutPreset ?? 'mindmap');
  const [filters, setFilters] = useState<Record<MindMapLeafKind, boolean>>(initialGraphState?.filters ?? DEFAULT_FILTERS);
  const [customOffsets, setCustomOffsets] = useState<Record<string, { x: number; y: number }>>(initialGraphState?.customOffsets ?? {});
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(initialGraphState?.selectedSectionId ?? null);
  const [readerPresentation, setReaderPresentation] = useState<MindMapReaderPresentation>(initialGraphState?.readerPresentation ?? 'spotlight');
  const [splitPercent, setSplitPercent] = useState<number>(initialGraphState?.splitPercent ?? 46);

  const layout = useMemo(
    () => computeMindMapLayout(mindMap, layoutPreset, filters, customOffsets),
    [customOffsets, filters, layoutPreset, mindMap],
  );

  const [camera, setCamera] = useState<MindMapCamera>(() => initialGraphState?.camera ?? computeFitCamera(layout.bounds, viewportSize));
  const layoutBoundsRef = useRef(layout.bounds);
  layoutBoundsRef.current = layout.bounds;
  const pendingInitialFitRef = useRef(!initialGraphState?.camera);

  useEffect(() => {
    const el = boardRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const size = { width: rect.width, height: rect.height };
      setViewportSize(size);
      if (pendingInitialFitRef.current) {
        pendingInitialFitRef.current = false;
        setCamera(computeFitCamera(layoutBoundsRef.current, size));
      }
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const currentSnapshot = useCallback((): SavedGraphViewState => ({
    camera,
    layoutPreset,
    selectedSectionId,
    filters,
    customOffsets,
    readerPresentation,
    splitPercent,
  }), [camera, customOffsets, filters, layoutPreset, readerPresentation, selectedSectionId, splitPercent]);

  useEffect(() => {
    onGraphStateChange?.(currentSnapshot());
  }, [currentSnapshot, onGraphStateChange]);

  const worldVars = useMemo(
    () => ({
      '--mm-pan-x': `${camera.x}px`,
      '--mm-pan-y': `${camera.y}px`,
      '--mm-zoom': String(camera.zoom),
      '--mm-svg-x': `${layout.bounds.minX}px`,
      '--mm-svg-y': `${layout.bounds.minY}px`,
      '--mm-svg-w': `${layout.bounds.width}px`,
      '--mm-svg-h': `${layout.bounds.height}px`,
    }),
    [camera.x, camera.y, camera.zoom, layout.bounds.height, layout.bounds.minX, layout.bounds.minY, layout.bounds.width],
  );
  useCssVars(worldRef, worldVars);

  const leafCounts = useMemo(() => ({
    linked: mindMap.leaves.filter((l) => l.kind === 'linked').length,
    related: mindMap.leaves.filter((l) => l.kind === 'related').length,
    sibling: mindMap.leaves.filter((l) => l.kind === 'sibling').length,
  }), [mindMap.leaves]);

  const panToWorldPoint = useCallback((worldX: number, worldY: number, zoom = camera.zoom) => {
    setCamera({
      zoom,
      x: Math.round(viewportSize.width / 2 - worldX * zoom),
      y: Math.round(viewportSize.height / 2 - worldY * zoom),
    });
  }, [camera.zoom, viewportSize.height, viewportSize.width]);

  const handleSelectSection = useCallback((sectionId: string) => {
    setSelectedSectionId(sectionId);
    const targetNode = layout.nodes.find((n) => n.id === sectionId);
    if (targetNode) {
      panToWorldPoint(targetNode.x + targetNode.width / 2, targetNode.y + targetNode.height / 2);
    }
  }, [layout.nodes, panToWorldPoint]);

  const handleDragMove = useCallback((nodeId: string, dx: number, dy: number) => {
    setCustomOffsets((prev) => {
      const current = prev[nodeId] ?? { x: 0, y: 0 };
      return { ...prev, [nodeId]: { x: Math.round(current.x + dx), y: Math.round(current.y + dy) } };
    });
  }, []);

  const handlePresetChange = useCallback((preset: MindMapLayoutPreset) => {
    setLayoutPreset(preset);
    setCustomOffsets({});
    const nextLayout = computeMindMapLayout(mindMap, preset, filters);
    setCamera(computeFitCamera(nextLayout.bounds, viewportSize));
  }, [filters, mindMap, viewportSize]);

  const handleResetLayout = useCallback(() => {
    setCustomOffsets({});
    const nextLayout = computeMindMapLayout(mindMap, layoutPreset, filters);
    setCamera(computeFitCamera(nextLayout.bounds, viewportSize));
  }, [filters, layoutPreset, mindMap, viewportSize]);

  const handleBoardPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    if ((event.target as HTMLElement | null)?.closest('.mindmap-card, .mindmap-hud, .mindmap-minimap')) return;
    const pointers = new Map<number, { x: number; y: number }>([[event.pointerId, { x: event.clientX, y: event.clientY }]]);
    const pinchDist = () => {
      const [a, b] = Array.from(pointers.values());
      return a && b ? Math.hypot(b.x - a.x, b.y - a.y) : 0;
    };
    const handleMoreDown = (downEvent: PointerEvent) => {
      if ((downEvent.target as HTMLElement | null)?.closest('.mindmap-card, .mindmap-hud, .mindmap-minimap')) return;
      pointers.set(downEvent.pointerId, { x: downEvent.clientX, y: downEvent.clientY });
    };
    const handleMove = (moveEvent: PointerEvent) => {
      const prevPt = pointers.get(moveEvent.pointerId);
      if (!prevPt) return;
      if (pointers.size >= 2) {
        const beforeDist = pinchDist();
        pointers.set(moveEvent.pointerId, { x: moveEvent.clientX, y: moveEvent.clientY });
        const afterDist = pinchDist();
        if (beforeDist > 4 && afterDist > 4) {
          const pts = Array.from(pointers.values());
          const midX = (pts[0].x + pts[1].x) / 2;
          const midY = (pts[0].y + pts[1].y) / 2;
          const rect = boardRef.current?.getBoundingClientRect();
          const ox = rect ? midX - rect.left : midX;
          const oy = rect ? midY - rect.top : midY;
          setCamera((prev) => {
            const nextZoom = clampZoom(prev.zoom * (afterDist / beforeDist));
            const ratio = nextZoom / prev.zoom;
            return { zoom: nextZoom, x: ox - (ox - prev.x) * ratio, y: oy - (oy - prev.y) * ratio };
          });
        }
        return;
      }
      const dx = moveEvent.clientX - prevPt.x;
      const dy = moveEvent.clientY - prevPt.y;
      pointers.set(moveEvent.pointerId, { x: moveEvent.clientX, y: moveEvent.clientY });
      setCamera((prev) => ({ ...prev, x: prev.x + dx, y: prev.y + dy }));
    };
    const handleUp = (upEvent: PointerEvent) => {
      pointers.delete(upEvent.pointerId);
      if (pointers.size === 0) cleanup();
    };
    const cleanup = () => {
      boardRef.current?.removeEventListener('pointerdown', handleMoreDown);
      document.removeEventListener('pointermove', handleMove);
      document.removeEventListener('pointerup', handleUp);
      document.removeEventListener('pointercancel', handleUp);
    };
    boardRef.current?.addEventListener('pointerdown', handleMoreDown);
    document.addEventListener('pointermove', handleMove);
    document.addEventListener('pointerup', handleUp);
    document.addEventListener('pointercancel', handleUp);
  };

  const handleWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
    const delta = event.deltaY < 0 ? 0.1 : -0.1;
    setCamera((prev) => ({ ...prev, zoom: clampZoom(prev.zoom + delta) }));
  };

  const frameLabel = (kind: MindMapFrame['kind']) => (kind === 'root' ? t.frameRoot : kind === 'section' ? t.frameSections : t.frameLeaves);
  const isSplitActive = Boolean(selectedSectionId && readerPresentation === 'split');

  return (
    <div className={`mindmap-view${isSplitActive ? ' mindmap-view--split' : ''}${isMobile ? ' is-mobile' : ''}`}>
      <div
        ref={boardRef}
        className="mindmap-canvas"
        role="region"
        aria-label={t.boardLabel}
        onPointerDown={handleBoardPointerDown}
        onWheel={handleWheel}
      >
        <MindMapHud
          layoutPreset={layoutPreset}
          filters={filters}
          counts={leafCounts}
          zoom={camera.zoom}
          labels={t}
          onPresetChange={handlePresetChange}
          onToggleFilter={(kind) => setFilters((prev) => ({ ...prev, [kind]: !prev[kind] }))}
          onResetLayout={handleResetLayout}
          onZoomIn={() => setCamera((prev) => ({ ...prev, zoom: clampZoom(prev.zoom + 0.15) }))}
          onZoomOut={() => setCamera((prev) => ({ ...prev, zoom: clampZoom(prev.zoom - 0.15) }))}
          onFitView={() => setCamera(computeFitCamera(layout.bounds, viewportSize))}
        />

        <div ref={worldRef} className="mindmap-world">
          {layout.frames.map((frame) => (
            <MindMapFrameBox key={frame.id} frame={frame} label={frameLabel(frame.kind)} />
          ))}

          <svg
            className="mindmap-edges"
            viewBox={`${layout.bounds.minX} ${layout.bounds.minY} ${layout.bounds.width} ${layout.bounds.height}`}
            aria-hidden="true"
          >
            {layout.edges.map((edge) => (
              <g key={edge.id} className={`mindmap-edge-group mindmap-edge-group--${edge.kind}`}>
                <path className={`mindmap-edge mindmap-edge--${edge.kind}`} d={edge.path} />
                {edge.label && (
                  <g className="mindmap-edge-badge" transform={`translate(${edge.labelX}, ${edge.labelY})`}>
                    <rect x={-32} y={-10} width={64} height={20} rx={6} />
                    <text x={0} y={4} textAnchor="middle">{edge.label}</text>
                  </g>
                )}
              </g>
            ))}
          </svg>

          {layout.nodes.map((node) => (
            <MindMapCard
              key={node.id}
              node={node}
              selected={node.id === selectedSectionId}
              zoom={camera.zoom}
              labels={t}
              tags={node.kind === 'root' ? mindMap.tags : undefined}
              summary={node.kind === 'root' ? mindMap.summary : undefined}
              onDragMove={handleDragMove}
              onSelectSection={handleSelectSection}
              onOpenLeaf={(path, openAsGraph) => onOpenLeafFile(path, openAsGraph, currentSnapshot())}
            />
          ))}
        </div>

        {mindMap.sections.length === 0 && (
          <div className="mindmap-empty">
            <div className="mindmap-empty__title">{t.noSections}</div>
            <div className="mindmap-empty__hint">{t.emptyHint}</div>
          </div>
        )}

        <MindMapMinimap
          nodes={layout.nodes}
          bounds={layout.bounds}
          camera={camera}
          viewportSize={viewportSize}
          selectedSectionId={selectedSectionId}
          label={t.minimap}
          onNavigate={(wx, wy) => panToWorldPoint(wx, wy)}
        />
      </div>

      <MindMapReaderOverlay
        map={mindMap}
        activeSectionId={selectedSectionId}
        presentation={readerPresentation}
        splitPercent={splitPercent}
        isMobile={isMobile}
        language={language}
        theme={theme}
        onPresentationChange={setReaderPresentation}
        onSplitPercentChange={setSplitPercent}
        onSelectSection={handleSelectSection}
        onClose={() => setSelectedSectionId(null)}
        onOpenInPage={onOpenSectionInPage}
        onOpenLeaf={(leafPath) => onOpenLeafFile(leafPath, false, currentSnapshot())}
      />
    </div>
  );
}
