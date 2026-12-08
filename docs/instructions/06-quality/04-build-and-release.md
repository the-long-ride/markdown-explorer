---
timestamp: '2026-10-07T00:00:00+07:00'
name: Build and Release Specification
topic: Build commands, version synchronization, release artifacts, and verification
document_type: quality
status: active
ui_spec: false
parent_docs:
- ../00-foundation/06-coverage-matrix.md
related_docs:
- ../../superpowers/specs/2026-09-17-pr48-as-built-sync.md
source_scope:
- package.json
- scripts/sync-versions.mjs
- scripts/configure-tauri-updater.mjs
- .github/scripts/release-notes.mjs
- .github/workflows/release.yml
test_scope:
- tests/contracts/package-config.test.ts
- tests/contracts/release-notes.test.ts
- tests/node/build-regressions.test.mjs
- tests/node/tauri-updater-contract.test.mjs
runtime_scope:
- all
keywords:
- quality
- verification
- release
- version
---

# Build and Release Specification

## Current release state

The current application version is **1.7.2**. PR #73 did not change the product version; its installer branding, CI/coverage gates, PDF font fix, and test infrastructure belong to the next Unreleased cycle.

The Tauri build pulls the `trash` crate from crates.io (`trash = "5"` in `tauri/Cargo.toml`) to move deleted entries to the OS Trash. The real OS-Trash call is not exercised by the Rust unit tests (they inject the removal), so it needs a manual smoke test on a real desktop build.

## Main build commands

| Command | Output |
|---|---|
| `pnpm build` / `pnpm compile` | Shared UI and VS Code compilation |
| `pnpm build:electron` | Electron distribution |
| `pnpm build:electron:nsis` | Windows installed NSIS |
| `pnpm build:electron:portable` | Windows portable |
| `pnpm build:electron:win-zip` | Windows ZIP |
| `pnpm build:electron:mac` | macOS artifacts |
| `pnpm build:electron:linux` | Linux artifacts |
| `pnpm build:tauri` | Tauri desktop artifacts |
| `pnpm build:website-app` | Website application |
| `pnpm package` | VS Code extension package path |

## Versioning

Root `package.json` is the authoritative application version. `prebuild`, `precompile`, and runtime prebuild scripts invoke `scripts/sync-versions.mjs`.

The synchronized targets are:

- `ui/package.json`
- `vscode/package.json`
- `electron/package.json`
- `website-app/package.json`
- `tauri/package.json`
- `tauri/tauri.conf.json`
- `tauri/Cargo.toml`
- public website/LLM version metadata managed by the sync script

A release must not publish with mixed application versions. Version metadata identifies the build target; it does not replace the manual PR/release acceptance gate.

## Signed Tauri updater artifacts

- Release jobs require `TAURI_UPDATER_PUBLIC_KEY`, `TAURI_SIGNING_PRIVATE_KEY`, and its password.
- `scripts/configure-tauri-updater.mjs` replaces the public-key sentinel before build and rejects missing/placeholder input.
- `bundle.createUpdaterArtifacts=true` creates updater signatures.
- Windows uploads NSIS `.exe` plus `.exe.sig`; Linux uploads AppImage plus `.AppImage.sig`; macOS builds `app,dmg` and uploads `.app.tar.gz` plus `.sig`.
- Artifact renaming moves a companion signature with its installer so release pairs stay addressable. Missing updater outputs fail the upload step.

## Tauri Linux compatibility

Both `release.yml` and `build-all.yml` build Tauri Linux packages on `ubuntu-22.04`. This fixes the native build baseline instead of allowing `ubuntu-latest` upgrades to raise the minimum glibc requirement. Rust cache keys include the matrix OS label so native artifacts from a newer Ubuntu baseline are not reused.

The 22.04 build is intended to run on Ubuntu 22.04 and newer releases, including 24.04; this is an expected compatibility range, not evidence of a successful runtime test. Before publishing, extract the rebuilt AppImage, inspect the executable and bundled libraries for unsupported glibc requirements, and verify offline GUI startup on both Ubuntu 22.04 and 24.04. Passing workflow contracts alone does not verify the generated Linux binary.

