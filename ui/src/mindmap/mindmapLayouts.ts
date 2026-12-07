import type {
  DocumentMindMap,
  MindMapBounds,
  MindMapEdge,
  MindMapFrame,
  MindMapLayoutPreset,
  MindMapLayoutResult,
  MindMapLeafKind,
  MindMapLeafNode,
  PositionedMindMapNode,
} from './types';

const ROOT_SIZE = { width: 280, height: 164 };
const SECTION_SIZE = { width: 270, height: 176 };
const LEAF_SIZE = { width: 270, height: 140 };
const GAP_Y = 36;
const LEAF_GAP_Y = 28;
const LEAF_GAP_X = 80;
const ROOT_EDGE_TRUNK_GAP = 40;
const ROOT_EDGE_BUS_GAP = 20;

function applyOffset(
  node: PositionedMindMapNode,
  offsets?: Record<string, { x: number; y: number }>,
): PositionedMindMapNode {
  const delta = offsets?.[node.id];
  if (!delta) return node;
  return { ...node, x: node.x + delta.x, y: node.y + delta.y };
}

function buildEdge(
  id: string,
  from: PositionedMindMapNode,
  to: PositionedMindMapNode,
  kind: MindMapEdge['kind'],
  label?: string,
): MindMapEdge {
  const fromCx = from.x + from.width / 2;
  const fromCy = from.y + from.height / 2;
  const toCx = to.x + to.width / 2;
  const toCy = to.y + to.height / 2;
  const dx = toCx - fromCx;
  const dy = toCy - fromCy;

  let x1: number;
  let y1: number;
  let x2: number;
  let y2: number;
  let cx1: number;
  let cy1: number;
  let cx2: number;
  let cy2: number;

  if (Math.abs(dx) >= Math.abs(dy)) {
    const rightwards = dx >= 0;
    x1 = rightwards ? from.x + from.width : from.x;
    y1 = fromCy;
    x2 = rightwards ? to.x : to.x + to.width;
    y2 = toCy;
    const ctrl = Math.max(48, Math.abs(x2 - x1) * 0.45);
    cx1 = rightwards ? x1 + ctrl : x1 - ctrl;
    cy1 = y1;
    cx2 = rightwards ? x2 - ctrl : x2 + ctrl;
    cy2 = y2;
  } else {
    const downwards = dy >= 0;
    x1 = fromCx;
    y1 = downwards ? from.y + from.height : from.y;
    x2 = toCx;
    y2 = downwards ? to.y : to.y + to.height;
    const ctrl = Math.max(44, Math.abs(y2 - y1) * 0.45);
    cx1 = x1;
    cy1 = downwards ? y1 + ctrl : y1 - ctrl;
    cx2 = x2;
    cy2 = downwards ? y2 - ctrl : y2 + ctrl;
  }

  return {
    id,
    fromId: from.id,
    toId: to.id,
    kind,
    label,
    x1,
    y1,
    x2,
    y2,
    path: `M ${Math.round(x1)} ${Math.round(y1)} C ${Math.round(cx1)} ${Math.round(cy1)}, ${Math.round(cx2)} ${Math.round(cy2)}, ${Math.round(x2)} ${Math.round(y2)}`,
    labelX: Math.round(0.125 * x1 + 0.375 * cx1 + 0.375 * cx2 + 0.125 * x2),
    labelY: Math.round(0.125 * y1 + 0.375 * cy1 + 0.375 * cy2 + 0.125 * y2),
  };
}

function buildRootLeafEdge(
  id: string,
  root: PositionedMindMapNode,
  to: PositionedMindMapNode,
  kind: MindMapEdge['kind'],
  busY: number,
  label?: string,
): MindMapEdge {
  const x1 = root.x + root.width;
  const y1 = root.y + root.height / 2;
  const x2 = to.x;
  const y2 = to.y + to.height / 2;
  const trunkX = x1 + ROOT_EDGE_TRUNK_GAP;
  const laneX = x2 - LEAF_GAP_X / 2;

  return {
    id,
    fromId: root.id,
    toId: to.id,
    kind,
    label,
    x1,
    y1,
    x2,
    y2,
    path: `M ${Math.round(x1)} ${Math.round(y1)} H ${Math.round(trunkX)} V ${Math.round(busY)} H ${Math.round(laneX)} V ${Math.round(y2)} H ${Math.round(x2)}`,
    labelX: Math.round(laneX),
    labelY: Math.round(y2),
  };
}

