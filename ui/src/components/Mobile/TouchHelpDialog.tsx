import { useEffect, useMemo, useRef } from 'react';
import type { HelpRegistryEntry } from '../../mobile/helpRegistry';
import { getMobileTranslations } from '../../mobile/mobileTranslations';
import { useCssVars } from '../../utils/useCssVars';
import { CloseIcon } from '../shared/icons';

export interface TouchHelpArmedPillProps {
  visible: boolean;
  x: number;
  y: number;
  label: string;
}

export function TouchHelpArmedPill({ visible, x, y, label }: TouchHelpArmedPillProps) {
  const pillRef = useRef<HTMLDivElement>(null);

  useCssVars(
    pillRef,
    useMemo(
      () => ({
        '--armed-pill-x': `${Math.round(x)}px`,
        '--armed-pill-y': `${Math.round(y)}px`,
      }),
      [x, y],
    ),
  );

  if (!visible) return null;
  return (
    <div ref={pillRef} className="touch-help-armed-pill" role="status" aria-live="polite">
      {label}
    </div>
  );
}

export interface TouchHelpDialogProps {
  entry: HelpRegistryEntry | null;
  canTryAction?: boolean;
  language?: string;
  onClose: () => void;
  onTryAction?: () => void;
}

export function TouchHelpDialog({
  entry,
  canTryAction = false,
  language = 'en',
  onClose,
  onTryAction,
}: TouchHelpDialogProps) {
  const copy = getMobileTranslations(language).helpDialog;

  useEffect(() => {
    if (!entry) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [entry, onClose]);

  if (!entry) return null;

  return (
    <div
      className="touch-help-dialog__backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="touch-help-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="touch-help-dialog-title"
      >
        <header className="touch-help-dialog__header">
          <div className="touch-help-dialog__title-wrap">
            <span className="touch-help-dialog__category">{entry.category}</span>
            <h2 id="touch-help-dialog-title" className="touch-help-dialog__title">{entry.title}</h2>
          </div>
          <button
            type="button"
            className="btn btn--icon touch-help-dialog__close"
            aria-label={copy.close}
            onClick={onClose}
          >
            <CloseIcon size={15} />
          </button>
        </header>

        <div className="touch-help-dialog__body">
          <div className="touch-help-dialog__section">
            <h3 className="touch-help-dialog__label">{copy.whatLabel}</h3>
            <p className="touch-help-dialog__text">{entry.what}</p>
          </div>
          <div className="touch-help-dialog__section">
            <h3 className="touch-help-dialog__label">{copy.howLabel}</h3>
            <p className="touch-help-dialog__text">{entry.how}</p>
          </div>
          <div className="touch-help-dialog__section">
            <h3 className="touch-help-dialog__label">{copy.bestLabel}</h3>
            <p className="touch-help-dialog__text">{entry.best}</p>
          </div>
        </div>

        <footer className="touch-help-dialog__footer">
          {canTryAction && onTryAction ? (
            <button type="button" className="btn touch-help-dialog__try" onClick={onTryAction}>
              {copy.tryAction}
            </button>
          ) : null}
          <button type="button" className="btn btn--primary touch-help-dialog__got-it" onClick={onClose}>
            {copy.gotIt}
          </button>
        </footer>
      </section>
    </div>
  );
}
