/** Content types listed as tracks; DJ sets get their own sections. */
export const TRACK_CONTENT_TYPES = ['TRACK', 'REMIX'];

export const DJ_SET_CONTENT_TYPES = ['DJ_SET'];

export function isDjSet(contentType: string | null | undefined): boolean {
  return contentType?.toUpperCase() === 'DJ_SET';
}

/** Splits rows into tracks and DJ sets, keeping each list's order. */
export function splitDjSets<T>(
  items: readonly T[],
  contentTypeOf: (item: T) => string | null | undefined,
): { tracks: T[]; djSets: T[] } {
  const tracks: T[] = [];
  const djSets: T[] = [];
  for (const item of items) {
    (isDjSet(contentTypeOf(item)) ? djSets : tracks).push(item);
  }
  return { tracks, djSets };
}
