import { useState } from 'react';

import { fetchTrackDetail } from '../api/client';
import type { DiscoverTrackItem, TahtiPlayable } from '../api/types';
import { discoverTrackPlayable as toPlayable } from '../lib/discoverTrackPlayable';
import { usePlayerStore } from '../stores/playerStore';

function matchesCurrentTrack(
  currentId: string | null,
  itemId: string,
): boolean {
  if (!currentId) {
    return false;
  }
  if (currentId === itemId) {
    return true;
  }
  const bareId = itemId.replace(/^sound:/, '');
  return currentId === bareId || currentId === `sound:${bareId}`;
}

async function resolveDiscoverPlayable(
  item: DiscoverTrackItem,
): Promise<TahtiPlayable | null> {
  const playable = toPlayable(item);
  if (playable) {
    return playable;
  }
  const result = await fetchTrackDetail(item.id.replace(/^sound:/, ''));
  const detail = result.data;
  if (!detail?.audioUrl) {
    return null;
  }
  return {
    id: item.id,
    kind: 'sound' as const,
    title: detail.title,
    artist: detail.artistName,
    coverUrl: detail.bannerUrl ?? undefined,
    streamUrl: detail.audioUrl,
    protocol: detail.audioUrl.includes('.m3u8')
      ? ('hls' as const)
      : ('https' as const),
    channelSlug: detail.channelSlug,
    durationSec: detail.durationSec,
    peaks: detail.peaks,
  };
}

/** Play / pause / queue a Discover-style track item, fetching its audio URL
 * first when the list didn't include one. Pass `row` from a horizontal
 * Selects-style row so an empty queue fills with the rest of that row. */
export function useDiscoverTrackPlayback(
  item: DiscoverTrackItem,
  opts?: { row?: DiscoverTrackItem[] },
) {
  const play = usePlayerStore((state) => state.play);
  const enqueue = usePlayerStore((state) => state.enqueue);
  const setStatus = usePlayerStore((state) => state.setStatus);
  const currentId = usePlayerStore((state) => state.currentId);
  const status = usePlayerStore((state) => state.status);
  const [loading, setLoading] = useState(false);
  const playable = toPlayable(item);
  const isCurrent = matchesCurrentTrack(currentId, item.id);
  const isPlaying = isCurrent && status === 'playing';

  const resolvePlayable = async () => {
    if (playable) {
      return playable;
    }
    setLoading(true);
    const next = await resolveDiscoverPlayable(item);
    setLoading(false);
    return next;
  };

  const togglePlay = async () => {
    if (isCurrent) {
      setStatus(isPlaying ? 'paused' : 'playing');
      return;
    }
    const next = await resolvePlayable();
    if (!next) {
      return;
    }
    const queueEmpty = usePlayerStore.getState().queue.length === 0;
    const row = opts?.row;
    if (queueEmpty && row && row.length > 1) {
      const index = row.findIndex((rowItem) => rowItem.id === item.id);
      const following = index >= 0 ? row.slice(index + 1) : [];
      setLoading(true);
      const rest: TahtiPlayable[] = [];
      for (const rowItem of following) {
        const resolved = await resolveDiscoverPlayable(rowItem);
        if (resolved) {
          rest.push(resolved);
        }
      }
      setLoading(false);
      play(next, { enqueueRest: rest });
      return;
    }
    play(next);
  };

  const queue = async () => {
    const next = await resolvePlayable();
    if (next) {
      enqueue(next);
    }
  };

  return { isCurrent, isPlaying, loading, togglePlay, queue };
}
