import type { WorkspaceInsightsSnapshot } from '../insights';
import type { ContentTab, MdFile, TocEntry } from '../types';

export type MindMapViewMode = 'page' | 'graph';
export type MindMapLayoutPreset = 'mindmap' | 'radial' | 'frames';
export type MindMapLeafKind = 'linked' | 'related' | 'sibling';
export type MindMapReaderPresentation = 'spotlight' | 'split';
export type MindMapNodeKind = 'root' | 'section' | 'leaf';

export interface MindMapSectionNode {
  readonly id: string;
  readonly anchorId: string;
  readonly heading: string;
  readonly level: number;
  readonly summary: string;
  readonly subHeadings: readonly string[];
  readonly badges: readonly string[];
  readonly htmlSlice: string;
}

export interface MindMapLeafNode {
  readonly id: string;
  readonly path: string;
  readonly relativePath: string;
  readonly title: string;
  readonly kind: MindMapLeafKind;
  readonly fromSectionId?: string;
  readonly badge: string;
  readonly reason: string;
  readonly score?: number;
}

export interface DocumentMindMap {
  readonly filePath: string;
  readonly relativePath: string;
  readonly title: string;
  readonly tags: readonly string[];
  readonly summary: string;
  readonly sections: readonly MindMapSectionNode[];
  readonly leaves: readonly MindMapLeafNode[];
}

export interface BuildDocumentMindMapInput {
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
}

export interface PositionedMindMapNode {
  readonly id: string;
  readonly kind: MindMapNodeKind;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly title: string;
  readonly section?: MindMapSectionNode;
  readonly leaf?: MindMapLeafNode;
}

export interface MindMapEdge {
  readonly id: string;
  readonly fromId: string;
  readonly toId: string;
  readonly kind: 'section' | MindMapLeafKind;
  readonly label?: string;
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly path: string;
  readonly labelX: number;
  readonly labelY: number;
}

export interface MindMapFrame {
  readonly id: string;
  readonly kind: MindMapNodeKind;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface MindMapBounds {
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
  readonly width: number;
  readonly height: number;
}

export interface MindMapLayoutResult {
  readonly nodes: readonly PositionedMindMapNode[];
  readonly edges: readonly MindMapEdge[];
  readonly frames: readonly MindMapFrame[];
  readonly bounds: MindMapBounds;
}

export interface MindMapCamera {
  readonly x: number;
  readonly y: number;
  readonly zoom: number;
}

export interface SavedGraphViewState {
  readonly camera: MindMapCamera;
  readonly layoutPreset: MindMapLayoutPreset;
  readonly selectedSectionId: string | null;
  readonly filters?: Record<MindMapLeafKind, boolean>;
  readonly customOffsets?: Record<string, { x: number; y: number }>;
  readonly readerPresentation?: MindMapReaderPresentation;
  readonly splitPercent?: number;
}
