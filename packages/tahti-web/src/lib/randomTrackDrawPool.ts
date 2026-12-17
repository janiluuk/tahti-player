import type { DiscoverTrackItem } from '../api/discover-types';

/**
 * The tracks the random-track widget may draw from.
 *
 * With `reverse` on and genres picked, this drops every track in one of the
 * picked genres, so the draw shows something different. Tracks without a genre
 * stay in: their genre is unknown, so they are not known to be the same.
 */
export function randomTrackDrawPool(
  pool: DiscoverTrackItem[],
  genres: string[],
  reverse: boolean,
): DiscoverTrackItem[] {
  if (!reverse || genres.length === 0) {
    return pool;
  }
  const picked = new Set(genres.map((genre) => genre.toLowerCase()));
  return pool.filter(
    (item) => !item.genre || !picked.has(item.genre.toLowerCase()),
  );
}