function computeMindMapTreeNodes(map: DocumentMindMap, leaves: readonly MindMapLeafNode[]): PositionedMindMapNode[] {
  const nodes: PositionedMindMapNode[] = [];
  const attachedBySection = new Map<string, MindMapLeafNode[]>();
  const rootLeaves: MindMapLeafNode[] = [];
  for (const leaf of leaves) {
    if (leaf.fromSectionId && map.sections.some((sec) => sec.id === leaf.fromSectionId)) {
      attachedBySection.set(leaf.fromSectionId, [...(attachedBySection.get(leaf.fromSectionId) ?? []), leaf]);
    } else {
      rootLeaves.push(leaf);
    }
  }

  let cursorY = 60;
  const sectionNodes: PositionedMindMapNode[] = [];
  const leafNodes: PositionedMindMapNode[] = [];

  for (const sec of map.sections) {
    const secLeaves = attachedBySection.get(sec.id) ?? [];
    const leavesHeight = secLeaves.length * LEAF_SIZE.height + Math.max(0, secLeaves.length - 1) * LEAF_GAP_Y;
    const slotHeight = Math.max(SECTION_SIZE.height, leavesHeight);
    sectionNodes.push({
      id: sec.id,
      kind: 'section',
      x: 420,
      y: Math.round(cursorY + (slotHeight - SECTION_SIZE.height) / 2),
      ...SECTION_SIZE,
      title: sec.heading,
      section: sec,
    });
    let leafY = cursorY + Math.max(0, (slotHeight - leavesHeight) / 2);
    for (const leaf of secLeaves) {
      leafNodes.push({ id: leaf.id, kind: 'leaf', x: 780, y: Math.round(leafY), ...LEAF_SIZE, title: leaf.title, leaf });
      leafY += LEAF_SIZE.height + LEAF_GAP_Y;
    }
    cursorY += slotHeight + GAP_Y;
  }

  const rootLeafX = map.sections.length > 0 ? 780 : 420;
  const rootLeafY = map.sections.length > 0 ? cursorY + 12 : 60;
  const rootLeafCols = rootLeaves.length > 8 ? 3 : rootLeaves.length > 4 ? 2 : 1;
  const rootLeafRows = Math.max(1, Math.ceil(rootLeaves.length / rootLeafCols));
  rootLeaves.forEach((leaf, index) => {
    const col = Math.floor(index / rootLeafRows);
    const row = index % rootLeafRows;
    leafNodes.push({
      id: leaf.id,
      kind: 'leaf',
      x: rootLeafX + col * (LEAF_SIZE.width + LEAF_GAP_X),
      y: Math.round(rootLeafY + row * (LEAF_SIZE.height + LEAF_GAP_Y)),
      ...LEAF_SIZE,
      title: leaf.title,
      leaf,
    });
  });

  const allTargets = [...sectionNodes, ...leafNodes];
  const minTargetY = allTargets.length > 0 ? Math.min(...allTargets.map((n) => n.y)) : 80;
  const maxTargetY = allTargets.length > 0 ? Math.max(...allTargets.map((n) => n.y + n.height)) : 200;
  const rootY = Math.round((minTargetY + maxTargetY - ROOT_SIZE.height) / 2);

  nodes.push({ id: 'root', kind: 'root', x: 60, y: Math.max(40, rootY), ...ROOT_SIZE, title: map.title });
  nodes.push(...sectionNodes, ...leafNodes);
  return nodes;
}

