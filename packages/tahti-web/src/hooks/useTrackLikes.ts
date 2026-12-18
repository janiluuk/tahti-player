import { useCallback, useEffect } from 'react';
import { toast } from 'sonner';

import type { TahtiPlayable } from '../api/types';
import { trackLikeTarget } from '../lib/trackLikeTarget';
import { useAuthStore } from '../stores/authStore';
import { useLibraryStore } from '../stores/libraryStore';
import { useSoundLikesStore } from '../stores/soundLikesStore';

type LikeableTrack =
  TahtiPlayable | Pick<TahtiPlayable, 'id' | 'kind' | 'channelSlug'>;

function isFullPlayable(track: LikeableTrack): track is TahtiPlayable {
  return 'title' in track && 'streamUrl' in track;
}

/** Track likes for track rows, menus and pages: synced to the account when
 * signed in, or persisted locally in Library when browsing anonymously. */
export function useTrackLikes() {
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const liked = useSoundLikesStore((s) => s.liked);
  const load = useSoundLikesStore((s) => s.load);
  const setLike = useSoundLikesStore((s) => s.setLike);
  const favoriteTracks = useLibraryStore((s) => s.favoriteTracks);
  const toggleFavoriteTrack = useLibraryStore((s) => s.toggleFavoriteTrack);

  useEffect(() => {
    if (userId) {
      void load(userId);
    }
  }, [userId, load]);

  const canLike = useCallback(
    (playable: LikeableTrack) => Boolean(trackLikeTarget(playable)),
    [],
  );

  const isLiked = useCallback(
    (playable: LikeableTrack) => {
      const target = trackLikeTarget(playable);
      if (!target) {
        return false;
      }
      if (userId) {
        return liked.has(target.soundId);
      }
      return favoriteTracks.some((track) => track.id === playable.id);
    },
    [favoriteTracks, liked, userId],
  );

  const toggleLike = useCallback(
    (playable: LikeableTrack) => {
      const target = trackLikeTarget(playable);
      if (!target) {
        return;
      }
      if (!userId) {
        if (
          isFullPlayable(playable) ||
          favoriteTracks.some((track) => track.id === playable.id)
        ) {
          toggleFavoriteTrack(playable as TahtiPlayable);
        }
        return;
      }
      void setLike(
        target.soundId,
        !liked.has(target.soundId),
        target.channelSlug,
      ).then((error) => {
        if (error) {
          toast.error(error);
        }
      });
    },
    [favoriteTracks, liked, setLike, toggleFavoriteTrack, userId],
  );

  return { signedIn: Boolean(userId), canLike, isLiked, toggleLike };
}
