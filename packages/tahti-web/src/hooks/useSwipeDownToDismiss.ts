import {
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
} from 'react';

import { usePrefersReducedMotion } from '@tahti-player/ui';

export const SWIPE_DISMISS_PX = 56;
const FLICK_PX_PER_MS = 0.5;
const TAP_SLOP_PX = 8;
const EXIT_MS = 180;

/**
 * Drag down to dismiss: the element follows the finger down, then slides
 * away and calls `onDismiss` past a threshold or on a quick flick, and
 * springs back otherwise. A drag never also clicks the button it started
 * on. Off while `enabled` is false.
 */
export function useSwipeDownToDismiss(
  enabled: boolean,
  onDismiss: () => void,
): {
  style: CSSProperties | undefined;
  handlers: {
    onPointerDown: (event: PointerEvent<HTMLElement>) => void;
    onPointerMove: (event: PointerEvent<HTMLElement>) => void;
    onPointerUp: (event: PointerEvent<HTMLElement>) => void;
    onPointerCancel: () => void;
    onClickCapture: (event: MouseEvent<HTMLElement>) => void;
  };
} {
  const reducedMotion = usePrefersReducedMotion();
  const start = useRef<{ y: number; at: number; id: number } | null>(null);
  const dragged = useRef(false);
  const [offset, setOffset] = useState(0);
  const [phase, setPhase] = useState<'idle' | 'drag' | 'settle' | 'exit'>(
    'idle',
  );

  const reset = () => {
    start.current = null;
    setPhase('settle');
    setOffset(0);
  };

  const handlers = {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (!enabled || event.button !== 0) {
        return;
      }
      start.current = {
        y: event.clientY,
        at: Date.now(),
        id: event.pointerId,
      };
      dragged.current = false;
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const from = start.current;
      if (!from || from.id !== event.pointerId) {
        return;
      }
      const dy = Math.max(0, event.clientY - from.y);
      if (!dragged.current && dy > TAP_SLOP_PX) {
        dragged.current = true;
        event.currentTarget.setPointerCapture?.(event.pointerId);
      }
      if (dragged.current) {
        setPhase('drag');
        setOffset(dy);
      }
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => {
      const from = start.current;
      if (!from || from.id !== event.pointerId) {
        return;
      }
      const dy = Math.max(0, event.clientY - from.y);
      const speed = dy / Math.max(1, Date.now() - from.at);
      start.current = null;
      if (!dragged.current) {
        return;
      }
      if (dy >= SWIPE_DISMISS_PX || speed >= FLICK_PX_PER_MS) {
        if (reducedMotion) {
          onDismiss();
          return;
        }
        setPhase('exit');
        setOffset(event.currentTarget.offsetHeight + dy);
        window.setTimeout(() => {
          onDismiss();
          setPhase('idle');
          setOffset(0);
        }, EXIT_MS);
        return;
      }
      reset();
    },
    onPointerCancel: () => {
      if (start.current) {
        reset();
      }
    },
    onClickCapture: (event: MouseEvent<HTMLElement>) => {
      if (dragged.current) {
        event.preventDefault();
        event.stopPropagation();
        dragged.current = false;
      }
    },
  };

  if (!enabled) {
    return { style: undefined, handlers };
  }
  return {
    style: {
      touchAction: 'pan-x',
      transform: offset > 0 ? `translateY(${offset}px)` : undefined,
      opacity:
        phase === 'exit' ? 0 : offset > 0 ? Math.max(0.4, 1 - offset / 240) : 1,
      transition:
        phase === 'drag' || reducedMotion
          ? 'none'
          : `transform ${EXIT_MS}ms ease-out, opacity ${EXIT_MS}ms ease-out`,
    },
    handlers,
  };
}
