import { useEffect, useRef, useState } from 'react';
import { getMobileTranslations } from '../../mobile/mobileTranslations';
import { CloseIcon } from '../shared/icons';

export interface TouchGuideModalProps {
  isOpen: boolean;
  language?: string;
  onDismiss: () => void;
}

type PracticePhase = 'idle' | 'charging' | 'armed' | 'done';

const CHARGE_DELAY_MS = 120;
const ARMED_DELAY_MS = 450;
const MOVE_CANCEL_PX = 10;

export function TouchGuideModal({ isOpen, language = 'en', onDismiss }: TouchGuideModalProps) {
  const copy = getMobileTranslations(language).touchGuide;
  const [practicePhase, setPracticePhase] = useState<PracticePhase>('idle');
  const timersRef = useRef<{ charge?: number; arm?: number }>({});
  const startPointRef = useRef<{ x: number; y: number } | null>(null);
  const phaseRef = useRef<PracticePhase>('idle');
  phaseRef.current = practicePhase;

  const clearTimers = () => {
    if (timersRef.current.charge !== undefined) window.clearTimeout(timersRef.current.charge);
    if (timersRef.current.arm !== undefined) window.clearTimeout(timersRef.current.arm);
    timersRef.current = {};
  };

  useEffect(() => {
    if (!isOpen) {
      clearTimers();
      setPracticePhase('idle');
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onDismiss();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      clearTimers();
    };
  }, [isOpen, onDismiss]);

  if (!isOpen) return null;

  const handlePracticePointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    clearTimers();
    startPointRef.current = { x: event.clientX, y: event.clientY };
    setPracticePhase('idle');
    timersRef.current.charge = window.setTimeout(() => {
      setPracticePhase('charging');
    }, CHARGE_DELAY_MS);
    timersRef.current.arm = window.setTimeout(() => {
      setPracticePhase('armed');
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(12);
      }
    }, ARMED_DELAY_MS);
  };

  const handlePracticePointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!startPointRef.current) return;
    const distance = Math.hypot(
      event.clientX - startPointRef.current.x,
      event.clientY - startPointRef.current.y,
    );
    if (distance > MOVE_CANCEL_PX) {
      clearTimers();
      startPointRef.current = null;
      if (phaseRef.current !== 'done') setPracticePhase('idle');
    }
  };

  const handlePracticePointerUp = () => {
    clearTimers();
    startPointRef.current = null;
    if (phaseRef.current === 'armed') {
      setPracticePhase('done');
    } else if (phaseRef.current !== 'done') {
      setPracticePhase('idle');
    }
  };

  const handlePracticeCancel = () => {
    clearTimers();
    startPointRef.current = null;
    if (phaseRef.current !== 'done') setPracticePhase('idle');
  };

  const practiceLabel =
    practicePhase === 'done'
      ? copy.practiceDone
      : practicePhase === 'armed'
        ? copy.practiceArmed
        : practicePhase === 'charging'
          ? copy.practiceCharging
          : copy.practiceIdle;

  const practiceClass = [
    'touch-guide-practice-btn',
    practicePhase === 'charging' ? 'is-hold-charging' : '',
    practicePhase === 'armed' ? 'is-hold-armed' : '',
    practicePhase === 'done' ? 'is-practice-done' : '',
  ].filter(Boolean).join(' ');

  return (
    <div
      className="touch-guide-modal__backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onDismiss();
      }}
    >
      <section
        className="touch-guide-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="touch-guide-title"
      >
        <header className="touch-guide-modal__header">
          <div>
            <h2 id="touch-guide-title" className="touch-guide-modal__title">{copy.title}</h2>
            <p className="touch-guide-modal__subtitle">{copy.subtitle}</p>
          </div>
          <button
            type="button"
            className="btn btn--icon touch-guide-modal__close"
            aria-label={copy.close}
            onClick={onDismiss}
          >
            <CloseIcon size={15} />
          </button>
        </header>

        <div className="touch-guide-modal__gestures">
          <div className="touch-guide-card">
            <span className="touch-guide-card__badge" aria-hidden="true">1</span>
            <div className="touch-guide-card__content">
              <h3 className="touch-guide-card__title">{copy.g1Title}</h3>
              <p className="touch-guide-card__desc">{copy.g1Desc}</p>
            </div>
          </div>
          <div className="touch-guide-card">
            <span className="touch-guide-card__badge" aria-hidden="true">2</span>
            <div className="touch-guide-card__content">
              <h3 className="touch-guide-card__title">{copy.g2Title}</h3>
              <p className="touch-guide-card__desc">{copy.g2Desc}</p>
            </div>
          </div>
          <div className="touch-guide-card">
            <span className="touch-guide-card__badge" aria-hidden="true">3</span>
            <div className="touch-guide-card__content">
              <h3 className="touch-guide-card__title">{copy.g3Title}</h3>
              <p className="touch-guide-card__desc">{copy.g3Desc}</p>
            </div>
          </div>
        </div>

        <div className="touch-guide-practice">
          <div className="touch-guide-practice__label">{copy.practiceTitle}</div>
          <button
            type="button"
            className={practiceClass}
            data-help-id="touch-practice"
            aria-label={copy.practiceIdle}
            onPointerDown={handlePracticePointerDown}
            onPointerMove={handlePracticePointerMove}
            onPointerUp={handlePracticePointerUp}
            onPointerCancel={handlePracticeCancel}
            onContextMenu={(event) => event.preventDefault()}
          >
            {practiceLabel}
          </button>
        </div>

        <footer className="touch-guide-modal__footer">
          <p className="touch-guide-modal__note">{copy.footerNote}</p>
          <button type="button" className="btn btn--primary touch-guide-modal__confirm" onClick={onDismiss}>
            {copy.gotIt}
          </button>
        </footer>
      </section>
    </div>
  );
}
