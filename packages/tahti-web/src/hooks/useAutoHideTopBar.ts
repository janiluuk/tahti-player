import { useEffect, useState } from 'react';

/** Scroll distance in px under which a move is ignored, so jitter does not flicker the bar. */
export const TOP_BAR_SCROLL_THRESHOLD = 8;

/**
 * Whether the top bar should be collapsed while `scrollerId` scrolls. Moving
 * down hides it; moving up or returning to the top shows it again. Only active
 * when `enabled` (the mobile shell, where the content area is the scroller).
 */
export function useAutoHideTopBar(
  scrollerId: string,
  enabled: boolean,
): boolean {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (!enabled) {
      setHidden(false);
      return;
    }
    const scroller = document.getElementById(scrollerId);
    if (!scroller) {
      return;
    }
    let lastTop = scroller.scrollTop;
    const onScroll = () => {
      const top = scroller.scrollTop;
      if (top <= 0) {
        setHidden(false);
        lastTop = top;
        return;
      }
      const delta = top - lastTop;
      if (Math.abs(delta) < TOP_BAR_SCROLL_THRESHOLD) {
        return;
      }
      setHidden(delta > 0);
      lastTop = top;
    };
    scroller.addEventListener('scroll', onScroll, { passive: true });
    return () => scroller.removeEventListener('scroll', onScroll);
  }, [enabled, scrollerId]);

  return enabled && hidden;
}
