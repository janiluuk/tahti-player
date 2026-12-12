import { useEffect, useRef } from 'react';

const STORAGE_PREFIX = 'tahti-shell-scroll:';

function scrollport(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[data-studio-shell]');
}

function storageKey(pathname: string): string {
  return `${STORAGE_PREFIX}${pathname}`;
}

function readScroll(pathname: string): number {
  try {
    const raw = sessionStorage.getItem(storageKey(pathname));
    if (raw == null) {
      return 0;
    }
    const value = Number(raw);
    return Number.isFinite(value) && value >= 0 ? value : 0;
  } catch {
    return 0;
  }
}

function writeScroll(pathname: string, top: number): void {
  try {
    sessionStorage.setItem(storageKey(pathname), String(Math.max(0, top)));
  } catch {
    return;
  }
}

const RESTORE_FRAMES = 120;

function pathOf(location: string): string {
  const query = location.indexOf('?');
  return query < 0 ? location : location.slice(0, query);
}

/**
 * Keeps each page's scroll position in the shell's scroll area, keyed by
 * path and query (so Discover → Events with its filters comes back where it
 * was). A changed query on the same page (picking a filter) leaves the
 * scroll alone. Restoring keeps trying for a couple of seconds while the
 * page is still loading and too short, and stops when the visitor scrolls.
 */
export function useStudioShellScrollRestore(location: string): void {
  const previousLocation = useRef(location);

  useEffect(() => {
    const el = scrollport();
    const leaving = previousLocation.current;
    if (el && leaving !== location) {
      writeScroll(leaving, el.scrollTop);
    }
    previousLocation.current = location;
    if (leaving !== location && pathOf(leaving) === pathOf(location)) {
      return;
    }

    const top = readScroll(location);
    let frame = 0;
    let attempts = 0;
    let stopped = false;
    const port = scrollport();
    const stop = () => {
      stopped = true;
    };
    port?.addEventListener('wheel', stop, { passive: true });
    port?.addEventListener('touchstart', stop, { passive: true });
    port?.addEventListener('keydown', stop);
    const restore = () => {
      const target = scrollport();
      if (!target || stopped) {
        return;
      }
      target.scrollTop = top;
      attempts += 1;
      if (Math.abs(target.scrollTop - top) > 1 && attempts < RESTORE_FRAMES) {
        frame = window.requestAnimationFrame(restore);
      }
    };
    frame = window.requestAnimationFrame(restore);
    return () => {
      stopped = true;
      window.cancelAnimationFrame(frame);
      port?.removeEventListener('wheel', stop);
      port?.removeEventListener('touchstart', stop);
      port?.removeEventListener('keydown', stop);
    };
  }, [location]);
}
