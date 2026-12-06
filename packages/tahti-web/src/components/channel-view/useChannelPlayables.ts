import { useMemo } from 'react';

import { soundItemToPlayable } from '../../api/client';
import type {
  ChannelSoundItem,
  PublicProfileTrack,
  TahtiPlayable,
} from '../../api/types';
import { profileTrackToPlayable } from '../../lib/artistProfile';
import { isPinned } from '../../lib/pinnedTracks';

/** The channel's tracks as playables: pinned ones first (newest pin on
 * top), then the rest of the catalog, plus every playable id for quick
 * "is this one of ours" checks. When channel items map to nothing playable
 * (missing audioUrl / embed), fall back to the artist profile track list so
 * the page matches latest-tracks / profile instead of a false empty. */
export function useChannelPlayables(
  sounds: ChannelSoundItem[],
  slug: string,
  profileTracks: PublicProfileTrack[] = [],
  artistName = '',
) {
  return useMemo(() => {
    const pinnedItems = [...sounds]
      .filter((item) => isPinned(item))
      .sort((a, b) => (b.pinnedAt ?? '').localeCompare(a.pinnedAt ?? ''));
    const pinnedIds = new Set(pinnedItems.map((i) => i.id));
    const toPlayable = (item: ChannelSoundItem) =>
      soundItemToPlayable(item, slug);
    let pinnedPlayables = pinnedItems
      .map(toPlayable)
      .filter((p): p is TahtiPlayable => Boolean(p));
    let catalogPlayables = sounds
      .filter((item) => !pinnedIds.has(item.id))
      .map(toPlayable)
      .filter((p): p is TahtiPlayable => Boolean(p));

    if (
      pinnedPlayables.length === 0 &&
      catalogPlayables.length === 0 &&
      profileTracks.length > 0
    ) {
      const pinnedProfile = [...profileTracks]
        .filter((track) => isPinned(track))
        .sort((a, b) => (b.pinnedAt ?? '').localeCompare(a.pinnedAt ?? ''));
      const pinnedProfileIds = new Set(pinnedProfile.map((track) => track.id));
      const fromProfile = (track: PublicProfileTrack) =>
        profileTrackToPlayable(track, artistName || slug, slug);
      pinnedPlayables = pinnedProfile
        .map(fromProfile)
        .filter((p): p is TahtiPlayable => Boolean(p));
      catalogPlayables = profileTracks
        .filter((track) => !pinnedProfileIds.has(track.id))
        .map(fromProfile)
        .filter((p): p is TahtiPlayable => Boolean(p));
    }

    return {
      pinnedPlayables,
      catalogPlayables,
      channelTrackIds: new Set(
        [...pinnedPlayables, ...catalogPlayables].map((p) => p.id),
      ) as ReadonlySet<string>,
    };
  }, [sounds, slug, profileTracks, artistName]);
}
