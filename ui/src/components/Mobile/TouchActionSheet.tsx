import { useEffect } from 'react';
import { getMobileTranslations } from '../../mobile/mobileTranslations';
import { CloseIcon } from '../shared/icons';

export const OPEN_TOUCH_ACTION_SHEET_EVENT = 'mdn-open-touch-action-sheet';

export interface TouchActionSheetItem {
  id: string;
  label: string;
  tone?: 'default' | 'danger';
  onSelect: () => void;
}

export interface TouchActionSheetRequest {
  title: string;
  subtitle?: string;
  helpId: string;
  helpFallbackTitle?: string;
  items: TouchActionSheetItem[];
}

export function requestOpenTouchActionSheet(detail: TouchActionSheetRequest): void {
  window.dispatchEvent(new CustomEvent<TouchActionSheetRequest>(OPEN_TOUCH_ACTION_SHEET_EVENT, { detail }));
}

export interface TouchActionSheetProps {
  request: TouchActionSheetRequest | null;
  language?: string;
  onClose: () => void;
  onOpenHelp: (helpId: string, fallbackTitle?: string) => void;
}

function InfoCircleIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="16" x2="12" y2="12" />
      <line x1="12" y1="8" x2="12.01" y2="8" />
    </svg>
  );
}

export function TouchActionSheet({
  request,
  language = 'en',
  onClose,
  onOpenHelp,
}: TouchActionSheetProps) {
  const copy = getMobileTranslations(language).actionSheet;

  useEffect(() => {
    if (!request) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [request, onClose]);

  if (!request) return null;

  return (
    <div
      className="touch-action-sheet__backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="touch-action-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={request.title}
      >
        <div className="touch-action-sheet__handle" aria-hidden="true" />
        <header className="touch-action-sheet__header">
          <div className="touch-action-sheet__heading">
            <h2 className="touch-action-sheet__title">{request.title}</h2>
            {request.subtitle ? (
              <p className="touch-action-sheet__subtitle">{request.subtitle}</p>
            ) : null}
          </div>
          <div className="touch-action-sheet__header-actions">
            <button
              type="button"
              className="btn touch-action-sheet__help-btn"
              aria-label={copy.helpButton}
              onClick={() => {
                const { helpId, helpFallbackTitle, title } = request;
                onClose();
                onOpenHelp(helpId, helpFallbackTitle ?? title);
              }}
            >
              <InfoCircleIcon />
              <span>{copy.helpButton}</span>
            </button>
            <button
              type="button"
              className="btn btn--icon touch-action-sheet__close-btn"
              aria-label={copy.close}
              onClick={onClose}
            >
              <CloseIcon size={14} />
            </button>
          </div>
        </header>

        <div className="touch-action-sheet__list" role="menu">
          {request.items.map((item) => (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              className={`touch-action-sheet__item${item.tone === 'danger' ? ' is-danger' : ''}`}
              onClick={() => {
                onClose();
                item.onSelect();
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
