import { useEffect, useMemo, useState } from 'react';

import { fetchTrackRowPeaks } from '../api/trackRowPeaks';
import { soundIdFromPlayableId } from '../lib/soundId';

const known = new Map<string, number[] | null>();
const pending = new Set<string>();
const listeners = new Set<() => void>();

/** Fills in waveforms for rows whose track arrived without `peaks` (artist
 * profiles leave them out of long track lists). Returns peaks keyed by the
 * row's playable id; rows that already have peaks are not fetched. */
export function useRowPeaks(
  items: readonly { id: string; peaks?: number[] | null }[],
): Record<string, number[]> {
  const [version, setVersion] = useState(0);
  const missing = useMemo(() => {
    const ids: string[] = [];
    for (const item of items) {
      if (item.peaks?.length) {
        continue;
      }
      const soundId = soundIdFromPlayableId(item.id);
      if (soundId && !known.has(soundId) && !pending.has(soundId)) {
        ids.push(soundId);
      }
    }
    return ids;
  }, [items]);

  useEffect(() => {
    const listener = () => setVersion((v) => v + 1);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  useEffect(() => {
    if (missing.length === 0) {
      return;
    }
    for (const id of missing) {
      pending.add(id);
    }
    void fetchTrackRowPeaks(missing).then((found) => {
      for (const id of missing) {
        pending.delete(id);
        known.set(id, found[id] ?? null);
      }
      for (const listener of listeners) {
        listener();
      }
    });
  }, [missing]);

  return useMemo(() => {
    void version;
    const out: Record<string, number[]> = {};
    for (const item of items) {
      if (item.peaks?.length) {
        continue;
      }
      const soundId = soundIdFromPlayableId(item.id);
      const peaks = soundId ? known.get(soundId) : null;
      if (peaks) {
        out[item.id] = peaks;
      }
    }
    return out;
  }, [items, version]);
}

export function resetRowPeaksForTests(): void {
  known.clear();
  pending.clear();
}
