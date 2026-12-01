import { useEffect, useRef } from 'react';
import { getMobileTranslations } from '../../mobile/mobileTranslations';
import { FolderIcon, SearchIcon } from '../shared/icons';

export type MobileDrawerTarget = 'files' | 'search' | 'toc' | 'mode' | 'more';
export type MobileDocumentViewMode = 'rendered' | 'inline-edit' | 'plain' | 'graph';

export interface MobileThumbDockProps {
  visible: boolean;
  activeDrawer: MobileDrawerTarget | null;
  documentViewMode: MobileDocumentViewMode;
  canGraph: boolean;
  graphCardsEnabled?: boolean;
  canEdit: boolean;
  canToc: boolean;
  language?: string;
  onToggleDrawer: (target: MobileDrawerTarget) => void;
  onSelectDocumentMode: (mode: MobileDocumentViewMode) => void;
}

function ModeSwitchSvg() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M9 4v16" />
      <path d="M13 9h5" />
      <path d="M13 13h5" />
    </svg>
  );
}

function OutlineSvg() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="8" y1="6" x2="21" y2="6" />
      <line x1="8" y1="12" x2="21" y2="12" />
      <line x1="8" y1="18" x2="21" y2="18" />
      <circle cx="4" cy="6" r="1" fill="currentColor" />
      <circle cx="4" cy="12" r="1" fill="currentColor" />
      <circle cx="4" cy="18" r="1" fill="currentColor" />
    </svg>
  );
}

function MoreDotsSvg() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="5" cy="12" r="1.9" />
      <circle cx="12" cy="12" r="1.9" />
      <circle cx="19" cy="12" r="1.9" />
    </svg>
  );
}

export function MobileThumbDock({
  visible,
  activeDrawer,
  documentViewMode,
  canGraph,
  graphCardsEnabled = true,
  canEdit,
  canToc,
  language = 'en',
  onToggleDrawer,
  onSelectDocumentMode,
}: MobileThumbDockProps) {
  const copy = getMobileTranslations(language);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!visible || activeDrawer !== 'mode') return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) {
        onToggleDrawer('mode');
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onToggleDrawer('mode');
      }
    };
    document.addEventListener('pointerdown', handlePointerDown, true);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown, true);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [visible, activeDrawer, onToggleDrawer]);

  if (!visible) return null;

  const activeModeLabel =
    documentViewMode === 'inline-edit'
      ? copy.modes.inlineEdit
      : documentViewMode === 'plain'
        ? copy.modes.plain
        : documentViewMode === 'graph'
          ? copy.modes.graph
          : copy.modes.rendered;

  const modeOptions: readonly {
    id: MobileDocumentViewMode;
    label: string;
    helpId: string;
    disabled: boolean;
  }[] = [
    { id: 'rendered', label: copy.modes.rendered, helpId: 'mode-rendered', disabled: false },
    { id: 'inline-edit', label: copy.modes.inlineEdit, helpId: 'mode-inline-edit', disabled: !canEdit },
    { id: 'plain', label: copy.modes.plain, helpId: 'mode-plain', disabled: !canEdit },
    { id: 'graph', label: copy.modes.graph, helpId: 'mode-graph', disabled: !canGraph },
  ];

  return (
    <div ref={wrapRef} className="mobile-thumb-dock-wrap">
      {activeDrawer === 'mode' ? (
        <div className="mobile-mode-popover" role="menu" aria-label={copy.modes.title}>
          <div className="mobile-mode-popover__title">{copy.modes.title}</div>
          {modeOptions.filter((option) => option.id !== 'graph' || graphCardsEnabled).map((option) => (
            <button
              key={option.id}
              type="button"
              role="menuitem"
              data-help-id={option.helpId}
              disabled={option.disabled}
              className={`mobile-mode-popover__item${documentViewMode === option.id ? ' is-active' : ''}`}
              aria-current={documentViewMode === option.id ? 'true' : undefined}
              onClick={() => onSelectDocumentMode(option.id)}
            >
              <span>{option.label}</span>
            </button>
          ))}
        </div>
      ) : null}

      <nav className="mobile-thumb-dock" aria-label={copy.dock.navLabel}>
        <button
          type="button"
          className={`mobile-thumb-dock__btn${activeDrawer === 'files' ? ' is-active' : ''}`}
          data-help-id="dock-files"
          aria-label={copy.dock.files}
          aria-pressed={activeDrawer === 'files'}
          onClick={() => onToggleDrawer('files')}
        >
          <FolderIcon size={16} aria-hidden="true" />
          <span className="mobile-thumb-dock__label">{copy.dock.files}</span>
        </button>

        <button
          type="button"
          className={`mobile-thumb-dock__btn${activeDrawer === 'search' ? ' is-active' : ''}`}
          data-help-id="dock-search"
          aria-label={copy.dock.search}
          aria-pressed={activeDrawer === 'search'}
          onClick={() => onToggleDrawer('search')}
        >
          <SearchIcon size={16} aria-hidden="true" />
          <span className="mobile-thumb-dock__label">{copy.dock.search}</span>
        </button>

        <button
          type="button"
          className={`mobile-thumb-dock__btn${activeDrawer === 'mode' ? ' is-active' : ''}`}
          data-help-id="dock-mode"
          aria-label={`${copy.dock.mode}: ${activeModeLabel}`}
          aria-expanded={activeDrawer === 'mode'}
          aria-haspopup="menu"
          onClick={() => onToggleDrawer('mode')}
        >
          <ModeSwitchSvg />
          <span className="mobile-thumb-dock__label">{activeModeLabel}</span>
        </button>

        <button
          type="button"
          className={`mobile-thumb-dock__btn${activeDrawer === 'toc' ? ' is-active' : ''}`}
          data-help-id="dock-toc"
          aria-label={copy.dock.toc}
          aria-pressed={activeDrawer === 'toc'}
          disabled={!canToc}
          onClick={() => onToggleDrawer('toc')}
        >
          <OutlineSvg />
          <span className="mobile-thumb-dock__label">{copy.dock.toc}</span>
        </button>

        <button
          type="button"
          className={`mobile-thumb-dock__btn${activeDrawer === 'more' ? ' is-active' : ''}`}
          data-help-id="dock-more"
          aria-label={copy.dock.more}
          aria-pressed={activeDrawer === 'more'}
          onClick={() => onToggleDrawer('more')}
        >
          <MoreDotsSvg />
          <span className="mobile-thumb-dock__label">{copy.dock.more}</span>
        </button>
      </nav>
    </div>
  );
}
