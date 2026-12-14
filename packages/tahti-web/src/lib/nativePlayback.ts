import { toast } from 'sonner';

import { i18n } from '@tahti-player/i18n';

import type { TahtiPlayable } from '../api/types';
import { dateLocaleTag } from './locale';
import {
  playableFromNativeTrack,
  type TahtiNativeLibrary,
} from './nativeLibrary';

/** Most tracks one bulk play / queue action will take. */
const PLAYBACK_LIMIT = 5000;
const BATCH = 500;

/**
 * Turns library track ids into playables, keeping the order given. Missing
 * files are skipped and reported; more than `PLAYBACK_LIMIT` ids are cut
 * (and reported) so a whole-library action can't flood the queue.
 */
export async function preparePlayables(
  library: TahtiNativeLibrary,
  ids: string[],
): Promise<TahtiPlayable[]> {
  const used = ids.slice(0, PLAYBACK_LIMIT);
  const playables: TahtiPlayable[] = [];
  let unavailable = 0;
  for (let start = 0; start < used.length; start += BATCH) {
    const batch = await library.prepareBatch(used.slice(start, start + BATCH));
    unavailable += batch.unavailable;
    for (const item of batch.items) {
      playables.push(playableFromNativeTrack(item.track, item.streamUrl));
    }
  }
  if (unavailable) {
    toast.info(
      i18n.t('library:nativePlayback.missingSkipped', { count: unavailable }),
    );
  }
  if (ids.length > used.length) {
    toast.info(
      i18n.t('library:nativePlayback.limited', {
        used: PLAYBACK_LIMIT.toLocaleString(dateLocaleTag()),
        total: ids.length.toLocaleString(dateLocaleTag()),
      }),
    );
  }
  return playables;
}

/** Unbiased shuffle (Fisher–Yates) of a copy. */
export function shuffled<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swap]] = [copy[swap] as T, copy[index] as T];
  }
  return copy;
}
