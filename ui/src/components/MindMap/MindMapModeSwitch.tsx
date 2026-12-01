import { getMindMapTranslations } from '../../mindmap/mindmapTranslations';
import type { MindMapViewMode } from '../../mindmap/types';
import { TooltipButton } from '../shared/TooltipButton';

export interface MindMapModeSwitchProps {
  readonly mode: MindMapViewMode;
  readonly disabled?: boolean;
  readonly language?: string;
  readonly onChange: (mode: MindMapViewMode) => void;
}

export function MindMapModeSwitch({
  mode,
  disabled = false,
  language,
  onChange,
}: MindMapModeSwitchProps) {
  const t = getMindMapTranslations(language);

  return (
    <div className="mindmap-mode-switch" role="group" aria-label={t.modeSwitchLabel}>
      <TooltipButton
        tooltip={t.pageView}
        portalTooltip
        type="button"
        className={`mindmap-mode-switch__btn${mode === 'page' ? ' is-active' : ''}`}
        aria-pressed={mode === 'page'}
        disabled={disabled}
        onClick={() => onChange('page')}
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="8" y1="13" x2="16" y2="13" />
          <line x1="8" y1="17" x2="13" y2="17" />
        </svg>
      </TooltipButton>
      <TooltipButton
        tooltip={t.graphCards}
        portalTooltip
        type="button"
        className={`mindmap-mode-switch__btn${mode === 'graph' ? ' is-active' : ''}`}
        aria-pressed={mode === 'graph'}
        disabled={disabled}
        onClick={() => onChange('graph')}
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="2" y="9" width="6" height="6" rx="1.5" />
          <rect x="16" y="3" width="6" height="6" rx="1.5" />
          <rect x="16" y="15" width="6" height="6" rx="1.5" />
          <path d="M8 12h4c1.5 0 2-6 4-6M8 12h4c1.5 0 2 6 4 6" />
        </svg>
      </TooltipButton>
    </div>
  );
}
