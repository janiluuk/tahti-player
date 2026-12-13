import { HeartIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';

import {
  fetchUserLikes,
  likedTrackMeta,
  likedTrackToPlayable,
} from '../../api/likes';
import type { TahtiPlayable } from '../../api/types';
import { PageError } from '../PageStates';
import { PlayableAmbientTrackList } from '../PlayableAmbientTrackList';
import { Eyebrow } from '../tahti/Eyebrow';

export function ArtistLikes({ username }: { username: string }) {
  const { t } = useTranslation(['web', 'channel']);
  const [items, setItems] = useState<TahtiPlayable[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setItems([]);
    setLoadError(null);
    void fetchUserLikes(username).then((result) => {
      if (cancelled) {
        return;
      }
      const reason =
        result.meta.source === 'api' ? (result.meta.reason ?? null) : null;
      if (reason) {
        setLoadError(reason);
        return;
      }
      if (!result.showLikes) {
        return;
      }
      setItems(
        result.data.flatMap((track) => {
          const playable = likedTrackToPlayable(track);
          return playable ? [playable] : [];
        }),
      );
    });
    return () => {
      cancelled = true;
    };
  }, [username, reloadKey]);

  if (loadError) {
    return (
      <PageError
        title={t('loadErrors.couldNotLoadLikedTracks')}
        description={loadError}
        onRetry={() => setReloadKey((key) => key + 1)}
      />
    );
  }

  if (items.length === 0) {
    return null;
  }

  return (
    <section
      className="flex flex-col gap-3"
      aria-label={t('channel:artistLikes.likedTracks')}
    >
      <Eyebrow>
        <span className="inline-flex items-center gap-1.5">
          <HeartIcon size={13} aria-hidden />
          {t('channel:artistLikes.likedTracks')}
        </span>
      </Eyebrow>
      <PlayableAmbientTrackList
        items={items}
        playAll={false}
        compactActions
        initialLimit={24}
        getTrackMeta={likedTrackMeta}
        emptyMessage={t('channel:artistLikes.noLikedTracks')}
      />
    </section>
  );
}
