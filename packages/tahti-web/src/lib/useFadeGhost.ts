import { useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';

/** The value shown before the latest change, for `ms` after it, so the old
 * content can be drawn fading out while the new content takes its place.
 * Null on first render, once the window passes, and under reduced motion. */
export function useFadeGhost<T>(value: T, ms: number): T | null {
  const reducedMotion = useReducedMotion();
  const [state, setState] = useState<{ current: T; ghost: T | null }>({
    current: value,
    ghost: null,
  });

  if (!Object.is(state.current, value)) {
    setState({ current: value, ghost: state.current });
  }

  const ghost = state.ghost;
  useEffect(() => {
    if (ghost === null) {
      return;
    }
    const timer = window.setTimeout(() => {
      setState((s) => (Object.is(s.ghost, ghost) ? { ...s, ghost: null } : s));
    }, ms);
    return () => window.clearTimeout(timer);
  }, [ghost, ms]);

  return reducedMotion ? null : ghost;
}
