/** The most rows one artist may take in a list while other artists can fill
 * it. */
export const MAX_ROWS_PER_ARTIST = 3;

/**
 * Picks up to `limit` items in their original order, with at most `maxPerArtist`
 * items from any one artist.
 *
 * An artist over the cap is only used when the other artists run out before the
 * list is full, so a short pool still fills its list. Items with no artist
 * name are never capped.
 */
export function capItemsPerArtist<T>(
  items: readonly T[],
  artistOf: (item: T) => string | null | undefined,
  {
    limit = items.length,
    maxPerArtist = MAX_ROWS_PER_ARTIST,
  }: { limit?: number; maxPerArtist?: number } = {},
): T[] {
  const counts = new Map<string, number>();
  const chosen = new Set<number>();
  const overflow: number[] = [];

  items.forEach((item, index) => {
    if (chosen.size >= limit) {
      return;
    }
    const key = artistOf(item)?.trim().toLowerCase();
    if (!key) {
      chosen.add(index);
      return;
    }
    const used = counts.get(key) ?? 0;
    if (used < maxPerArtist) {
      counts.set(key, used + 1);
      chosen.add(index);
    } else {
      overflow.push(index);
    }
  });

  for (const index of overflow) {
    if (chosen.size >= limit) {
      break;
    }
    chosen.add(index);
  }

  return items.filter((_, index) => chosen.has(index));
}
