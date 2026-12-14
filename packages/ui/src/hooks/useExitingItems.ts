import { useEffect, useMemo, useState } from 'react';

type Leaving<T> = { item: T; after: string | null };

export type ExitingItem<T> = { item: T; exiting: boolean };

const idsKey = (items: readonly { id: string }[]) =>
  items.map((item) => item.id).join('\u0000');

/** `items`, plus the ones just removed kept in place for `exitMs` with
 * `exiting: true`, so they can play an exit animation before unmounting. */
export function useExitingItems<T extends { id: string }>(
  items: readonly T[],
  exitMs: number,
): ExitingItem<T>[] {
  const key = idsKey(items);
  const [previous, setPrevious] = useState({ key, items });
  const [leaving, setLeaving] = useState<Leaving<T>[]>([]);

  if (previous.key !== key) {
    const present = new Set(items.map((item) => item.id));
    const removed =
      exitMs > 0
        ? previous.items.flatMap((item, index) =>
            present.has(item.id)
              ? []
              : [{ item, after: previous.items[index - 1]?.id ?? null }],
          )
        : [];
    const removedIds = new Set(removed.map((entry) => entry.item.id));
    setPrevious({ key, items });
    setLeaving((current) => [
      ...current.filter(
        (entry) =>
          !present.has(entry.item.id) && !removedIds.has(entry.item.id),
      ),
      ...removed,
    ]);
  }

  useEffect(() => {
    if (leaving.length === 0) {
      return;
    }
    const timer = window.setTimeout(() => setLeaving([]), exitMs);
    return () => window.clearTimeout(timer);
  }, [leaving, exitMs]);

  return useMemo(() => {
    const out: ExitingItem<T>[] = items.map((item) => ({
      item,
      exiting: false,
    }));
    for (const entry of leaving) {
      const index =
        entry.after === null
          ? -1
          : out.findIndex((current) => current.item.id === entry.after);
      const at =
        entry.after === null ? 0 : index === -1 ? out.length : index + 1;
      out.splice(at, 0, { item: entry.item, exiting: true });
    }
    return out;
  }, [items, leaving]);
}
