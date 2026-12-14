import { useEffect, useState } from 'react';

export type Presence = {
  mounted: boolean;
  closing: boolean;
};

/** Keeps a closing element mounted for `exitMs` so a CSS exit animation can
 * play; with `exitMs` 0 it unmounts at once. */
export function usePresence(open: boolean, exitMs: number): Presence {
  const [lingering, setLingering] = useState(open);
  if (open && !lingering) {
    setLingering(true);
  }
  const closing = !open && lingering && exitMs > 0;

  useEffect(() => {
    if (open || !lingering) {
      return;
    }
    if (exitMs <= 0) {
      setLingering(false);
      return;
    }
    const timer = window.setTimeout(() => setLingering(false), exitMs);
    return () => window.clearTimeout(timer);
  }, [open, lingering, exitMs]);

  return { mounted: open || closing, closing };
}
