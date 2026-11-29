# Coding Standards (Reviewer Reference)

Judgement-call standards used during code review. Mechanical checks (LOC caps, inline JSX `style={{}}`, translation-key parity, VS Code boundary, semantic tokens, reader `overflow: clip`, `aria-label` literals) are enforced automatically by `tests/contracts/` and `tests/node/`.

## Core Architecture & Parity
- **Offline-first & isolation**: Never add third-party telemetry, cookies, analytics, or external CDNs; all rendering and parsing run locally (`GUIDELINE.md`).
- **Header parity**: Changes to Focus header surfaces (`Topbar`) must carry equivalent treatment to `.app--tab-view .desktop-tabbar` (`DesktopTabBar`), verified across runtimes.
- **Sticky table headers**: Use `overflow: clip` (never `overflow: hidden`) on accordion, section, or reader ancestors wrapping Markdown tables.
- **Localization completeness**: Add every user-visible label, tooltip, category, fallback title, and ARIA string across all 9 locales (`en, vi, fr, es, zh, no, ja, ko, ru`) — never leave inline English template literals or `|| 'Fallback'` strings in TSX/TS helpers.

## Component Hygiene (Judgement Calls)
- **State over DOM scraping**: Read viewport, mode, or overlay state from React hooks (`useMobileWebViewport`, contexts) rather than `document.querySelector('.app--...')`.
- **Single source of modal blockers**: Pass shared blocker booleans from `App.tsx` to hooks/`AppView.tsx` instead of duplicating blocker lists that can drift.
- **Keyboard accessibility & hook stability**: Interactive buttons (`⋮` triggers, sheet actions) must remain keyboard-focusable (`<button>` or `tabIndex={0}` with `Enter`/`Space`); callbacks passed to `useMemo` must use `useCallback` with complete dependencies.
- **Extract shared helpers**: When focus (`ContentTabItem`) and workspace (`DesktopTabItem`, `FileNode`/`TreeNode`) rows share touch-sheet construction, extract one helper rather than duplicating builders.
