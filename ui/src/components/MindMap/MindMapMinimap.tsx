import type { MouseEvent as ReactMouseEvent } from 'react';
import type { MindMapBounds, MindMapCamera, PositionedMindMapNode } from '../../mindmap/types';

export interface MindMapMinimapProps {
  readonly nodes: readonly PositionedMindMapNode[];
  readonly bounds: MindMapBounds;
  readonly camera: MindMapCamera;
  readonly viewportSize: { readonly width: number; readonly height: number };
  readonly selectedSectionId: string | null;
  readonly label: string;
  readonly onNavigate: (worldX: number, worldY: number) => void;
}

export function MindMapMinimap({
  nodes,
  bounds,
  camera,
  viewportSize,
  selectedSectionId,
  label,
  onNavigate,
}: MindMapMinimapProps) {
  const safeZoom = Math.max(0.25, camera.zoom);
  const vpW = viewportSize.width / safeZoom;
  const vpH = viewportSize.height / safeZoom;
  const vpX = -camera.x / safeZoom;
  const vpY = -camera.y / safeZoom;

  const handleClick = (event: ReactMouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const width = rect.width > 0 ? rect.width : 168;
    const height = rect.height > 0 ? rect.height : 108;
    const ratioX = Math.max(0, Math.min(1, (event.clientX - rect.left) / width));
    const ratioY = Math.max(0, Math.min(1, (event.clientY - rect.top) / height));
    const worldX = bounds.minX + ratioX * bounds.width;
    const worldY = bounds.minY + ratioY * bounds.height;
    onNavigate(worldX, worldY);
  };

  return (
    <button
      type="button"
      className="mindmap-minimap"
      aria-label={label}
      onClick={handleClick}
    >
      <svg
        className="mindmap-minimap__svg"
        viewBox={`${bounds.minX} ${bounds.minY} ${bounds.width} ${bounds.height}`}
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
      >
        {nodes.map((node) => {
          const isSelected = node.id === selectedSectionId;
          return (
            <rect
              key={node.id}
              className={`mindmap-minimap__node mindmap-minimap__node--${node.kind}${isSelected ? ' is-selected' : ''}`}
              x={node.x}
              y={node.y}
              width={node.width}
              height={node.height}
              rx={16}
            />
          );
        })}
        <rect
          className="mindmap-minimap__viewport"
          x={vpX}
          y={vpY}
          width={Math.max(40, vpW)}
          height={Math.max(30, vpH)}
          rx={10}
        />
      </svg>
    </button>
  );
}
