import { useEffect } from 'react';

import { useSoundEngagement } from '../../hooks/useSoundEngagement';
import { useSoundLikesStore } from '../../stores/soundLikesStore';

/** Like and repost state for the track page. The hero and the audience tabs
 * both read their counts from here, so the two never disagree. */
export function useTrackEngagement({
  soundId,
  channelSlug,
  userId,
  fallbackLikeCount,
}: {
  soundId: string;
  channelSlug: string | undefined;
  userId: string | undefined;
  fallbackLikeCount: number | null | undefined;
}) {
  const like = useSoundEngagement('like', channelSlug, soundId);
  const repost = useSoundEngagement('repost', channelSlug, soundId);
  const myLikeCount = useSoundLikesStore((s) => s.counts[soundId]);
  const likeActive = like.state?.active;
  useEffect(() => {
    if (userId && likeActive !== undefined) {
      useSoundLikesStore.getState().remember(soundId, likeActive);
    }
  }, [soundId, likeActive, userId]);
  return {
    repost,
    likeCount: myLikeCount ?? like.state?.count ?? fallbackLikeCount ?? 0,
    repostCount: repost.state?.count ?? 0,
  };
}

export type TrackEngagement = ReturnType<typeof useTrackEngagement>;
