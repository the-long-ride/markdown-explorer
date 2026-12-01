import type { MindMapTranslations } from '../../mindmap/mindmapTranslations';
import type { MindMapLayoutPreset, MindMapLeafKind } from '../../mindmap/types';
import { TooltipButton } from '../shared/TooltipButton';

function HudIcon({ path }: { readonly path: string }) {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path} /></svg>;
}

export interface MindMapHudProps {
  readonly layoutPreset: MindMapLayoutPreset;
  readonly filters: Record<MindMapLeafKind, boolean>;
  readonly counts: Record<MindMapLeafKind, number>;
  readonly zoom: number;
  readonly labels: MindMapTranslations;
  readonly onPresetChange: (preset: MindMapLayoutPreset) => void;
  readonly onToggleFilter: (kind: MindMapLeafKind) => void;
  readonly onResetLayout: () => void;
  readonly onZoomIn: () => void;
  readonly onZoomOut: () => void;
  readonly onFitView: () => void;
}

export function MindMapHud({
  layoutPreset,
  filters,
  counts,
  zoom,
  labels,
  onPresetChange,
  onToggleFilter,
  onResetLayout,
  onZoomIn,
  onZoomOut,
  onFitView,
}: MindMapHudProps) {
  const presets: ReadonlyArray<{ id: MindMapLayoutPreset; label: string; path: string }> = [
    { id: 'mindmap', label: labels.layoutMindMap, path: 'M3 9h6v6H3zM15 2h6v6h-6zM15 16h6v6h-6zM9 12h3V5h3M12 12v7h3' },
    { id: 'radial', label: labels.layoutRadial, path: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M5 19l3-3M16 8l3-3' },
    { id: 'frames', label: labels.layoutFrames, path: 'M3 3h8v18H3zM15 3h6v7h-6zM15 14h6v7h-6z' },
  ];

  const filterItems: ReadonlyArray<{ id: MindMapLeafKind; label: string; path: string }> = [
    { id: 'linked', label: labels.filterLinked, path: 'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2' },
    { id: 'related', label: labels.filterRelated, path: 'M9 3H3v6h6zM21 15h-6v6h6zM9 6h6a3 3 0 0 1 3 3v6M6 9v6a3 3 0 0 0 3 3h6' },
    { id: 'sibling', label: labels.filterSiblings, path: 'M9 2h6v5H9zM3 17h6v5H3zM15 17h6v5h-6zM12 7v5M6 17v-5h12v5' },
  ];

  return (
    <div className="mindmap-hud">
      <div className="mindmap-hud__group">
        {presets.map((item) => (
          <TooltipButton
            key={item.id}
            className={`mindmap-hud__btn${layoutPreset === item.id ? ' is-active' : ''}`}
            aria-pressed={layoutPreset === item.id}
            tooltip={item.label}
            portalTooltip
            onClick={() => onPresetChange(item.id)}
          >
            <HudIcon path={item.path} />
          </TooltipButton>
        ))}
        <TooltipButton className="mindmap-hud__btn" tooltip={labels.resetLayout} portalTooltip onClick={onResetLayout}>
          <HudIcon path="M3 10a9 9 0 1 1 2 8M3 3v7h7" />
        </TooltipButton>
      </div>

      <div className="mindmap-hud__group">
        {filterItems.map((item) => (
          <TooltipButton
            key={item.id}
            className={`mindmap-hud__btn mindmap-hud__filter mindmap-hud__filter--${item.id}${filters[item.id] ? ' is-active' : ''}`}
            aria-pressed={filters[item.id]}
            tooltip={`${item.label} (${counts[item.id]})`}
            aria-label={item.label}
            portalTooltip
            onClick={() => onToggleFilter(item.id)}
          >
            <HudIcon path={item.path} />
            <span className="mindmap-hud__count" aria-hidden="true">{counts[item.id]}</span>
          </TooltipButton>
        ))}
      </div>

      <div className="mindmap-hud__group mindmap-hud__zoom">
        <TooltipButton className="mindmap-hud__btn mindmap-hud__icon-btn" tooltip={labels.zoomOut} portalTooltip onClick={onZoomOut}>
          <HudIcon path="M5 12h14" />
        </TooltipButton>
        <span className="mindmap-hud__readout" data-testid="mindmap-zoom-readout">
          {Math.round(zoom * 100)}%
        </span>
        <TooltipButton className="mindmap-hud__btn mindmap-hud__icon-btn" tooltip={labels.zoomIn} portalTooltip onClick={onZoomIn}>
          <HudIcon path="M5 12h14M12 5v14" />
        </TooltipButton>
        <TooltipButton className="mindmap-hud__btn" tooltip={labels.fitView} portalTooltip onClick={onFitView}>
          <HudIcon path="M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5M8 8h8v8H8z" />
        </TooltipButton>
      </div>
    </div>
  );
}
