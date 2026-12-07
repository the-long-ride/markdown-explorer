import { describe, expect, test } from 'vitest';
import { analyzeDocument } from '../../../ui/src/insights/analyzeDocument';
import type { WorkspaceInsightsSnapshot } from '../../../ui/src/insights';
import type { ContentTab, MdFile } from '../../../ui/src/types';
import { buildDocumentMindMap } from '../../../ui/src/mindmap/buildDocumentMindMap';
import { computeMindMapLayout } from '../../../ui/src/mindmap/mindmapLayouts';
import { getMindMapTranslations, MINDMAP_TRANSLATIONS } from '../../../ui/src/mindmap/mindmapTranslations';
import type { MindMapLeafKind, PositionedMindMapNode } from '../../../ui/src/mindmap/types';

function makeFile(relativePath: string, title?: string, extra?: Partial<MdFile>): MdFile {
  const normalized = relativePath.replace(/\\/g, '/');
  const parts = normalized.split('/').filter(Boolean);
  const fileName = parts.at(-1) ?? normalized;
  return {
    fsPath: `/workspace/${normalized}`,
    relativePath: normalized,
    parts,
    fileName,
    title: title ?? fileName.replace(/\.(md|mdx)$/i, ''),
    extension: fileName.endsWith('.mdx') ? '.mdx' : '.md',
    documentKind: 'markdown',
    ...extra,
  };
}

