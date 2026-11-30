import { useMemo, useRef } from 'react';
import { useCssVars } from '../../utils/useCssVars';
import { ChevronLeftIcon, ChevronRightIcon } from '../shared/icons';

export interface SwipeEdgeIndicatorProps {
  direction: 'back' | 'forward' | null;
  progress: number;
  ready: boolean;
  backLabel: string;
  forwardLabel: string;
}

export function SwipeEdgeIndicator({
  direction,
  progress,
  ready,
  backLabel,
  forwardLabel,
}: SwipeEdgeIndicatorProps) {
  const indicatorRef = useRef<HTMLDivElement>(null);
  const clampedProgress = Math.min(1, Math.max(0, progress));

  useCssVars(
    indicatorRef,
    useMemo(
      () => ({ '--swipe-progress': clampedProgress.toFixed(3) }),
      [clampedProgress],
    ),
  );

  if (!direction || clampedProgress <= 0) return null;

  const label = direction === 'back' ? backLabel : forwardLabel;
  return (
    <div
      ref={indicatorRef}
      className={`swipe-edge-indicator swipe-edge-indicator--${direction}${ready ? ' is-ready' : ''}`}
      role="status"
      aria-live="polite"
    >
      {direction === 'back' ? <ChevronLeftIcon size={15} /> : null}
      <span className="swipe-edge-indicator__label">{label}</span>
      {direction === 'forward' ? <ChevronRightIcon size={15} /> : null}
    </div>
  );
}
