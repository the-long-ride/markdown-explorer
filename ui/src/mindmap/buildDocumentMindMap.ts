import { scoreRelatedDocument, type RelationshipDocument } from '../insights/relationships';
import { createHeadingIdAllocator } from '../markdown/anchors';
import { parseFrontmatterDocument } from '../markdown/frontmatter';
import { rewriteRelativeMediaUrls } from '../markdown/mediaUrls';
import { parse, type BlockToken, type HeadingToken } from '../markdown/parser';
import { extractDocumentReferences, type DocumentReference } from '../markdown/references';
import { HtmlRenderer } from '../markdown/renderer';
import type { MdFile } from '../types';
import { getMindMapTranslations } from './mindmapTranslations';
import {
  buildRelationshipDocFromMarkdown,
  computeFallbackRelatedLeaves,
  formatRelatedReason,
  lowerMindMapPath,
  mindMapDirname,
  normMindMapPath,
} from './relatedFallback';
import type { BuildDocumentMindMapInput, DocumentMindMap, MindMapLeafNode, MindMapSectionNode } from './types';

interface ExtractedSection {
  readonly id: string;
  readonly anchorId: string;
  readonly heading: string;
  readonly level: number;
  readonly tokens: BlockToken[];
  readonly sourceStart: number;
  readonly sourceEnd: number;
  readonly subHeadings: string[];
}

function cleanInlineSummaryText(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!?\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, target, label) => (label || target).trim())
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function summarizeTokens(tokens: readonly BlockToken[], maxLength = 150): string {
  const chunks: string[] = [];
  for (const token of tokens) {
    if (token.type === 'paragraph') chunks.push(cleanInlineSummaryText(token.text));
    else if (token.type === 'blockquote') chunks.push(cleanInlineSummaryText(token.lines.join(' ')));
    else if (token.type === 'list') chunks.push(token.items.slice(0, 3).map((item) => cleanInlineSummaryText(item.text)).join(' · '));
    const joined = chunks.filter(Boolean).join(' ').trim();
    if (joined.length >= maxLength) return `${joined.slice(0, maxLength - 1).trimEnd()}…`;
  }
  const final = chunks.filter(Boolean).join(' ').trim();
  return final.length > maxLength ? `${final.slice(0, maxLength - 1).trimEnd()}…` : final;
}

function detectSectionBadges(tokens: readonly BlockToken[]): string[] {
  const badges = new Set<string>();
  for (const token of tokens) {
    if (token.type === 'table') badges.add('Table');
    else if (token.type === 'code') badges.add(token.lang.trim().toLowerCase() === 'mermaid' ? 'Mermaid' : 'Code');
    else if (token.type === 'math') badges.add('Math');
    else if (token.type === 'list' && token.items.some((item) => item.isTask)) badges.add('Checklist');
    else if (token.type === 'blockquote' && /^\[!(NOTE|TIP|WARNING|IMPORTANT|CAUTION)\]/i.test(token.lines[0] ?? '')) {
      badges.add('Callout');
    }
  }
  return [...badges];
}

function extractBalancedSectionHtml(fullHtml: string, anchorId: string): string | null {
  if (!fullHtml || !anchorId) return null;
  const escaped = anchorId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const openMatch = new RegExp(`<section\\b[^>]*\\bid="${escaped}"[^>]*>`, 'i').exec(fullHtml);
  if (!openMatch) return null;
  const start = openMatch.index;
  const tagRegex = /<\/?section\b[^>]*>/gi;
  tagRegex.lastIndex = start;
  let depth = 0;
  let match: RegExpExecArray | null;
  while ((match = tagRegex.exec(fullHtml)) !== null) {
    if (match[0].startsWith('</')) depth -= 1;
    else depth += 1;
    if (depth === 0) return fullHtml.slice(start, match.index + match[0].length);
  }
  return null;
}

function chooseSectionLevel(tokens: readonly BlockToken[]): number | null {
  const levels = new Set<number>();
  for (const token of tokens) {
    if (token.type === 'heading') levels.add(token.level);
  }
  if (levels.has(2)) return 2;
  if (levels.has(1)) return 1;
  if (levels.has(3)) return 3;
  return null;
}

