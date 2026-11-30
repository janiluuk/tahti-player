import type { ChannelSoundItem } from '../api/types';

export const TAHTI_SELECTS_SLUG = 'tahti-selects';

const EXCLUDED_ARTISTS = new Set(['yaniho']);

/** Yaniho stays off Tahti Selects: the curated list is other artists' tracks. */
export function isExcludedFromTahtiSelects(artist: {
  artistName?: string | null;
  artistUsername?: string | null;
  channelSlug?: string | null;
}): boolean {
  return [artist.artistUsername, artist.channelSlug, artist.artistName].some(
    (value) =>
      value != null && EXCLUDED_ARTISTS.has(value.trim().toLowerCase()),
  );
}

export type SelectsGalleryTrack = {
  soundId: string;
  title: string;
  artistName: string;
  artistUsername: string | null;
  channelSlug: string;
  bannerUrl: string | null;
  durationSec: number | null;
  audioUrl: string | null;
  peaks?: number[] | null;
};

/** Curated picks to show on the Tahti Selects channel after its own tracks.
 * Skips Yaniho, tracks already on the channel, and picks with no audio. */
export function selectsChannelTracks(
  owned: readonly { id: string }[],
  gallery: readonly SelectsGalleryTrack[],
): ChannelSoundItem[] {
  const ownedIds = new Set(owned.map((item) => item.id));
  return gallery
    .filter(
      (item) =>
        item.audioUrl &&
        !ownedIds.has(item.soundId) &&
        !isExcludedFromTahtiSelects(item),
    )
    .map((item) => ({
      id: item.soundId,
      title: item.title,
      artistName: item.artistName,
      durationSec: item.durationSec,
      bannerUrl: item.bannerUrl,
      audioUrl: item.audioUrl,
      peaks: item.peaks ?? null,
      channelSlug: item.channelSlug,
    }));
}
