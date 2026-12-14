import { Link, useNavigate } from '@tanstack/react-router';
import { useEffect, useMemo, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Card, CardGrid } from '@tahti-player/ui';

import { fetchCollection } from '../api/client';
import type { PublicCollection, TahtiPlayable } from '../api/types';
import { collectionTrackMeta } from '../lib/collectionTrackMeta';
import { placeholderArtworkUrl } from '../lib/placeholderArt';
import { soundIdFromPlayableId } from '../lib/soundId';
import { webT } from '../lib/webT';
import { usePlayerStore } from '../stores/playerStore';
import { PageEmpty, PageError, PageLoading } from './PageStates';
import { PlayableAmbientTrackList } from './PlayableAmbientTrackList';

function collectionToPlayables(col: PublicCollection): TahtiPlayable[] {
  const out: TahtiPlayable[] = [];
  for (const item of col.items) {
    const sound = item.sound;
    if (!sound?.audioUrl) {
      continue;
    }
    const isHls = sound.audioUrl.includes('.m3u8');
    out.push({
      id: `sound:${sound.id}`,
      kind: 'sound',
      title: sound.title,
      artist: col.user.displayName,
      durationSec: sound.durationSec ?? null,
      coverUrl:
        sound.bannerUrl ??
        col.coverUrl ??
        placeholderArtworkUrl(`${col.slug}:${sound.id}`),
      streamUrl: sound.audioUrl,
      protocol: isHls ? 'hls' : 'https',
      channelSlug: sound.channel?.slug,
      releaseDate: sound.createdAt ?? null,
      peaks: sound.peaks ?? null,
    });
  }
  return out;
}

type Props = {
  playlistSlug: string;
  display?: 'tracklist' | 'cards';
  editing?: boolean;
};

export function ChannelPlaylistBlock({
  playlistSlug,
  display = 'tracklist',
  editing,
}: Props) {
  const { t } = useTranslation(['web', 'channel']);
  const navigate = useNavigate();
  const play = usePlayerStore((state) => state.play);
  const enqueue = usePlayerStore((state) => state.enqueue);
  const currentId = usePlayerStore((state) => state.currentId);
  const status = usePlayerStore((state) => state.status);
  const setStatus = usePlayerStore((state) => state.setStatus);
  const [collection, setCollection] = useState<PublicCollection | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    void fetchCollection(playlistSlug)
      .then((result) => {
        if (cancelled) {
          return;
        }
        setCollection(result.data);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) {
          return;
        }
        setCollection(null);
        setLoadError(
          err instanceof Error
            ? err.message
            : t('channel:channelPlaylistBlockLeftovers.couldNotLoadPlaylist'),
        );
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [playlistSlug, attempt]);

  const trackMeta = useMemo(
    () => (collection ? collectionTrackMeta(collection) : undefined),
    [collection],
  );
  const playables = useMemo(
    () => (collection ? collectionToPlayables(collection) : []),
    [collection],
  );

  if (loading) {
    return <PageLoading label={t('loading.loadingPlaylist')} />;
  }

  if (loadError) {
    return (
      <PageError
        title={t('loadErrors.couldNotLoadPlaylist')}
        description={
          editing
            ? t('channel:channelPlaylistBlockBatch35.pickAnother', {
                error: loadError,
              })
            : loadError
        }
        onRetry={() => setAttempt((n) => n + 1)}
      />
    );
  }

  if (!collection) {
    return (
      <PageEmpty
        title={t('empties.playlistUnavailable')}
        description={
          editing
            ? t('channel:channelPlaylistBlockStates.thisPlaylistCouldNotBe')
            : t('channel:channelPlaylistBlockStates.thisPlaylistIsPrivateOr')
        }
      />
    );
  }

  return (
    <section
      className="flex flex-col gap-3"
      data-testid="channel-playlist-block"
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          {!editing ? (
            <h2 className="text-xl font-bold tracking-tight">
              {collection.name}
            </h2>
          ) : (
            <div className="text-sm font-bold tracking-tight">
              {collection.name}
            </div>
          )}
          {collection.description ? (
            <p className="text-foreground-secondary text-xs">
              {collection.description}
            </p>
          ) : null}
        </div>
        <Link
          to="/u/$username/c/$slug"
          params={{
            username: collection.user.username,
            slug: collection.slug,
          }}
          className="text-primary-strong text-xs font-semibold underline-offset-2 hover:underline"
        >
          {t('channel:channelPlaylistBlockBatch35.openPlaylist')}
        </Link>
      </div>
      {playables.length === 0 ? (
        <PageEmpty
          title={t('empties.noPlayableTracksYet')}
          description={t('empties.thisPlaylistHasNoPlayableTracks')}
        />
      ) : display === 'cards' ? (
        <CardGrid className="grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-4">
          {playables.map((item) => {
            const soundId = soundIdFromPlayableId(item.id);
            const isCurrent = currentId === item.id;
            const isPlaying =
              isCurrent && (status === 'playing' || status === 'loading');
            return (
              <Card
                key={item.id}
                src={item.coverUrl ?? undefined}
                title={item.title}
                subtitle={item.artist}
                isPlaying={isPlaying}
                isCurrent={isCurrent}
                playLabel={webT()('a11yNamed.play', { name: item.title })}
                pauseLabel={webT()('a11yNamed.pause', { name: item.title })}
                onPlay={() => {
                  if (isCurrent) {
                    setStatus(isPlaying ? 'paused' : 'playing');
                    return;
                  }
                  play(item);
                }}
                onQueue={() => enqueue(item)}
                queueLabel={webT()('a11yNamed.queue', { name: item.title })}
                onTitleClick={
                  soundId
                    ? () => {
                        void navigate({
                          to: '/t/$id',
                          params: { id: soundId },
                        });
                      }
                    : undefined
                }
              />
            );
          })}
        </CardGrid>
      ) : (
        <PlayableAmbientTrackList
          items={playables}
          compactActions
          getTrackMeta={trackMeta}
        />
      )}
    </section>
  );
}
