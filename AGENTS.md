# Agent Navigation Pointers

Work directly on the active local branch; read the target docs/contracts before editing shared files.

## Verification Gates
- Fast static checks: `pnpm run lint:loc && pnpm run lint:ui-styles && pnpm run typecheck && pnpm run test:translations && pnpm run test:contracts && pnpm run test:node`
- Sharded UI / coverage / E2E: `pnpm run test:ui`, `pnpm run test:coverage`, `pnpm run test:e2e`
- Cross-runtime builds: `pnpm run build:website-app && pnpm run build && pnpm run build:ui:electron && pnpm run build:ui:tauri`

## Hidden Contract & Mocking Constraints
- **New production files** must be registered in `tests/manifest/*-coverage-manifest.ts` or `tests/manifest/coverage-manifest.test.ts` fails.
- **File size caps**: `.ts`/`.tsx` <= 400 code LOC, `.css` <= 500, `.rs`/`.js` <= 350 (`tests/contracts/source-loc.test.ts`).
- **Source-regex parity tests**:
  - `tests/contracts/vscode-workspace-insights-boundary.test.ts` asserts exact `supportsWorkspaceInsights(...)` strings and keeps scanning out of `vscode/`.
  - `tests/node/header-layout-contracts.test.mjs` asserts the exact `<div className="topbar__breadcrumb-container" data-tauri-drag-region=...>` shape in `ui/src/components/Topbar/Topbar.tsx`.
- **Component unit tests**: several header/tab tests mock `NavigationContext` partially without new exports, omit `AppStateProvider`, or query unique text like `screen.getByText('Markdown Explorer')`. Wrap optional hook lookups safely and keep fallback text distinct.

## Deep Documentation
- Reviewer standards (for `/code-review`, not loaded into implementation upfront): `CODING_STANDARDS.md`
- Contributor architecture & runtime map: `GUIDELINE.md`
- Domain & runtime specs index: `docs/instructions/00-foundation/05-reading-map.md`