function computeRadialNodes(map: DocumentMindMap, leaves: readonly MindMapLeafNode[]): PositionedMindMapNode[] {
  const nodes: PositionedMindMapNode[] = [
    { id: 'root', kind: 'root', x: -ROOT_SIZE.width / 2, y: -ROOT_SIZE.height / 2, ...ROOT_SIZE, title: map.title },
  ];
  const secCount = map.sections.length;
  const secRadius = Math.max(330, Math.ceil((Math.max(1, secCount) * 305) / (Math.PI * 2)));
  const secAngles = new Map<string, number>();

  map.sections.forEach((sec, index) => {
    const angle = (Math.PI * 2 * index) / Math.max(1, secCount) - Math.PI / 2;
    secAngles.set(sec.id, angle);
    nodes.push({
      id: sec.id,
      kind: 'section',
      x: Math.round(Math.cos(angle) * secRadius - SECTION_SIZE.width / 2),
      y: Math.round(Math.sin(angle) * secRadius - SECTION_SIZE.height / 2),
      ...SECTION_SIZE,
      title: sec.heading,
      section: sec,
    });
  });

  const sortedLeaves = [...leaves].sort((a, b) => {
    const angA = a.fromSectionId ? (secAngles.get(a.fromSectionId) ?? 99) : 99;
    const angB = b.fromSectionId ? (secAngles.get(b.fromSectionId) ?? 99) : 99;
    return angA - angB || a.id.localeCompare(b.id);
  });
  const leafRadius = Math.max(secRadius + 360, Math.ceil((Math.max(1, sortedLeaves.length) * 330) / (Math.PI * 2)));
  sortedLeaves.forEach((leaf, index) => {
    const angle = (Math.PI * 2 * index) / Math.max(1, sortedLeaves.length) - Math.PI / 2;
    nodes.push({
      id: leaf.id,
      kind: 'leaf',
      x: Math.round(Math.cos(angle) * leafRadius - LEAF_SIZE.width / 2),
      y: Math.round(Math.sin(angle) * leafRadius - LEAF_SIZE.height / 2),
      ...LEAF_SIZE,
      title: leaf.title,
      leaf,
    });
  });
  return nodes;
}