function overlaps(a: PositionedMindMapNode, b: PositionedMindMapNode): boolean {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

describe('buildDocumentMindMap & relatedFallback', () => {
  test('extracts H2 sections with subHeadings, content badges, summary, and isolated htmlSlice', () => {
    const markdownSource = `---
title: Spatial Architecture
tags: [mindmap, ui]
---

# Spatial Architecture

High-level overview of the spatial board.

## Data Model

Builds nodes and [API Spec](./api.md) references.

### Schema Details

| Field | Type |
| --- | --- |
| id | string |

- [x] Validate schema

## Visual Canvas

Renders SVG edges with [[Graph Layouts|Layouts]] support.

\`\`\`ts
export const zoom = 1;
\`\`\`

\`\`\`mermaid
flowchart LR
  A --> B
\`\`\`

> [!TIP] Keep drag smooth

$$
a^2 + b^2 = c^2
$$
`;

    const fileList: MdFile[] = [
      makeFile('docs/architecture.md', 'Spatial Architecture'),
      makeFile('docs/api.md', 'API Spec'),
      makeFile('docs/graph-layouts.md', 'Graph Layouts'),
      makeFile('docs/changelog.md', 'Changelog'),
    ];

    const map = buildDocumentMindMap({
      filePath: '/workspace/docs/architecture.md',
      relativePath: 'docs/architecture.md',
      markdownSource,
      renderedHtml: '',
      toc: [],
      fileList,
    });

    expect(map.title).toBe('Spatial Architecture');
    expect(map.tags).toEqual(expect.arrayContaining(['mindmap', 'ui']));
    expect(map.summary).toContain('High-level overview');
    expect(map.sections).toHaveLength(2);

    const [dataSec, visualSec] = map.sections;
    expect(dataSec.heading).toBe('Data Model');
    expect(dataSec.anchorId).toBe('data-model');
    expect(dataSec.level).toBe(2);
    expect(dataSec.subHeadings).toEqual(['Schema Details']);
    expect(dataSec.badges).toEqual(expect.arrayContaining(['Table', 'Checklist']));
    expect(dataSec.htmlSlice).toContain('id="data-model"');
    expect(dataSec.htmlSlice).toContain('mdn-table');
    expect(dataSec.htmlSlice).not.toContain('id="visual-canvas"');

    expect(visualSec.heading).toBe('Visual Canvas');
    expect(visualSec.anchorId).toBe('visual-canvas');
    expect(visualSec.badges).toEqual(expect.arrayContaining(['Code', 'Mermaid', 'Callout', 'Math']));
    expect(visualSec.htmlSlice).toContain('mermaid');

    const linked = map.leaves.filter((leaf) => leaf.kind === 'linked');
    expect(linked).toHaveLength(2);
    expect(linked.find((l) => l.relativePath === 'docs/api.md')?.fromSectionId).toBe(dataSec.id);
    expect(linked.find((l) => l.relativePath === 'docs/graph-layouts.md')?.fromSectionId).toBe(visualSec.id);

    const siblings = map.leaves.filter((leaf) => leaf.kind === 'sibling');
    expect(siblings.map((s) => s.relativePath)).toEqual(['docs/changelog.md']);
  });

  test('falls back to H1 then H3 headings when H2 is absent and skips external/self links', () => {
    const h1Doc = `# Alpha\n\nIntro with [ext](https://example.com) and [self](#alpha).\n\n# Beta\n\nBody text.`;
    const h1Map = buildDocumentMindMap({
      filePath: '/workspace/alpha.md',
      relativePath: 'alpha.md',
      markdownSource: h1Doc,
      renderedHtml: '',
      toc: [],
      fileList: [makeFile('alpha.md', 'Alpha')],
    });
    expect(h1Map.sections.map((s) => s.heading)).toEqual(['Alpha', 'Beta']);
    expect(h1Map.sections.every((s) => s.level === 1)).toBe(true);
    expect(h1Map.leaves).toEqual([]);

    const h3Doc = `### Part One\n\nDetail one.\n\n### Part Two\n\nDetail two.`;
    const h3Map = buildDocumentMindMap({
      filePath: '/workspace/parts.md',
      relativePath: 'parts.md',
      markdownSource: h3Doc,
      renderedHtml: '',
      toc: [],
      fileList: [makeFile('parts.md', 'Parts')],
    });
    expect(h3Map.sections.map((s) => s.heading)).toEqual(['Part One', 'Part Two']);
    expect(h3Map.sections.every((s) => s.level === 3)).toBe(true);

    const emptyMap = buildDocumentMindMap({
      filePath: '/workspace/empty.md',
      relativePath: 'empty.md',
      markdownSource: '',
      renderedHtml: '',
      toc: [],
      fileList: [makeFile('empty.md', 'Empty')],
    });
    expect(emptyMap.sections).toEqual([]);

    // Pre-rendered HTML slice reuse, root-level link before H2, parent-relative link, frontmatter tags
    const preRendered = `<section class="mdn-section mdn-section--h2" id="setup"><div class="mdn-section-body"><p>Pre-rendered setup</p></div></section>`;
    const nestedMap = buildDocumentMindMap({
      filePath: '/workspace/docs/sub/entry.md',
      relativePath: 'docs/sub/entry.md',
      markdownSource: `Intro linking [RootTarget](../root-target.md) and [Missing](./missing.md).\n\n## Setup\n\nBody.\n\n## Setup\n\nDuplicate heading.\n`,
      renderedHtml: preRendered,
      toc: [],
      frontmatter: { title: 'Custom FM Title', tags: ['custom-tag', 'mindmap'] },
      fileList: [
        makeFile('docs/sub/entry.md', 'Entry'),
        makeFile('docs/root-target.md', 'Root Target'),
        makeFile('docs/sub/binary.pdf', 'Binary', { documentKind: 'document', extension: '.pdf' }),
      ],
    });
    expect(nestedMap.title).toBe('Custom FM Title');
    expect(nestedMap.sections[0]?.htmlSlice).toBe(preRendered);
    expect(nestedMap.sections[1]?.anchorId).toBe('setup-1');
    const rootLink = nestedMap.leaves.find((l) => l.relativePath === 'docs/root-target.md');
    expect(rootLink?.fromSectionId).toBeUndefined();
    expect(nestedMap.leaves.some((l) => l.relativePath === 'docs/sub/binary.pdf')).toBe(false);
  });

  test('uses insightsSnapshot for related scoring when available and deduplicates linked/sibling', () => {
    const sourceA = `---\ntitle: Cache Engine\ntags: [performance, storage]\n---\n\n## Design\n\nSee [Guide](./guide.md) for setup.`;
    const sourceB = `---\ntitle: Storage Tuning\ntags: [performance, storage]\n---\n\n## Benchmarks\n\nTuning storage cache engine latency.`;
    const sourceC = `# Random Appendix\n\nUnrelated meeting notes.`;

    const docA = analyzeDocument({ path: 'docs/cache.md', source: sourceA, revision: '1' });
    const docB = analyzeDocument({ path: 'other/storage.md', source: sourceB, revision: '1' });
    const docC = analyzeDocument({ path: 'docs/appendix.md', source: sourceC, revision: '1' });
    const docGuide = analyzeDocument({ path: 'docs/guide.md', source: '# Guide\n\nSetup.', revision: '1' });

    const snapshot: WorkspaceInsightsSnapshot = {
      documents: new Map([
        ['docs/cache.md', docA],
        ['other/storage.md', docB],
        ['docs/appendix.md', docC],
        ['docs/guide.md', docGuide],
      ]),
      outboundLinks: new Map(),
      backlinks: new Map(),
      brokenLinks: [],
      tags: new Map(),
      headings: new Map(),
      titles: new Map(),
      revision: 1,
    };

    const fileList: MdFile[] = [
      makeFile('docs/cache.md', 'Cache Engine'),
      makeFile('docs/guide.md', 'Guide'),
      makeFile('other/storage.md', 'Storage Tuning'),
      makeFile('docs/appendix.md', 'Random Appendix'),
    ];

    const map = buildDocumentMindMap({
      filePath: '/workspace/docs/cache.md',
      relativePath: 'docs/cache.md',
      markdownSource: sourceA,
      renderedHtml: '',
      toc: [],
      fileList,
      insightsSnapshot: snapshot,
    });

    const related = map.leaves.filter((l) => l.kind === 'related');
    expect(related.map((l) => l.relativePath)).toContain('other/storage.md');
    expect(related.some((l) => l.relativePath === 'docs/guide.md')).toBe(false);
    expect(related[0]?.score).toBeGreaterThan(0);
    expect(related[0]?.reason).toMatch(/\d+%/);

    const siblings = map.leaves.filter((l) => l.kind === 'sibling');
    expect(siblings.map((s) => s.relativePath)).toEqual(['docs/appendix.md']);

    // Also verify snapshot when source doc is not yet indexed (unsaved file) and target is not in fileList + has outbound links
    const unindexedSnapshot: WorkspaceInsightsSnapshot = {
      ...snapshot,
      documents: new Map([['other/storage.md', docB]]),
      outboundLinks: new Map([
        [
          'other/storage.md',
          [{ sourcePath: 'other/storage.md', targetPath: 'docs/new-cache.md', kind: 'link', referenceKind: 'link', sourceStart: 0, sourceEnd: 10 }],
        ],
      ]),
    };
    const unindexedMap = buildDocumentMindMap({
      filePath: '/workspace/docs/new-cache.md',
      relativePath: 'docs/new-cache.md',
      markdownSource: sourceA,
      renderedHtml: '<section class="mdn-section" id="design"><p>Unclosed section',
      toc: [],
      fileList: [],
      insightsSnapshot: unindexedSnapshot,
    });
    expect(unindexedMap.leaves.some((l) => l.relativePath === 'other/storage.md' && l.kind === 'related')).toBe(true);
  });

  test('falls back cleanly to relatedFallback using fileList + open contentTabs when insightsSnapshot is null', () => {
    const currentSource = `---\ntitle: Mobile Touch Guide\ntags: [touch, gestures]\n---\n\n## Swipe\n\nHorizontal navigation.`;
    const openTab: ContentTab = {
      filePath: '/workspace/notes/gesture-help.md',
      relativePath: 'notes/gesture-help.md',
      fileName: 'gesture-help.md',
      title: 'Gesture Help',
      contentHtml: '<p>Help</p>',
      markdownSource: `---\ntags: [touch, gestures]\n---\n\n## Swipe\n\nLong press touch guide.`,
      frontmatter: { tags: 'touch, gestures' },
      toc: [{ level: 2, text: 'Swipe', id: 'swipe' }],
      previewInfo: null,
    };
    const metadataOnlyTab: ContentTab = {
      filePath: '/workspace/notes/swipe-ref.md',
      relativePath: 'notes/swipe-ref.md',
      fileName: 'swipe-ref.md',
      title: 'Swipe Ref',
      contentHtml: '',
      markdownSource: null,
      frontmatter: { tags: 'touch' },
      toc: [{ level: 2, text: 'Swipe', id: 'swipe' }],
      previewInfo: null,
    };

    const fileList: MdFile[] = [
      makeFile('docs/mobile-touch.md', 'Mobile Touch Guide'),
      makeFile('notes/gesture-help.md', 'Gesture Help'),
      makeFile('notes/swipe-ref.md', 'Swipe Ref'),
      makeFile('guides/touch-shortcuts.md', 'Touch Shortcuts'),
      makeFile('docs/unrelated-license.md', 'MIT License'),
      makeFile('docs/binary.pdf', 'Binary', { documentKind: 'document', extension: '.pdf' }),
    ];

    const map = buildDocumentMindMap({
      filePath: '/workspace/docs/mobile-touch.md',
      relativePath: 'docs/mobile-touch.md',
      markdownSource: currentSource,
      renderedHtml: '',
      toc: [{ level: 2, text: 'Swipe', id: 'swipe' }],
      frontmatter: { tags: ['touch', 'gestures'] },
      fileList,
      contentTabs: [openTab, metadataOnlyTab],
      insightsSnapshot: null,
    });

    const relatedPaths = map.leaves.filter((l) => l.kind === 'related').map((l) => l.relativePath);
    expect(relatedPaths).toContain('notes/gesture-help.md');
    expect(relatedPaths).toContain('notes/swipe-ref.md');
    expect(relatedPaths).toContain('guides/touch-shortcuts.md');
    expect(relatedPaths).not.toContain('docs/unrelated-license.md');

    const siblings = map.leaves.filter((l) => l.kind === 'sibling').map((l) => l.relativePath);
    expect(siblings).toEqual(['docs/unrelated-license.md']);
  });
});

describe('computeMindMapLayout & mindmapTranslations', () => {
  test('computes non-overlapping layouts for mindmap, radial, and frames presets and applies customOffsets', () => {
    const markdownSource = `## Sec A\n\nLinks [One](./one.md) and [Two](./two.md).\n\n## Sec B\n\nLinks [Three](./three.md).\n\n## Sec C\n\nPlain body.`;
    const fileList = [
      makeFile('docs/main.md', 'Main'),
      makeFile('docs/one.md', 'One'),
      makeFile('docs/two.md', 'Two'),
      makeFile('docs/three.md', 'Three'),
      makeFile('docs/sibling.md', 'Sibling'),
    ];
    const map = buildDocumentMindMap({
      filePath: '/workspace/docs/main.md',
      relativePath: 'docs/main.md',
      markdownSource,
      renderedHtml: '',
      toc: [],
      fileList,
    });

    const allOn: Record<MindMapLeafKind, boolean> = { linked: true, related: true, sibling: true };

    for (const preset of ['mindmap', 'radial', 'frames'] as const) {
      const layout = computeMindMapLayout(map, preset, allOn);
      expect(layout.nodes.length).toBe(1 + map.sections.length + map.leaves.length);
      expect(layout.edges.length).toBe(map.sections.length + map.leaves.length);
      for (let i = 0; i < layout.nodes.length; i += 1) {
        for (let j = i + 1; j < layout.nodes.length; j += 1) {
          expect(overlaps(layout.nodes[i], layout.nodes[j])).toBe(false);
        }
      }
      if (preset === 'frames') {
        expect(layout.frames).toHaveLength(3);
      } else {
        expect(layout.frames).toHaveLength(0);
      }
    }

    const base = computeMindMapLayout(map, 'mindmap', allOn);
    const secNode = base.nodes.find((n) => n.kind === 'section')!;
    const shifted = computeMindMapLayout(map, 'mindmap', allOn, {
      [secNode.id]: { x: 120, y: -45 },
    });
    const shiftedSec = shifted.nodes.find((n) => n.id === secNode.id)!;
    expect(shiftedSec.x).toBe(secNode.x + 120);
    expect(shiftedSec.y).toBe(secNode.y - 45);

    const linkedOnly = computeMindMapLayout(map, 'mindmap', { linked: true, related: false, sibling: false });
    expect(linkedOnly.nodes.some((n) => n.leaf?.kind === 'sibling')).toBe(false);

    // Dense 5-section + multi-column root-leaf coverage for frames & edge routing
    const denseSource = [1, 2, 3, 4, 5].map((n) => `## Section ${n}\n\nParagraph ${n}.`).join('\n\n');
    const denseFiles = [
      makeFile('docs/dense.md', 'Dense'),
      makeFile('docs/s1.md', 'S1'),
      makeFile('docs/s2.md', 'S2'),
      makeFile('docs/s3.md', 'S3'),
      makeFile('docs/s4.md', 'S4'),
      makeFile('docs/s5.md', 'S5'),
    ];
    const denseMap = buildDocumentMindMap({
      filePath: '/workspace/docs/dense.md',
      relativePath: 'docs/dense.md',
      markdownSource: denseSource,
      renderedHtml: '',
      toc: [],
      fileList: denseFiles,
    });
    const denseTree = computeMindMapLayout(denseMap, 'mindmap', allOn);
    const siblingXs = new Set(denseTree.nodes.filter((n) => n.leaf?.kind === 'sibling').map((n) => n.x));
    expect(siblingXs.size).toBe(2);
    const rootSiblingEdges = denseTree.edges.filter((e) => e.fromId === 'root' && e.kind === 'sibling');
    expect(rootSiblingEdges.every((e) => e.path.includes(' H '))).toBe(true);

    const denseFrames = computeMindMapLayout(denseMap, 'frames', allOn, {
      root: { x: 0, y: 600 },
    });
    expect(denseFrames.frames).toHaveLength(3);
    expect(denseFrames.edges.some((e) => e.fromId === 'root')).toBe(true);

    const noSecMap = buildDocumentMindMap({
      filePath: '/workspace/docs/plain.md',
      relativePath: 'docs/plain.md',
      markdownSource: 'Just a paragraph without headings.',
      renderedHtml: '',
      toc: [],
      fileList: [makeFile('docs/plain.md', 'Plain'), makeFile('docs/s1.md', 'S1')],
    });
    const noSecLayout = computeMindMapLayout(noSecMap, 'mindmap', allOn);
    expect(noSecLayout.nodes.length).toBe(2);
  });

  test('provides full non-empty translations across all 9 supported locales', () => {
    const locales = ['en', 'vi', 'fr', 'es', 'zh', 'no', 'ja', 'ko', 'ru'] as const;
    const enKeys = Object.keys(MINDMAP_TRANSLATIONS.en).sort();
    for (const locale of locales) {
      const entry = MINDMAP_TRANSLATIONS[locale];
      expect(Object.keys(entry).sort()).toEqual(enKeys);
      for (const value of Object.values(entry)) {
        expect(typeof value).toBe('string');
        expect(value.trim().length).toBeGreaterThan(0);
      }
    }
    expect(getMindMapTranslations('unknown')).toEqual(MINDMAP_TRANSLATIONS.en);
    expect(getMindMapTranslations('vi')).toEqual(MINDMAP_TRANSLATIONS.vi);
  });
});