See [Tauri AppImage limitations](https://v2.tauri.app/distribute/appimage/#limitations) and the [catalog failure report](https://github.com/AppImage/appimage.github.io/pull/9103#issuecomment-5903483585).

## Extension registry Trusted Publishing

The release workflow publishes the same prebuilt VSIX to Open VSX first using the pinned `ovsx` CLI and then to Visual Studio Marketplace using the pinned `@vscode/vsce` CLI. Both use GitHub OIDC, with `id-token: write` restricted to the two publishing jobs. GitHub Release creation and desktop store publishing wait for both registries.

Before the first OIDC release, create the GitHub environments `open-vsx` and `vscode-marketplace` in repository settings. Restrict deployments to the release tags (`v*.*.*`) and the protected default branch (`main`) if manual dispatch from that branch is needed. Configure any required reviewers according to the release approval policy.

### Open VSX

Sign in as an owner of the namespace with a signed Publisher Agreement and an existing active version of the extension. In [Open VSX Trusted Publishers](https://open-vsx.org/user-settings/trusted-publishers), register the GitHub Actions workflow:

| Field | Value |
|---|---|
| Namespace | `the-long-ride` |
| Extension | `vscode-extension-markdown-explorer` |
| Provider | GitHub Actions |
| Organization or user name | `the-long-ride` |
| Repository name | `markdown-explorer` |
| Workflow filename | `release.yml` |
| Environment name | `open-vsx` |

The job runs `ovsx publish <file.vsix> --trusted-publishing --skip-duplicate`. No PAT argument or `OVSX_PAT` environment variable is supplied. After a successful OIDC publish of a new version (look for the trusted publisher marker on the published version), remove obsolete `OPEN_VSX_TOKEN` / `OVSX_PAT` GitHub secrets and revoke any access tokens used only for this workflow.

See [Open VSX Trusted Publishing](https://github.com/eclipse-openvsx/openvsx/wiki/Trusted-Publishing).

### VS Code Marketplace

In the [Visual Studio Marketplace publisher management page](https://marketplace.visualstudio.com/manage/publishers/), open the `the-long-ride` publisher, select Trusted Publishing, and create a policy:

| Field | Value |
|---|---|
| Policy name | Markdown Explorer release |
| Repository owner | `the-long-ride` |
| Repository | `markdown-explorer` |
| Workflow | `release.yml` |
| Environment | `vscode-marketplace` |

The Marketplace job downloads the already built VSIX and uses `vsce publish --oidc --packagePath ... --skip-duplicate` without a PAT fallback. Verify a successful OIDC publish of a new extension version before deleting or revoking the obsolete Marketplace PAT secrets (`VS_MARKETPLACE_TOKEN` / `VSCE_PAT`). Keep the desktop store and Tauri signing credentials.

See [VS Code secure automated publishing](https://code.visualstudio.com/api/working-with-extensions/publishing-extension#publish-with-github-actions-and-trusted-publishing).

## Release verification

1. Run `pnpm run sync-versions` and verify no intended target remains on an older application version.
2. Clean install from the lockfile.
3. Run required tests, static gates, typechecks, coverage gates, and contracts.
4. Build each intended artifact.
5. Inspect artifact names/version/platform/architecture.
6. Verify installed vs portable updater capability.
7. Generate release notes and checksums/signatures according to workflow.
8. Publish only after platform-specific smoke validation and the PR release-acceptance gate.

## Source traceability

| Kind | Path | Purpose |
|---|---|---|
| Implementation | `package.json` | Authoritative version and active build scripts |
| Implementation | `scripts/sync-versions.mjs` | Cross-runtime/site version synchronization |
| Implementation | `scripts/configure-tauri-updater.mjs` | Validates and injects Tauri updater public key |
| Implementation | `.github/scripts/release-notes.mjs` | Release-note generation |
| Implementation | `.github/workflows/release.yml` | Release artifact workflow |
| Verification | `tests/contracts/package-config.test.ts` | Package-version and build configuration expectations |
| Verification | `tests/contracts/release-notes.test.ts` | Release-note expectations |
| Verification | `tests/node/build-regressions.test.mjs` | Build regression coverage |
| Verification | `tests/node/tauri-updater-contract.test.mjs` | Signed updater workflow/runtime contract |

---

[← Continuous Integration Workflows](03-ci-workflows.md) · [Documentation index](../README.md) · [Installers, Stores, and File Associations →](05-installers-stores-associations.md)
