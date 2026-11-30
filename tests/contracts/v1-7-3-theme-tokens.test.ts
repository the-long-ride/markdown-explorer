import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';

const ROOT = resolve(import.meta.dirname, '../..');
const V173_CSS_FILES = [
  'ui/src/styles/global/global-mobile-shell.css',
  'ui/src/styles/global/global-mobile-touch.css',
  'ui/src/styles/global/global-mindmap-canvas.css',
  'ui/src/styles/global/global-mindmap-reader.css',
] as const;

const FORBIDDEN_COLOR_RE = /#[0-9a-fA-F]{3,8}\b|\b(?:rgb|rgba|hsl|hsla)\s*\(/g;

describe('v1.7.3 Mobile Web & Mind Map theme token contracts', () => {
  test.each(V173_CSS_FILES)('%s uses semantic CSS variables exclusively (zero hardcoded hex/rgb/hsl colors)', async (relativePath) => {
    const raw = await readFile(resolve(ROOT, relativePath), 'utf8');
    const withoutComments = raw.replace(/\/\*[\s\S]*?\*\//g, '');
    const hardcodedColors = withoutComments.match(FORBIDDEN_COLOR_RE) ?? [];
    expect(hardcodedColors, `Found hardcoded color literals in ${relativePath}: ${hardcodedColors.join(', ')}`).toEqual([]);
    expect(withoutComments).toContain('var(--bg');
    expect(withoutComments).toContain('var(--tx');
    expect(withoutComments).toContain('var(--bd');
    expect(withoutComments).toContain('var(--accent');
  });

  test('ui/src/styles/global.css imports all 4 v1.7.3 stylesheets exactly once', async () => {
    const globalCss = await readFile(resolve(ROOT, 'ui/src/styles/global.css'), 'utf8');
    for (const file of V173_CSS_FILES) {
      const importPath = `./global/${file.split('/').pop()}`;
      const occurrences = globalCss.split(`@import '${importPath}';`).length - 1;
      expect(occurrences, `${importPath} must be imported exactly once in global.css`).toBe(1);
    }
  });
});
