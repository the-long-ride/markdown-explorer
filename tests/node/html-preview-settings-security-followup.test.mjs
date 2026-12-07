import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readProjectSource } from './read-refactored-source.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = readProjectSource;
const locales = ['en', 'vi', 'fr', 'es', 'zh', 'no', 'ja', 'ko', 'ru'];

function isPatchedJsYamlVersion(version) {
  const [major, minor, patch] = version.split('.').map(Number);
  return major > 4 || (major === 4 && (minor > 3 || (minor === 3 && patch >= 0)));
}

function compareVersions(left, right) {
  const leftParts = left.split('.').map(Number);
  const rightParts = right.split('.').map(Number);
  for (let index = 0; index < 3; index += 1) {
    if (leftParts[index] !== rightParts[index]) return leftParts[index] - rightParts[index];
  }
  return 0;
}

function lockfileVersions(lock, packageName) {
  const escapedName = packageName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return [...lock.matchAll(new RegExp(`^\\s*${escapedName}@(\\d+\\.\\d+\\.\\d+):`, 'gm'))].map((match) => match[1]);
}

test('left and right arrow shortcuts use glyph labels', async () => {
  const source = await read('ui/src/utils/shortcuts.ts');
  assert.match(source, /arrowleft:\s*['"]←['"]/i);
  assert.match(source, /arrowright:\s*['"]→['"]/i);
});

test('HTML preview occupies the remaining content viewport and shows a five-second experience banner', async () => {
  const [content, layout, globalCss] = await Promise.all([
    read('ui/src/components/Content/Content.tsx'),
    read('ui/src/styles/global/global-content-layout.css'),
    read('ui/src/styles/global.css'),
  ]);
  assert.match(content, /content__scroll--html-preview/);
  assert.match(content, /mdn-body--html-preview/);
  assert.match(content, /html-preview-experience-banner/);
  assert.match(content, /5_000|5000/);
  assert.match(content, /htmlPreviewExperienceNotice/);
  assert.match(layout + globalCss, /\.content__scroll--html-preview[\s\S]*overflow:\s*hidden/);
  assert.match(layout + globalCss, /\.mdn-body--html-preview[\s\S]*max-width:\s*none/);
  assert.match(layout + globalCss, /\.html-document-view__iframe[\s\S]*flex:\s*1/);
  assert.match(layout + globalCss, /\.html-document-view__iframe[\s\S]*height:\s*100%/);
});

test('HTML files expose browser and preview actions in the Files sidebar menu', async () => {
  const [sidebar, menu, tree] = await Promise.all([
    read('ui/src/components/Sidebar/Sidebar.tsx'),
    read('ui/src/components/Sidebar/SidebarItemMenu.tsx'),
    read('ui/src/components/Sidebar/TreeNode.tsx'),
  ]);
  assert.match(menu, /SidebarItemMenuItem/);
  assert.match(menu, /items\.map/);
  assert.match(sidebar, /openLocalFileInBrowser/);
  assert.match(sidebar, /supportsLocalFileBrowserOpen/);
  assert.match(sidebar, /isHtmlDocumentPath/);
  assert.match(sidebar, /HtmlPreviewIcon/);
  assert.match(sidebar, /MarkdownViewIcon/);
  assert.match(sidebar, /t\.openInBrowser/);
  assert.match(sidebar, /t\.showHtmlPreview/);
  assert.match(sidebar, /t\.showMarkdownView/);
  assert.match(tree, /canRequestItemMenu/);
});

test('HTML preview navigation intent survives loading an unopened file', async () => {
  const [context, effects, model, reducer, tabs] = await Promise.all([
    read('ui/src/contexts/AppStateContext.tsx'),
    read('ui/src/contexts/useAppStateEffects.ts'),
    read('ui/src/contexts/appStateModel.ts'),
    read('ui/src/contexts/appStateReducer.ts'),
    read('ui/src/contexts/contentTabState.ts'),
  ]);
  assert.match(context, /htmlPreviewOverride/);
  assert.match(context, /pendingHtmlPreview/);
  assert.match(effects, /pendingHtmlPreview/);
  assert.match(model, /currentHtmlPreviewOverride/);
  assert.match(reducer, /currentHtmlPreviewOverride/);
  assert.match(tabs, /currentHtmlPreviewOverride/);
});

test('settings and close-all actions use the supplied theme-aware SVG artwork', async () => {
  const icons = await read('ui/src/components/shared/icons.tsx');
  assert.match(icons, /export const CloseAllIcon[\s\S]*viewBox="0 0 122\.88 120\.79"/);
  assert.match(icons, /export const CloseAllIcon[\s\S]*M31\.4,21\.63H92\.08V7\.68/);
  assert.match(icons, /export const ImportSettingsIcon[\s\S]*viewBox="0 0 512 437\.242"/);
  assert.match(icons, /export const ImportSettingsIcon[\s\S]*M\.723 313\.756/);
  const relevant = icons.match(/export const CloseAllIcon[\s\S]*?export const ImportSettingsIcon[\s\S]*?\n\);/)?.[0] ?? '';
  assert.match(relevant, /currentColor/);
});

test('reset shortcut confirmation uses theme styling instead of a bright hard-coded red', async () => {
  const css = await read('ui/src/styles/global/global-settings-actions-dialogs.css');
  const block = css.match(/\.settings-reset-shortcuts-confirm\s*\{[\s\S]*?\}/)?.[0] ?? '';
  assert.match(block, /var\(--/);
  assert.doesNotMatch(block, /#dc2626/i);
});

test('all locales include the HTML experience notice and close-settings text without baked shortcut syntax', async () => {
  const [types, data] = await Promise.all([
    read('ui/src/contexts/translations.ts'),
    read('ui/src/contexts/translationsData.ts'),
  ]);
  assert.match(types, /htmlPreviewExperienceNotice:\s*string/);
  assert.equal(data.match(/htmlPreviewExperienceNotice:/g)?.length ?? 0, locales.length);
  assert.equal(data.match(/closeSettings:/g)?.length ?? 0, locales.length);
  assert.doesNotMatch(data, /closeSettings:\s*["'][^"']*\(Esc\)/);
  assert.match(data, /closeSettings:\s*"Close Settings"/);
});

test('reported vulnerable transitive dependencies are overridden from the pnpm workspace', async () => {
  const [manifest, workspace, lock] = await Promise.all([
    read('package.json'),
    read('pnpm-workspace.yaml'),
    read('pnpm-lock.yaml'),
  ]);

  assert.doesNotMatch(manifest, /"pnpm"\s*:\s*\{[\s\S]*?"overrides"/);
  assert.match(workspace, /overrides:[\s\S]*dompurify:\s*3\.5\.1/);
  assert.match(workspace, /overrides:[\s\S]*js-yaml:\s*\^4\.3\.2/);
  assert.match(workspace, /overrides:[\s\S]*fast-uri:\s*\^?3\.1\.9/);
  assert.match(workspace, /overrides:[\s\S]*fast-xml-parser:\s*\^?5\.12\.0/);
  assert.match(workspace, /overrides:[\s\S]*minimatch@>=7\.0\.0:\s*\^11\.0\.10/);
  assert.match(workspace, /overrides:[\s\S]*rimraf@<3:\s*\^6\.1\.4/);
  assert.match(workspace, /overrides:[\s\S]*'@electron\/asar':\s*\^4\.3\.4/);
  assert.match(workspace, /patchedDependencies:[\s\S]*temp@0\.9\.4:\s*patches\/temp@0\.9\.4\.patch/);

  assert.match(lock, /^overrides:\s*$/m);
  assert.match(lock, /dompurify:\s*3\.5\.1/);
  assert.match(lock, /fast-uri:\s*\^?3\.1\.9/);
  assert.match(lock, /fast-xml-parser:\s*\^?5\.12\.0/);
  const dompurifyVersions = lockfileVersions(lock, 'dompurify');
  assert.ok(dompurifyVersions.length > 0, 'lockfile must contain a resolved dompurify package');
  assert.ok(dompurifyVersions.every((version) => compareVersions(version, '3.5.0') >= 0), `all resolved dompurify versions must be patched: ${dompurifyVersions.join(', ')}`);
  const minimatch11Versions = lockfileVersions(lock, 'minimatch').filter((version) => version.startsWith('11.'));
  assert.ok(minimatch11Versions.length > 0, 'lockfile must contain a resolved minimatch 11 package');
  assert.ok(minimatch11Versions.every((version) => compareVersions(version, '11.0.10') >= 0), `all resolved minimatch 11 versions must be patched: ${minimatch11Versions.join(', ')}`);
  const globVersions = lockfileVersions(lock, 'glob');
  assert.ok(globVersions.every((version) => compareVersions(version, '14.0.6') >= 0), `all resolved glob versions must be patched: ${globVersions.join(', ')}`);
  assert.match(lock, /@electron\/asar@4\.3\.4/);
  assert.match(lock, /rimraf@6\.1\.4/);
  assert.match(lock, /temp@0\.9\.4\(patch_hash=/);
  const jsYamlVersions = [...lock.matchAll(/^\s*js-yaml@(\d+\.\d+\.\d+):/gm)].map((match) => match[1]);
  assert.ok(jsYamlVersions.length > 0, 'lockfile must contain a resolved js-yaml package');
  assert.ok(jsYamlVersions.every(isPatchedJsYamlVersion), `all resolved js-yaml versions must be patched: ${jsYamlVersions.join(', ')}`);
  assert.match(lock, /pdfjs-dist@6\.2\.108/);
  assert.match(lock, /fast-uri@3\.1\.9/);
  assert.match(lock, /fast-xml-parser@5\.12\.1/);
  assert.doesNotMatch(lock, /dompurify@3\.4\.12/);
  assert.doesNotMatch(lock, /fast-uri@3\.1\.3/);
  assert.doesNotMatch(lock, /fast-xml-parser@5\.10\.1/);
  assert.doesNotMatch(lock, /pdfjs-dist@6\.1\.200/);
  const securityFloors = {
    'http-cache-semantics': [4, 3, 0],
    'markdown-it': [14, 3, 3],
    'brace-expansion': [5, 0, 12],
    dompurify: [3, 4, 17],
    'fast-uri': [3, 1, 9],
    'fast-xml-parser': [5, 12, 0],
    katex: [0, 18, 2],
    'source-map-js': [1, 2, 2],
    undici: [7, 30, 1],
    vite: [8, 1, 6],
  };
  for (const [name, floor] of Object.entries(securityFloors)) {
    const versions = [...lock.matchAll(new RegExp(`^  ${name}@(\\d+)\\.(\\d+)\\.(\\d+):`, 'gm'))];
    assert.ok(versions.length > 0, `${name} must be resolved in the lockfile`);
    for (const [, ...parts] of versions) {
      const version = parts.map(Number);
      const firstDifference = version.findIndex((part, index) => part !== floor[index]);
      assert.ok(firstDifference === -1 || version[firstDifference] > floor[firstDifference],
        `${name}@${version.join('.')} is below security floor ${floor.join('.')}`);
    }
  }
});
