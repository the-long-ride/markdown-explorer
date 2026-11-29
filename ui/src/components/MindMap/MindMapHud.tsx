import type { MindMapTranslations } from '../../mindmap/mindmapTranslations';
import type { MindMapLayoutPreset, MindMapLeafKind } from '../../mindmap/types';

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
  const presets: ReadonlyArray<{ id: MindMapLayoutPreset; label: string }> = [
    { id: 'mindmap', label: labels.layoutMindMap },
    { id: 'radial', label: labels.layoutRadial },
    { id: 'frames', label: labels.layoutFrames },
  ];

  const filterItems: ReadonlyArray<{ id: MindMapLeafKind; label: string }> = [
    { id: 'linked', label: labels.filterLinked },
    { id: 'related', label: labels.filterRelated },
    { id: 'sibling', label: labels.filterSiblings },
  ];

  return (
    <div className="mindmap-hud">
      <div className="mindmap-hud__group">
        {presets.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`mindmap-hud__btn${layoutPreset === item.id ? ' is-active' : ''}`}
            aria-pressed={layoutPreset === item.id}
            onClick={() => onPresetChange(item.id)}
          >
            {item.label}
          </button>
        ))}
        <button type="button" className="mindmap-hud__btn" onClick={onResetLayout}>
          {labels.resetLayout}
        </button>
      </div>

      <div className="mindmap-hud__group">
        {filterItems.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`mindmap-hud__btn mindmap-hud__filter mindmap-hud__filter--${item.id}${filters[item.id] ? ' is-active' : ''}`}
            aria-pressed={filters[item.id]}
            onClick={() => onToggleFilter(item.id)}
          >
            <span>{item.label}</span>
            <span className="mindmap-hud__count">{counts[item.id]}</span>
          </button>
        ))}
      </div>

      <div className="mindmap-hud__group mindmap-hud__zoom">
        <button type="button" className="mindmap-hud__btn mindmap-hud__icon-btn" aria-label={labels.zoomOut} onClick={onZoomOut}>
          −
        </button>
        <span className="mindmap-hud__readout" data-testid="mindmap-zoom-readout">
          {Math.round(zoom * 100)}%
        </span>
        <button type="button" className="mindmap-hud__btn mindmap-hud__icon-btn" aria-label={labels.zoomIn} onClick={onZoomIn}>
          +
        </button>
        <button type="button" className="mindmap-hud__btn" onClick={onFitView}>
          {labels.fitView}
        </button>
      </div>
    </div>
  );
}
