import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';

const repoRoot = path.resolve(__dirname, '../..');

function readWorkflow(name: string) {
  return fs.readFileSync(
    path.join(repoRoot, '.github', 'workflows', name),
    'utf8',
  );
}

describe('GitHub Actions workflow contracts', () => {
  test('test workflow uses packageManager as the pnpm version source', () => {
    const workflow = readWorkflow('test.yml');
    expect(workflow).not.toMatch(/pnpm\/action-setup@v4[\s\S]*version:\s*11/);
  });

  test('deploy website workflow uses Node 24 and packageManager pnpm version', () => {
    const workflow = readWorkflow('deploy-website.yml');
    expect(workflow).toMatch(/node-version:\s*['"]?24['"]?/);
    expect(workflow).not.toMatch(/pnpm\/action-setup@v4[\s\S]*version:\s*11/);
  });

  test('test workflow runs sharded runtime unit tests with visible failures and blob coverage', () => {
    const workflow = readWorkflow('test.yml');
    expect(workflow).toContain(
      '--project ui --project electron --project vscode --project website',
    );
    expect(workflow).toContain('--shard=${{ matrix.shard }}/4');
    expect(workflow).toContain('--reporter=default');
    expect(workflow).toContain('--reporter=blob');
    expect(workflow).toContain(
      '--outputFile.blob=blob-reports/shard-${{ matrix.shard }}.json',
    );
    expect(workflow).toContain('VITEST_SKIP_COVERAGE_THRESHOLDS=1');
    expect(workflow).toMatch(
      /- name: Upload blob report\r?\n\s+if: always\(\)\r?\n\s+uses: actions\/upload-artifact@v6/,
    );
  });

  test('tauri CI jobs restore cached target artifacts', () => {
    const workflow = readWorkflow('test.yml');
    const cacheUses = workflow.match(/Swatinem\/rust-cache@v2/g) ?? [];
    expect(cacheUses).toHaveLength(2);
  });

  test('tauri tests run on Windows and macOS', () => {
    const workflow = readWorkflow('test.yml');
    const tauriJob = workflow.slice(
      workflow.indexOf('\n  tauri:'),
      workflow.indexOf('\n  tauri-coverage:'),
    );

    expect(tauriJob).toMatch(/os:\s*\[windows-latest, macos-latest\]/);
    expect(tauriJob).not.toContain("if: runner.os == 'Linux'");
    expect(tauriJob).toContain('pnpm run build:ui:tauri');
    expect(tauriJob).toContain('pnpm run test:tauri');
  });

  test('tauri CI jobs build frontend dist before cargo compiles', () => {
    const workflow = readWorkflow('test.yml');
    const uiBuilds = workflow.match(/pnpm run build:ui:tauri/g) ?? [];
    expect(uiBuilds).toHaveLength(2);
    expect(workflow).toMatch(
      /pnpm run build:ui:tauri[\s\S]*pnpm run test:tauri/,
    );
    expect(workflow).toMatch(
      /pnpm run build:ui:tauri[\s\S]*cargo llvm-cov/,
    );
  });

  test('tauri coverage runs tests once and exports lcov without rerunning them', () => {
    const workflow = readWorkflow('test.yml');
    const serializedCoverageRuns =
      workflow.match(/cargo llvm-cov[\s\S]*?-- --test-threads=1/g) ?? [];
    expect(serializedCoverageRuns).toHaveLength(1);
    expect(workflow).toContain(
      'cargo llvm-cov report --manifest-path tauri/Cargo.toml',
    );
  });

  test('release workflow keeps Electron and Tauri desktop builds separate', () => {
    const workflow = readWorkflow('release.yml');
    expect(workflow).toContain('name: Build Electron Desktop Application');
    expect(workflow).toContain('pnpm run build:electron');
    expect(workflow).toContain('name: Build Tauri Desktop Application');
    expect(workflow).toContain('os: [windows-latest, ubuntu-22.04, macos-latest]');
    expect(workflow).toContain('cargo tauri build --bundles nsis');
    expect(workflow).toContain('target/release/markdown-explorer-tauri.exe');
    expect(workflow).toContain('target/release/bundle/portable/Markdown Explorer Portable.exe');
    expect(workflow).toContain('tauri/target/release/bundle/portable/*.exe');
    expect(workflow).toContain('cargo tauri build --bundles appimage,deb');
    expect(workflow).toContain('cargo tauri build --bundles app,dmg');

    const buildAll = readWorkflow('build-all.yml');
    expect(buildAll).toContain('target/release/markdown-explorer-tauri.exe');
    expect(buildAll).toContain('target/release/bundle/portable/Markdown Explorer Portable.exe');
    expect(buildAll).toContain('tauri/target/release/bundle/portable/*.exe');
  });

  test('release workflow generates grouped download notes', () => {
    const workflow = readWorkflow('release.yml');
    expect(workflow).toContain('node .github/scripts/release-notes.mjs');
    expect(workflow).toContain('RELEASE_ASSETS_DIR: ./release-assets');
    expect(workflow).toContain('body_path: ./release-notes.md');
    expect(workflow).not.toContain('Markdown Explorer release package guide.');
    expect(workflow).toMatch(
      /publish-release:[\s\S]*uses: actions\/checkout@v6/,
    );
    expect(workflow).toContain("safe_base=${base// /.}");
    expect(workflow).toContain('overwrite_files: true');
  });

  test('extension publishing isolates registry OIDC and preserves release gates', () => {
    const release = readWorkflow('release.yml');
    const openVsx = release.slice(
      release.indexOf('\n  publish-open-vsx:'),
      release.indexOf('\n  publish-marketplace:'),
    );
    const marketplace = release.slice(
      release.indexOf('\n  publish-marketplace:'),
      release.indexOf('\n  publish-release:'),
    );
    const githubRelease = release.slice(
      release.indexOf('\n  publish-release:'),
      release.indexOf('\n  desktop-stores:'),
    );

    expect(openVsx).toContain('needs: [build-vscode, build-electron-desktop, build-tauri-desktop]');
    expect(openVsx).toContain('environment: open-vsx');
    expect(openVsx).toContain('contents: read');
    expect(openVsx).toContain('id-token: write');
    expect(openVsx).toContain('name: vscode-extension');
    expect(openVsx).toContain('Expected exactly one VSIX package');
    expect(openVsx).toContain(
      'ovsx@1.4.0 publish "$VSIX_PATH" --trusted-publishing --skip-duplicate',
    );
    expect(marketplace).toContain('needs: publish-open-vsx');
    expect(marketplace).toContain('environment: vscode-marketplace');
    expect(marketplace).toContain('contents: read');
    expect(marketplace).toContain('id-token: write');
    expect(marketplace).toContain('name: vscode-extension');
    expect(marketplace).toContain('Expected exactly one VSIX package');
    expect(marketplace).toContain('@vscode/vsce@4.1.1 publish --oidc --packagePath "$VSIX_PATH" --skip-duplicate');
    expect(githubRelease).toContain('needs: publish-marketplace');
    expect(release.match(/id-token: write/g)).toHaveLength(2);
    expect(release).not.toContain('HaaLeo/');
    expect(release).not.toMatch(/OPEN_VSX_TOKEN|OVSX_PAT|VS_MARKETPLACE_TOKEN|VSCE_PAT/);
  });

  test('release and test downloads use the updated artifact action', () => {
    for (const workflowName of ['release.yml', 'test.yml']) {
      const workflow = readWorkflow(workflowName);
      expect(workflow).toContain('actions/download-artifact@v8.0.2');
      expect(workflow).not.toContain('actions/download-artifact@v6');
    }
  });

  test('desktop store workflow publishes Tauri packages from reusable releases', () => {
    const workflow = readWorkflow('publish-desktop-stores.yml');
    expect(workflow).toContain('workflow_call:');
    expect(workflow).toContain('tauri.microsoft-store.conf.json');
    expect(workflow).toContain('microsoft/microsoft-store-apppublisher@v1.1');
    expect(workflow).toContain('msstore submission update');
    expect(workflow).toContain('msstore submission publish');
    expect(workflow).toContain('SNAPCRAFT_STORE_CREDENTIALS');
    expect(workflow).toContain('snapcraft upload');
    expect(workflow).toContain('dry_run');
  });

  test('desktop store workflow keeps all publishing credentials in secrets', () => {
    const workflow = readWorkflow('publish-desktop-stores.yml');
    expect(workflow).toContain('secrets.AZURE_AD_APPLICATION_CLIENT_ID');
    expect(workflow).toContain('secrets.AZURE_AD_APPLICATION_SECRET');
    expect(workflow).toContain('secrets.AZURE_AD_TENANT_ID');
    expect(workflow).toContain('secrets.MICROSOFT_STORE_SELLER_ID');
    expect(workflow).toContain('secrets.MICROSOFT_STORE_PRODUCT_ID');
    expect(workflow).toContain('secrets.WINDOWS_CERTIFICATE_BASE64');
    expect(workflow).toContain('secrets.WINDOWS_CERTIFICATE_PASSWORD');
    expect(workflow).toContain('secrets.SNAPCRAFT_STORE_CREDENTIALS');
    expect(workflow).not.toMatch(/clientSecret:\s*["']?[A-Za-z0-9_-]{12,}/);
  });

  test('release publishes GitHub Release before reusable desktop-store publishing', () => {
    const release = readWorkflow('release.yml');
    const stores = readWorkflow('publish-desktop-stores.yml');
    const desktopStoresJob = release.match(
      /  desktop-stores:\r?\n([\s\S]*?)(?=\r?\n  [\w-]+:\r?\n|\r?\n*$)/,
    )?.[1];

    expect(release).toContain('publish-release:');
    expect(release).toContain('uses: ./.github/workflows/publish-desktop-stores.yml');
    expect(desktopStoresJob).toBeDefined();
    expect(desktopStoresJob).toMatch(/needs:\s*publish-release/);
    expect(desktopStoresJob).toMatch(/tag:\s*\$\{\{[^}]+\}\}/);
    expect(desktopStoresJob).toMatch(/dry_run:\s*\$\{\{[^}]+\}\}/);
    expect(release).toMatch(/publish-release:[\s\S]*draft:\s*false/);
    expect(release).not.toContain('create-draft-release:');

    expect(stores).toContain('workflow_call:');
    expect(stores).toContain('vars.PUBLISH_MICROSOFT_STORE');
    expect(stores).toContain('vars.PUBLISH_UBUNTU_APP_CENTER');
    expect(stores).toContain('vars.SNAP_CHANNEL');
    expect(stores).not.toMatch(/inputs\.publish_/);
    expect(stores).not.toMatch(/inputs\.snap_channel/);
    expect(stores).not.toContain('STORE_ENVIRONMENT');
  });

});

describe('VS Code launch configuration contracts', () => {
  test('Website debug configuration uses msedge browser debugger without hardcoded user paths', () => {
    const launchJson = JSON.parse(
      fs.readFileSync(path.join(repoRoot, '.vscode', 'launch.json'), 'utf8'),
    ) as { configurations: Array<Record<string, unknown>> };
    const websiteConfig = launchJson.configurations.find(
      (entry) => entry.name === 'Website',
    );

    expect(websiteConfig).toBeDefined();
    expect(websiteConfig?.type).toBe('msedge');
    expect(websiteConfig?.request).toBe('launch');
    expect(websiteConfig?.preLaunchTask).toBe('dev: website-app');
    expect(websiteConfig?.url).toBe('http://localhost:5173/markdown-explorer/');
    expect(websiteConfig?.runtimeExecutable).toBeUndefined();
  });
});
