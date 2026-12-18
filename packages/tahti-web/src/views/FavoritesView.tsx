import { Link } from '@tanstack/react-router';
import { useEffect, useMemo, useRef } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  ButtonLink,
  Card,
  CardGrid,
  SectionShell,
  ViewShell,
} from '@tahti-player/ui';

import {
  fetchMyLikes,
  likedTrackMeta,
  likedTrackToPlayable,
  type LikedTrack,
} from '../api/likes';
import {
  PageEmpty,
  PageError,
  PageErrorBanner,
} from '../components/PageStates';
import { PlayableAmbientTrackList } from '../components/PlayableAmbientTrackList';
import { splitDjSets } from '../lib/contentKind';
import { placeholderArtworkUrl } from '../lib/placeholderArt';
import { apiResult, useSnapshotFetch } from '../lib/useSnapshotFetch';
import { webT } from '../lib/webT';
import { useAuthStore } from '../stores/authStore';
import { useLibraryStore } from '../stores/libraryStore';
import { usePlayerStore } from '../stores/playerStore';
import { useSoundLikesStore } from '../stores/soundLikesStore';

export function FavoritesView({ embedded = false }: { embedded?: boolean }) {
  const { t } = useTranslation('web');
  const user = useAuthStore((s) => s.user);
  const hydrated = useAuthStore((s) => s.hydrated);
  const favoriteTracks = useLibraryStore((s) => s.favoriteTracks);
  const play = usePlayerStore((s) => s.play);
  const enqueue = usePlayerStore((s) => s.enqueue);
  const currentId = usePlayerStore((s) => s.currentId);
  const playerStatus = usePlayerStore((s) => s.status);
  const setPlayerStatus = usePlayerStore((s) => s.setStatus);
  const radioFavorites = favoriteTracks.filter(
    (track) => track.kind === 'radio',
  );
  const localFavoriteTracks = useMemo(
    () => favoriteTracks.filter((track) => track.kind !== 'radio'),
    [favoriteTracks],
  );
  const likesImported = useSoundLikesStore((s) => s.importedAt);
  const userId = hydrated ? (user?.id ?? null) : null;
  const {
    data: likedRows,
    error: likesError,
    retry: retryLikes,
  } = useSnapshotFetch<LikedTrack[]>(`my-likes:${userId ?? ''}`, async () =>
    userId ? apiResult(await fetchMyLikes()) : [],
  );
  const likesLoaded = likedRows !== null;
  const { likedTracks, likedDjSets } = useMemo(() => {
    const { tracks, djSets } = splitDjSets(
      likedRows ?? [],
      (track) => track.contentType,
    );
    const playables = (rows: LikedTrack[]) =>
      rows.flatMap((track) => {
        const playable = likedTrackToPlayable(track);
        return playable ? [playable] : [];
      });
    return { likedTracks: playables(tracks), likedDjSets: playables(djSets) };
  }, [likedRows]);
  const shownImport = useRef(likesImported);
  useEffect(() => {
    if (shownImport.current !== likesImported) {
      shownImport.current = likesImported;
      retryLikes();
    }
  }, [likesImported]);

  const body = (
    <div className="flex flex-col gap-6">
      {radioFavorites.length > 0 ? (
        <SectionShell title={t('listen.radio')}>
          <CardGrid className="grid-cols-2 sm:grid-cols-[repeat(auto-fill,11.5rem)]">
            {radioFavorites.map((radio) => {
              const name = radio.artist || radio.title;
              const radioPlaying =
                radio.id === currentId &&
                (playerStatus === 'playing' || playerStatus === 'loading');
              return (
                <Card
                  key={radio.id}
                  surface="neutral"
                  src={radio.coverUrl ?? placeholderArtworkUrl(radio.id)}
                  title={
                    <Link to="/radio" className="hover:underline">
                      {name}
                    </Link>
                  }
                  isPlaying={radioPlaying}
                  playLabel={webT()('a11yNamed.play', { name: name })}
                  pauseLabel={webT()('a11yNamed.pause', { name: name })}
                  onPlay={() => {
                    if (radioPlaying) {
                      setPlayerStatus('paused');
                    } else if (radio.id === currentId) {
                      setPlayerStatus('playing');
                    } else {
                      play(radio);
                    }
                  }}
                  onQueue={() => enqueue(radio)}
                  queueLabel={webT()('a11yNamed.queue', { name: name })}
                  onFavorite={() =>
                    useLibraryStore.getState().toggleFavoriteStation(radio)
                  }
                  favorited
                />
              );
            })}
          </CardGrid>
        </SectionShell>
      ) : null}

      <SectionShell title={t('favoritesView.likedTracks')}>
        {!hydrated ? null : !user ? (
          localFavoriteTracks.length > 0 ? (
            <PlayableAmbientTrackList items={localFavoriteTracks} />
          ) : (
            <PageEmpty
              title={t('empties.noLikedTracks')}
              description={t('empties.heartATrackOnItsPage')}
              action={
                <ButtonLink
                  className="w-fit"
                  to="/discover"
                  size="sm"
                  variant="secondary"
                >
                  {t('favoritesView.findMusic')}
                </ButtonLink>
              }
            />
          )
        ) : likesError && !likesLoaded ? (
          <PageError
            title={t('loadErrors.couldNotLoadYourLikes')}
            description={likesError}
            onRetry={retryLikes}
          />
        ) : likesLoaded &&
          likedTracks.length === 0 &&
          likedDjSets.length === 0 ? (
          <PageEmpty
            title={t('empties.noLikedTracks')}
            description={t('empties.heartATrackOnItsPage')}
            action={
              <ButtonLink
                className="w-fit"
                to="/discover"
                size="sm"
                variant="secondary"
              >
                {t('favoritesView.findMusic')}
              </ButtonLink>
            }
          />
        ) : likesLoaded ? (
          <>
            {likesError ? (
              <PageErrorBanner
                title={t('pageStates.refreshFailed')}
                description={likesError}
                onRetry={retryLikes}
              />
            ) : null}
            {likedTracks.length > 0 ? (
              <PlayableAmbientTrackList
                items={likedTracks}
                getTrackMeta={likedTrackMeta}
              />
            ) : null}
          </>
        ) : null}
      </SectionShell>

      {likesLoaded && likedDjSets.length > 0 ? (
        <SectionShell title={t('favoritesView.likedDjSets')}>
          <div data-testid="liked-dj-sets">
            <PlayableAmbientTrackList
              items={likedDjSets}
              getTrackMeta={likedTrackMeta}
            />
          </div>
        </SectionShell>
      ) : null}
    </div>
  );

  if (embedded) {
    return body;
  }

  return (
    <ViewShell
      title={t('favoritesView.favorites')}
      classes={{ root: 'px-0 pt-0' }}
    >
      {body}
    </ViewShell>
  );
}
