import { scoreRelatedDocument, type RelationshipDocument, type RelationshipEvidence } from '../insights/relationships';
import { parseFrontmatterDocument } from '../markdown/frontmatter';
import { parse } from '../markdown/parser';
import { extractDocumentReferences } from '../markdown/references';
import type { ContentTab, MdFile } from '../types';
import type { MindMapLeafNode } from './types';

const STOP_WORDS = new Set([
  'about', 'after', 'again', 'also', 'been', 'before', 'being', 'between', 'could', 'does', 'each',
  'from', 'have', 'into', 'more', 'most', 'other', 'over', 'same', 'some', 'such', 'than', 'that',
  'their', 'then', 'there', 'these', 'they', 'this', 'those', 'through', 'under', 'using', 'very',
  'what', 'when', 'where', 'which', 'while', 'with', 'would', 'your', 'will', 'were', 'them', 'only',
]);

export function normMindMapPath(value: string): string {
  return value.replace(/\\/g, '/').replace(/^\.\//, '').replace(/^\/+/, '').normalize('NFC');
}

export function lowerMindMapPath(value: string): string {
  return normMindMapPath(value).toLocaleLowerCase('en-US');
}

export function mindMapDirname(path: string): string {
  const norm = normMindMapPath(path);
  const slash = norm.lastIndexOf('/');
  return slash < 0 ? '' : norm.slice(0, slash);
}

function extractTermsFromText(text: string): string[] {
  const words = text
    .normalize('NFKC')
    .toLocaleLowerCase('en-US')
    .match(/[\p{L}\p{N}][\p{L}\p{N}_-]{2,}/gu) ?? [];
  return [...new Set(words.filter((word) => word.length >= 4 && !STOP_WORDS.has(word)))].slice(0, 128);
}

function fileTitleTerms(file: MdFile): string[] {
  const stem = file.fileName.replace(/\.(md|mdx)$/i, '');
  const raw = `${file.title} ${stem}`.normalize('NFKC').toLocaleLowerCase('en-US');
  return [...new Set(raw.match(/[\p{L}\p{N}][\p{L}\p{N}_-]{2,}/gu) ?? [])];
}

function parseFrontmatterTags(frontmatter?: Record<string, unknown>): string[] {
  if (!frontmatter) return [];
  const raw = frontmatter.tags;
  if (Array.isArray(raw)) return raw.map((item) => String(item).trim()).filter(Boolean);
  if (typeof raw === 'string') return raw.split(/[,\s]+/).map((item) => item.replace(/^#/, '').trim()).filter(Boolean);
  return [];
}

export function buildRelationshipDocFromMarkdown(input: {
  path: string;
  title: string;
  markdownSource: string;
  headings?: readonly string[];
  frontmatter?: Record<string, unknown>;
  resolvedLinks?: readonly string[];
}): RelationshipDocument {
  const isMdx = /\.mdx$/i.test(input.path);
  const parsed = parse(input.markdownSource, isMdx);
  const fm = parseFrontmatterDocument(input.markdownSource);
  const refs = extractDocumentReferences(input.markdownSource, parsed.tokens);
  const headings = input.headings?.length
    ? [...input.headings]
    : parsed.tokens.flatMap((token) => (token.type === 'heading' ? [token.text] : []));
  const tags = [...new Set([...fm.metadata.tags, ...parseFrontmatterTags(input.frontmatter), ...refs.tags])];
  const links = [...new Set([...(input.resolvedLinks ?? []), ...refs.references.filter((r) => !r.remote && r.target).map((r) => normMindMapPath(r.target))])];
  const plainText = input.markdownSource
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#*_`>|~]/g, ' ');
  return {
    path: normMindMapPath(input.path),
    title: input.title,
    tags,
    headings,
    links,
    terms: extractTermsFromText(plainText),
  };
}

export function formatRelatedReason(score: number, evidence: RelationshipEvidence, sameFolder = false): string {
  const signals: string[] = [];
  if (evidence.directLinks.length > 0) signals.push('link');
  if (evidence.sharedTags.length > 0) signals.push('tags');
  if (evidence.sharedHeadings.length > 0) signals.push('headings');
  if (evidence.sharedTitleTerms.length > 0) signals.push('title');
  if (evidence.sharedTerms.length > 0) signals.push('terms');
  if (sameFolder && signals.length > 0) signals.push('folder');
  const pct = Math.max(1, Math.round(score));
  return signals.length > 0 ? `${pct}% · ${signals.slice(0, 3).join(' & ')}` : `${pct}%`;
}

export interface RelatedFallbackInput {
  readonly currentPath: string;
  readonly currentRelativePath: string;
  readonly currentDoc: RelationshipDocument;
  readonly excludedPaths: ReadonlySet<string>;
  readonly fileList: readonly MdFile[];
  readonly contentTabs?: readonly ContentTab[];
  readonly relatedBadge: string;
  readonly limit?: number;
}

export function computeFallbackRelatedLeaves(input: RelatedFallbackInput): MindMapLeafNode[] {
  const { currentPath, currentRelativePath, currentDoc, excludedPaths, fileList, contentTabs = [], relatedBadge, limit = 6 } = input;
  const currentNorm = lowerMindMapPath(currentRelativePath || currentPath);
  const currentDir = mindMapDirname(currentRelativePath || currentPath);
  const tabByPath = new Map<string, ContentTab>();
  for (const tab of contentTabs) {
    tabByPath.set(lowerMindMapPath(tab.relativePath || tab.filePath), tab);
    tabByPath.set(lowerMindMapPath(tab.filePath), tab);
  }

  const scored: Array<{ file: MdFile; score: number; reason: string }> = [];
  for (const file of fileList) {
    if (file.documentKind === 'document') continue;
    const relKey = lowerMindMapPath(file.relativePath);
    const fsKey = lowerMindMapPath(file.fsPath);
    if (relKey === currentNorm || fsKey === currentNorm) continue;
    if (excludedPaths.has(relKey) || excludedPaths.has(fsKey)) continue;

    const openTab = tabByPath.get(relKey) ?? tabByPath.get(fsKey);
    const candidateDoc: RelationshipDocument = openTab?.markdownSource
      ? buildRelationshipDocFromMarkdown({
          path: file.relativePath,
          title: openTab.title || file.title,
          markdownSource: openTab.markdownSource,
          headings: openTab.toc.map((entry) => entry.text),
          frontmatter: openTab.frontmatter,
        })
      : {
          path: normMindMapPath(file.relativePath),
          title: file.title || file.fileName.replace(/\.(md|mdx)$/i, ''),
          tags: parseFrontmatterTags(openTab?.frontmatter),
          headings: openTab?.toc.map((entry) => entry.text) ?? [],
          links: [],
          terms: fileTitleTerms(file),
        };

    const result = scoreRelatedDocument(currentDoc, candidateDoc);
    const sameFolder = Boolean(currentDir) && mindMapDirname(file.relativePath) === currentDir;
    const adjustedScore = result.score > 0 ? Math.min(100, result.score + (sameFolder ? 4 : 0)) : 0;
    if (adjustedScore <= 0) continue;

    scored.push({
      file,
      score: Math.round(adjustedScore),
      reason: formatRelatedReason(adjustedScore, result.evidence, sameFolder),
    });
  }

  scored.sort((a, b) => b.score - a.score || a.file.relativePath.localeCompare(b.file.relativePath));
  return scored.slice(0, limit).map(({ file, score, reason }) => ({
    id: `leaf:related:${normMindMapPath(file.relativePath || file.fsPath)}`,
    path: file.fsPath,
    relativePath: file.relativePath,
    title: file.title || file.fileName.replace(/\.(md|mdx)$/i, ''),
    kind: 'related',
    badge: relatedBadge,
    reason,
    score,
  }));
}
