import { Link, useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { MediaArtwork, StoryCard, StoryRow } from '@tahti-player/ui';

import { fetchRecentReposts } from '../../api/listen';
import type { RepostFeedItem, TahtiPlayable } from '../../api/types';
import { storyDate } from '../../lib/storyDate';
import { usePlayerStore } from '../../stores/playerStore';

function repostPlayable(item: RepostFeedItem): TahtiPlayable | null {
  if (!item.audioUrl) {
    return null;
  }
  return {
    id: `sound:${item.soundId}`,
    kind: 'sound',
    title: item.title,
    artist: item.trackArtist.displayName || item.trackArtist.username,
    coverUrl: item.bannerUrl ?? undefined,
    peaks: item.peaks ?? null,
    streamUrl: item.audioUrl,
    protocol: 'https',
    channelSlug: item.channelSlug,
  };
}

/** Tracks and sets people reposted lately, on Discover's Feed tab. Hidden
 * while loading and when nothing has been reposted. */
export function RecentRepostsWidget() {
  const { t } = useTranslation(['web', 'discover']);
  const navigate = useNavigate();
  const [items, setItems] = useState<RepostFeedItem[]>([]);
  const play = usePlayerStore((s) => s.play);
  const enqueue = usePlayerStore((s) => s.enqueue);
  const queue = usePlayerStore((s) => s.queue);

  useEffect(() => {
    let cancelled = false;
    void fetchRecentReposts().then(({ data }) => {
      if (!cancelled) {
        setItems(data);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (items.length === 0) {
    return null;
  }

  return (
    <StoryRow title={t('recentReposts.title')} data-testid="recent-reposts">
      {items.map((item, index) => {
        const playable = repostPlayable(item);
        const artist =
          item.trackArtist.displayName || item.trackArtist.username;
        const reposter = item.artist.displayName || item.artist.username;
        const openChannel = () =>
          void navigate({
            to: '/channel/$slug',
            params: { slug: item.channelSlug },
            hash: `sound-item-${item.soundId}`,
          });
        return (
          <StoryCard
            key={item.id}
            index={index}
            data-testid="recent-repost"
            artworkSeed={item.soundId}
            media={
              <MediaArtwork
                size="fill"
                src={item.bannerUrl}
                alt=""
                seed={item.soundId}
                onArtworkClick={openChannel}
                onPlay={playable ? () => play(playable) : undefined}
                playDisabled={!playable}
                playLabel={t('a11yNamed.play', { name: item.title })}
                onQueue={playable ? () => enqueue(playable) : undefined}
                queueDisabled={!playable}
                queueLabel={t('a11yNamed.queue', { name: item.title })}
                queueActive={Boolean(
                  playable && queue.some((entry) => entry.id === playable.id),
                )}
              />
            }
            kind={
              item.contentType === 'DJ_SET'
                ? t('postLabels.repostedSet')
                : t('postLabels.repostedTrack')
            }
            date={storyDate(item.date)}
            dateTime={item.date}
            title={item.title}
            onOpen={openChannel}
            openLabel={t('recentReposts.repostedBy', { name: reposter })}
            excerpt={t('recentReposts.byArtist', { artist })}
            authorName={reposter}
            authorAvatarSrc={item.artist.avatarUrl}
            renderAuthor={(row) => (
              <Link
                to="/u/$username"
                params={{ username: item.artist.username }}
                className="hover:text-foreground w-fit"
              >
                {row}
              </Link>
            )}
          />
        );
      })}
    </StoryRow>
  );
}
