import { useCanGoBack, useRouter } from '@tanstack/react-router';
import { useEffect } from 'react';

const EDITABLE =
  'input, textarea, select, [contenteditable=""], [contenteditable="true"]';
const OPEN_LAYER = [
  '[role="dialog"]',
  '[role="alertdialog"]',
  '[role="menu"]',
  '[role="listbox"]',
  '[aria-modal]',
  '[aria-haspopup][aria-expanded="true"]',
  '[aria-controls][aria-expanded="true"]',
].join(', ');

/** Whether an Escape press belongs to something else on the page: a field
 * being typed in, or an open dialog, menu, list or popup (those close on
 * Escape themselves). */
function escapeTakenElsewhere(event: KeyboardEvent): boolean {
  if (event.defaultPrevented || event.repeat) {
    return true;
  }
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
    return true;
  }
  const target = event.target;
  if (target instanceof Element && target.closest(EDITABLE)) {
    return true;
  }
  return document.querySelector(OPEN_LAYER) !== null;
}

/**
 * Escape on a full view (event page, track page) goes back to the listing it
 * was opened from, filters and all. A page reached by a direct link has no
 * in-app history and leaves Escape alone.
 */
export function useEscapeBack(enabled = true) {
  const router = useRouter();
  const canGoBack = useCanGoBack();
  useEffect(() => {
    if (!enabled || !canGoBack) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || escapeTakenElsewhere(event)) {
        return;
      }
      event.preventDefault();
      router.history.back();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enabled, canGoBack, router]);
}
