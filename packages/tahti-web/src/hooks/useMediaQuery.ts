import { useSyncExternalStore } from 'react';

/** Whether a CSS media query matches now, updating when it changes. False
 * where `matchMedia` is missing. */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      if (typeof window === 'undefined' || !window.matchMedia) {
        return () => undefined;
      }
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    () =>
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.(query).matches),
    () => false,
  );
}