function extractSections(tokens: readonly BlockToken[], sourceLength: number): ExtractedSection[] {
  const targetLevel = chooseSectionLevel(tokens);
  if (targetLevel === null) return [];

  const nextHeadingId = createHeadingIdAllocator();
  const headingIds = new Map<HeadingToken, string>();
  for (const token of tokens) {
    if (token.type === 'heading') headingIds.set(token, nextHeadingId(token.text));
  }

  const sections: Array<{
    heading: HeadingToken;
    anchorId: string;
    tokens: BlockToken[];
    subHeadings: string[];
    sourceStart: number;
  }> = [];

  for (const token of tokens) {
    if (token.type === 'heading') {
      if (token.level === targetLevel) {
        sections.push({
          heading: token,
          anchorId: headingIds.get(token) ?? 'section',
          tokens: [token],
          subHeadings: [],
          sourceStart: token.sourceStart ?? 0,
        });
        continue;
      }
      if (token.level < targetLevel) {
        continue;
      }
    }
    const active = sections.at(-1);
    if (!active) continue;
    active.tokens.push(token);
    if (token.type === 'heading' && token.level > targetLevel) {
      active.subHeadings.push(token.text);
    }
  }

  return sections.map((sec, index) => {
    const nextStart = sections[index + 1]?.sourceStart ?? sourceLength;
    const lastTokenEnd = sec.tokens.at(-1)?.sourceEnd ?? nextStart;
    return {
      id: `section:${sec.anchorId}`,
      anchorId: sec.anchorId,
      heading: sec.heading.text,
      level: sec.heading.level,
      tokens: sec.tokens,
      sourceStart: sec.sourceStart,
      sourceEnd: Math.max(nextStart, lastTokenEnd),
      subHeadings: sec.subHeadings,
    };
  });
}

function resolveFileReference(
  ref: DocumentReference,
  sourceRelPath: string,
  fileList: readonly MdFile[],
): MdFile | undefined {
  if (ref.remote || ref.kind === 'media' || ref.kind === 'html-media') return undefined;
  const rawTarget = ref.target.trim();
  if (!rawTarget) return undefined;

  const byRel = new Map<string, MdFile>();
  const byStem = new Map<string, MdFile[]>();
  const byTitle = new Map<string, MdFile[]>();
  for (const file of fileList) {
    byRel.set(lowerMindMapPath(file.relativePath), file);
    byRel.set(lowerMindMapPath(file.fsPath), file);
    const stem = file.fileName.replace(/\.(md|mdx)$/i, '').normalize('NFC').toLocaleLowerCase('en-US');
    byStem.set(stem, [...(byStem.get(stem) ?? []), file]);
    const titleKey = file.title.trim().normalize('NFC').toLocaleLowerCase('en-US');
    if (titleKey) byTitle.set(titleKey, [...(byTitle.get(titleKey) ?? []), file]);
  }

  const isWiki = ref.kind === 'wiki-link' || ref.kind === 'wiki-embed';
  const normalizedTarget = rawTarget.replace(/\\/g, '/');
  const explicit = !isWiki || rawTarget.startsWith('.') || rawTarget.startsWith('/') || normalizedTarget.includes('/') || /\.mdx?$/i.test(normalizedTarget);

  if (explicit) {
    const segments = rawTarget.startsWith('/') ? [] : mindMapDirname(sourceRelPath).split('/').filter(Boolean);
    for (const part of normalizedTarget.replace(/^\/+/, '').split('/')) {
      if (!part || part === '.') continue;
      if (part === '..') segments.pop();
      else segments.push(part);
    }
    const candidate = segments.join('/').normalize('NFC').toLocaleLowerCase('en-US');
    return byRel.get(candidate) ?? byRel.get(`${candidate}.md`) ?? byRel.get(`${candidate}.mdx`) ?? byRel.get(lowerMindMapPath(normalizedTarget));
  }

  const key = rawTarget.normalize('NFC').toLocaleLowerCase('en-US');
  return byStem.get(key)?.[0] ?? byTitle.get(key)?.[0];
}

