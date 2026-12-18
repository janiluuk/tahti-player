import { getJson, mutate } from './http';
import { isStudioMock } from './mode';

export type LinkedFallbackCollection = {
  id: string;
  slug: string;
  name: string;
  trackCount: number;
};

/** The collection the channel's 24/7 rotation is linked to, if any. A
 * linked collection plays instead of the rotation edited in Studio (an
 * empty one falls back to it). Null when nothing is linked or it can't be
 * read. */
export async function fetchLinkedFallbackCollection(
  channelSlug: string,
): Promise<LinkedFallbackCollection | null> {
  if (isStudioMock()) {
    return null;
  }
  try {
    const rows = await getJson<
      (LinkedFallbackCollection & { active: boolean })[]
    >(`/api/channels/${encodeURIComponent(channelSlug)}/fallback-collections`);
    const active = Array.isArray(rows) ? rows.find((row) => row.active) : null;
    return active
      ? {
          id: active.id,
          slug: active.slug,
          name: active.name,
          trackCount: active.trackCount,
        }
      : null;
  } catch {
    return null;
  }
}

/** Unlinks the collection so the rotation edited in Studio plays again. */
export function unlinkFallbackCollection(channelSlug: string) {
  if (isStudioMock()) {
    return Promise.resolve({ ok: true as const });
  }
  return mutate(
    `/api/channels/${encodeURIComponent(channelSlug)}/fallback-collection`,
    'PATCH',
    { collectionId: null },
  );
}