function buildGroupFrame(id: string, kind: MindMapFrame['kind'], members: readonly PositionedMindMapNode[], fallbackX: number): MindMapFrame {
  if (members.length === 0) return { id, kind, x: fallbackX, y: 40, width: 260, height: 140 };
  const minX = Math.min(...members.map((n) => n.x)) - 24;
  const minY = Math.min(...members.map((n) => n.y)) - 48;
  const maxX = Math.max(...members.map((n) => n.x + n.width)) + 24;
  const maxY = Math.max(...members.map((n) => n.y + n.height)) + 24;
  return { id, kind, x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

function computeFramesLayout(map: DocumentMindMap, leaves: readonly MindMapLeafNode[]): { nodes: PositionedMindMapNode[]; frames: MindMapFrame[] } {
  const rootNode: PositionedMindMapNode = { id: 'root', kind: 'root', x: 64, y: 110, ...ROOT_SIZE, title: map.title };
  const secCols = map.sections.length > 3 ? 2 : 1;
  const secStartX = 430;
  const sectionNodes: PositionedMindMapNode[] = map.sections.map((sec, idx) => {
    const col = idx % secCols;
    const row = Math.floor(idx / secCols);
    return {
      id: sec.id,
      kind: 'section',
      x: secStartX + col * (SECTION_SIZE.width + 24),
      y: 110 + row * (SECTION_SIZE.height + 24),
      ...SECTION_SIZE,
      title: sec.heading,
      section: sec,
    };
  });

  const secRightEdge = sectionNodes.length > 0 ? Math.max(...sectionNodes.map((n) => n.x + n.width)) : secStartX + SECTION_SIZE.width;
  const leafStartX = secRightEdge + 96;
  const leafCols = leaves.length > 4 ? 2 : 1;
  const leafNodes: PositionedMindMapNode[] = leaves.map((leaf, idx) => {
    const col = idx % leafCols;
    const row = Math.floor(idx / leafCols);
    return {
      id: leaf.id,
      kind: 'leaf',
      x: leafStartX + col * (LEAF_SIZE.width + 32),
      y: 110 + row * (LEAF_SIZE.height + 28),
      ...LEAF_SIZE,
      title: leaf.title,
      leaf,
    };
  });

  return {
    nodes: [rootNode, ...sectionNodes, ...leafNodes],
    frames: [
      buildGroupFrame('frame:root', 'root', [rootNode], 40),
      buildGroupFrame('frame:sections', 'section', sectionNodes, secStartX - 24),
      buildGroupFrame('frame:leaves', 'leaf', leafNodes, leafStartX - 24),
    ],
  };
}

function computeBounds(nodes: readonly PositionedMindMapNode[], frames: readonly MindMapFrame[]): MindMapBounds {
  const boxes = [...nodes, ...frames];
  if (boxes.length === 0) return { minX: 0, minY: 0, maxX: 400, maxY: 300, width: 400, height: 300 };
  const minX = Math.min(...boxes.map((b) => b.x)) - 40;
  const minY = Math.min(...boxes.map((b) => b.y)) - 40;
  const maxX = Math.max(...boxes.map((b) => b.x + b.width)) + 40;
  const maxY = Math.max(...boxes.map((b) => b.y + b.height)) + 40;
  return { minX, minY, maxX, maxY, width: Math.max(300, maxX - minX), height: Math.max(240, maxY - minY) };
}

export function computeMindMapLayout(
  map: DocumentMindMap,
  preset: MindMapLayoutPreset,
  filters: Record<MindMapLeafKind, boolean>,
  customOffsets?: Record<string, { x: number; y: number }>,
): MindMapLayoutResult {
  const visibleLeaves = map.leaves.filter((leaf) => filters[leaf.kind]);

  let rawNodes: PositionedMindMapNode[];
  let frames: MindMapFrame[] = [];
  if (preset === 'radial') {
    rawNodes = computeRadialNodes(map, visibleLeaves);
  } else if (preset === 'frames') {
    const result = computeFramesLayout(map, visibleLeaves);
    rawNodes = result.nodes;
    frames = result.frames;
  } else {
    rawNodes = computeMindMapTreeNodes(map, visibleLeaves);
  }

  const nodes = rawNodes.map((node) => applyOffset(node, customOffsets));
  if (preset === 'frames') {
    frames = [
      buildGroupFrame('frame:root', 'root', nodes.filter((n) => n.kind === 'root'), 40),
      buildGroupFrame('frame:sections', 'section', nodes.filter((n) => n.kind === 'section'), 406),
      buildGroupFrame('frame:leaves', 'leaf', nodes.filter((n) => n.kind === 'leaf'), 760),
    ];
  }

  const nodeMap = new Map(nodes.map((node) => [node.id, node]));
  const rootNode = nodeMap.get('root')!;
  const edges: MindMapEdge[] = [];
  const targetNodes = nodes.filter((node) => node.kind !== 'root');
  const edgeBusY = Math.min(...targetNodes.map((node) => node.y)) - ROOT_EDGE_BUS_GAP;
  const rootLeafCount = nodes.filter(
    (node) => node.kind === 'leaf' && node.leaf && !(node.leaf.fromSectionId && nodeMap.has(node.leaf.fromSectionId)),
  ).length;

  for (const node of nodes) {
    if (node.kind === 'section') {
      edges.push(buildEdge(`edge:root->${node.id}`, rootNode, node, 'section'));
    } else if (node.kind === 'leaf' && node.leaf) {
      const parent = (node.leaf.fromSectionId && nodeMap.get(node.leaf.fromSectionId)) || rootNode;
      const routeAroundColumns =
        preset === 'mindmap' && parent.id === rootNode.id && (rootLeafCount > 1 || map.sections.length > 0);
      edges.push(
        routeAroundColumns
          ? buildRootLeafEdge(`edge:${parent.id}->${node.id}`, parent, node, node.leaf.kind, edgeBusY, node.leaf.badge)
          : buildEdge(`edge:${parent.id}->${node.id}`, parent, node, node.leaf.kind, node.leaf.badge),
      );
    }
  }

  return {
    nodes,
    edges,
    frames,
    bounds: computeBounds(nodes, frames),
  };
}
