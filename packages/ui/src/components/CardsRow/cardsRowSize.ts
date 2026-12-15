import { useSyncExternalStore } from 'react';

import type { CardsRowLayout } from './CardsRow';

/** Steps of the item size slider, smallest first: a list, three card
 * widths, then tiles as wide as the column. */
export const CARDS_ROW_SIZE_STEPS = [
  { layout: 'list', cardRem: 11.5 },
  { layout: 'cards', cardRem: 9.5 },
  { layout: 'cards', cardRem: 11.5 },
  { layout: 'cards', cardRem: 14.5 },
  { layout: 'full', cardRem: 11.5 },
] as const satisfies readonly { layout: CardsRowLayout; cardRem: number }[];

export const DEFAULT_CARDS_ROW_SIZE = 2;
const STORAGE_KEY = 'tahti.cardsRow.size';
const listeners = new Set<() => void>();

function read(): number | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw == null) {
      return null;
    }
    const value = Number(raw);
    return Number.isInteger(value) &&
      value >= 0 &&
      value < CARDS_ROW_SIZE_STEPS.length
      ? value
      : null;
  } catch {
    return null;
  }
}

/** Saves the size every card row uses, in this browser. */
export function setCardsRowSize(size: number): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(size));
  } catch {
    return;
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      listener();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

/** The saved item size, or null when the user has not picked one. */
export function useSavedCardsRowSize(): number | null {
  return useSyncExternalStore(subscribe, read, () => null);
}

/** The step closest to a layout, for rows whose layout is controlled. */
export function sizeForLayout(layout: CardsRowLayout, saved: number | null) {
  if (saved != null && CARDS_ROW_SIZE_STEPS[saved]?.layout === layout) {
    return saved;
  }
  return layout === 'list' ? 0 : layout === 'full' ? 4 : DEFAULT_CARDS_ROW_SIZE;
}