export function buildDocumentMindMap(input: BuildDocumentMindMapInput): DocumentMindMap {
  const { filePath, relativePath, markdownSource, renderedHtml, toc, frontmatter, fileList, contentTabs, insightsSnapshot, language } = input;
  const t = getMindMapTranslations(language);
  const relPath = normMindMapPath(relativePath || filePath);
  const isMdx = /\.mdx$/i.test(relPath);
  const parsed = parse(markdownSource || '', isMdx);
  const fm = parseFrontmatterDocument(markdownSource || '');
  const renderer = new HtmlRenderer({ isMdx, language });
  const fullRenderedHtml = renderedHtml && renderedHtml.includes('class="mdn-section')
    ? renderedHtml
    : rewriteRelativeMediaUrls(renderer.render(parsed.tokens).html, filePath);

  const fileEntry = fileList.find((file) => lowerMindMapPath(file.relativePath) === lowerMindMapPath(relPath) || lowerMindMapPath(file.fsPath) === lowerMindMapPath(filePath));
  const h1Text = parsed.tokens.find((tok): tok is HeadingToken => tok.type === 'heading' && tok.level === 1)?.text ?? toc.find((entry) => entry.level === 1)?.text;
  const fmTitle = typeof frontmatter?.title === 'string' ? frontmatter.title.trim() : fm.metadata.title?.trim();
  const title = fmTitle || h1Text || fileEntry?.title || relPath.split('/').pop()?.replace(/\.(md|mdx)$/i, '') || 'Document';

  const extractedRefs = extractDocumentReferences(markdownSource || '', parsed.tokens);
  const tags = [...new Set([...fm.metadata.tags, ...extractedRefs.tags])];
  const extractedSections = extractSections(parsed.tokens, (markdownSource || '').length);

  const introEnd = extractedSections[0]?.sourceStart ?? (markdownSource || '').length;
  const introTokens = parsed.tokens.filter((tok) => (tok.sourceStart ?? 0) < introEnd && tok.type !== 'heading');
  const summary = summarizeTokens(introTokens.length > 0 ? introTokens : parsed.tokens, 160);

  const sections: MindMapSectionNode[] = extractedSections.map((sec) => {
    const sliced = extractBalancedSectionHtml(fullRenderedHtml, sec.anchorId)
      ?? rewriteRelativeMediaUrls(new HtmlRenderer({ isMdx, language }).render(sec.tokens).html, filePath);
    return {
      id: sec.id,
      anchorId: sec.anchorId,
      heading: sec.heading,
      level: sec.level,
      summary: summarizeTokens(sec.tokens, 130),
      subHeadings: sec.subHeadings,
      badges: detectSectionBadges(sec.tokens),
      htmlSlice: sliced,
    };
  });

  const currentRelLower = lowerMindMapPath(relPath);
  const currentFsLower = lowerMindMapPath(filePath);
  const seenLeafPaths = new Set<string>([currentRelLower, currentFsLower]);
  const linkedLeaves: MindMapLeafNode[] = [];
  const resolvedLinkTargets: string[] = [];

  for (const ref of extractedRefs.references) {
    const targetFile = resolveFileReference(ref, relPath, fileList);
    if (!targetFile) continue;
    const targetRelLower = lowerMindMapPath(targetFile.relativePath);
    const targetFsLower = lowerMindMapPath(targetFile.fsPath);
    resolvedLinkTargets.push(normMindMapPath(targetFile.relativePath));
    if (seenLeafPaths.has(targetRelLower) || seenLeafPaths.has(targetFsLower)) continue;
    seenLeafPaths.add(targetRelLower);
    seenLeafPaths.add(targetFsLower);

    const ownerSection = extractedSections.find((sec) => ref.sourceStart >= sec.sourceStart && ref.sourceStart < sec.sourceEnd);
    linkedLeaves.push({
      id: `leaf:linked:${normMindMapPath(targetFile.relativePath || targetFile.fsPath)}`,
      path: targetFile.fsPath,
      relativePath: targetFile.relativePath,
      title: targetFile.title || targetFile.fileName.replace(/\.(md|mdx)$/i, ''),
      kind: 'linked',
      ...(ownerSection ? { fromSectionId: ownerSection.id } : {}),
      badge: t.badgeLinked,
      reason: ownerSection ? `${t.explicitLink} · ${ownerSection.heading}` : t.explicitLink,
    });
  }

  const currentRelDoc: RelationshipDocument = buildRelationshipDocFromMarkdown({
    path: relPath,
    title,
    markdownSource: markdownSource || '',
    headings: parsed.tokens.flatMap((tok) => (tok.type === 'heading' ? [tok.text] : [])),
    frontmatter,
    resolvedLinks: resolvedLinkTargets,
  });

  let relatedLeaves: MindMapLeafNode[] = [];
  if (insightsSnapshot && insightsSnapshot.documents.size > 0) {
    const fileByNorm = new Map<string, MdFile>();
    for (const file of fileList) {
      fileByNorm.set(lowerMindMapPath(file.relativePath), file);
      fileByNorm.set(lowerMindMapPath(file.fsPath), file);
    }
    const sourceAnalyzed = insightsSnapshot.documents.get(relPath) ?? insightsSnapshot.documents.get(filePath);
    const sourceDoc: RelationshipDocument = sourceAnalyzed
      ? {
          path: normMindMapPath(sourceAnalyzed.path),
          title: sourceAnalyzed.title,
          tags: sourceAnalyzed.tags,
          headings: sourceAnalyzed.headings.map((h) => h.text),
          links: (insightsSnapshot.outboundLinks.get(sourceAnalyzed.path) ?? []).map((link) => normMindMapPath(link.targetPath)),
          terms: sourceAnalyzed.terminology,
        }
      : currentRelDoc;

    const candidates: Array<{ file?: MdFile; docPath: string; title: string; score: number; reason: string }> = [];
    for (const doc of insightsSnapshot.documents.values()) {
      const docKey = lowerMindMapPath(doc.path);
      if (docKey === currentRelLower || docKey === currentFsLower || seenLeafPaths.has(docKey)) continue;
      const targetDoc: RelationshipDocument = {
        path: normMindMapPath(doc.path),
        title: doc.title,
        tags: doc.tags,
        headings: doc.headings.map((h) => h.text),
        links: (insightsSnapshot.outboundLinks.get(doc.path) ?? []).map((link) => normMindMapPath(link.targetPath)),
        terms: doc.terminology,
      };
      const scored = scoreRelatedDocument(sourceDoc, targetDoc);
      if (scored.score <= 0) continue;
      const matchedFile = fileByNorm.get(docKey);
      candidates.push({
        file: matchedFile,
        docPath: matchedFile?.relativePath ?? doc.path,
        title: matchedFile?.title || doc.title,
        score: Math.round(scored.score),
        reason: formatRelatedReason(scored.score, scored.evidence),
      });
    }
    candidates.sort((a, b) => b.score - a.score || a.docPath.localeCompare(b.docPath));
    relatedLeaves = candidates.slice(0, 6).map((item) => {
      seenLeafPaths.add(lowerMindMapPath(item.docPath));
      if (item.file) seenLeafPaths.add(lowerMindMapPath(item.file.fsPath));
      return {
        id: `leaf:related:${normMindMapPath(item.docPath)}`,
        path: item.file?.fsPath ?? item.docPath,
        relativePath: item.docPath,
        title: item.title,
        kind: 'related',
        badge: t.badgeRelated,
        reason: item.reason,
        score: item.score,
      };
    });
  } else {
    relatedLeaves = computeFallbackRelatedLeaves({
      currentPath: filePath,
      currentRelativePath: relPath,
      currentDoc: currentRelDoc,
      excludedPaths: seenLeafPaths,
      fileList,
      contentTabs,
      relatedBadge: t.badgeRelated,
    });
    for (const leaf of relatedLeaves) {
      seenLeafPaths.add(lowerMindMapPath(leaf.relativePath));
      seenLeafPaths.add(lowerMindMapPath(leaf.path));
    }
  }

  const currentFolder = mindMapDirname(relPath);
  const siblingLeaves: MindMapLeafNode[] = fileList
    .filter((file) => {
      if (file.documentKind === 'document') return false;
      const relKey = lowerMindMapPath(file.relativePath);
      const fsKey = lowerMindMapPath(file.fsPath);
      if (seenLeafPaths.has(relKey) || seenLeafPaths.has(fsKey)) return false;
      return mindMapDirname(file.relativePath) === currentFolder;
    })
    .sort((a, b) => a.title.localeCompare(b.title) || a.relativePath.localeCompare(b.relativePath))
    .slice(0, 6)
    .map((file) => ({
      id: `leaf:sibling:${normMindMapPath(file.relativePath || file.fsPath)}`,
      path: file.fsPath,
      relativePath: file.relativePath,
      title: file.title || file.fileName.replace(/\.(md|mdx)$/i, ''),
      kind: 'sibling',
      badge: t.badgeSibling,
      reason: t.sameFolder,
    }));

  return {
    filePath,
    relativePath: relPath,
    title,
    tags,
    summary,
    sections,
    leaves: [...linkedLeaves, ...relatedLeaves, ...siblingLeaves],
  };
}
