import { Link, useNavigate } from '@tanstack/react-router';
import { useMemo } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Card, CardGrid, MediaArtwork } from '@tahti-player/ui';

import type {
  PublicProfileCollection,
  PublicProfileRelease,
  PublicProfileTrack,
  TahtiPlayable,
} from '../../api/types';
import { useTrackLikes } from '../../hooks/useTrackLikes';
import { splitDjSets } from '../../lib/contentKind';
import { isPinned } from '../../lib/pinnedTracks';
import { placeholderArtworkUrl } from '../../lib/placeholderArt';
import { formatDuration } from '../../lib/playableToTrack';
import { soundIdFromPlayableId } from '../../lib/soundId';
import { splitEmbedPlayables } from '../../lib/splitEmbedPlayables';
import { webT } from '../../lib/webT';
import { PageEmpty } from '../PageStates';
import { PlayableAmbientTrackList } from '../PlayableAmbientTrackList';
import { ProfileSection } from '../ProfileSection';
import { releasePlayables } from '../ReleaseTracklistDialog';
import { TopListRankBadges } from './TopListRankBadges';

export type RelatedArtist = {
  username: string;
  displayName: string;
};

/** Genre and public totals for a popular-track row, from the profile's
 * track list (matched by sound id). */
export function profileTrackMeta(tracks: PublicProfileTrack[]) {
  const byId = new Map(tracks.map((track) => [track.id, track]));
  return (item: TahtiPlayable) => {
    const soundId = soundIdFromPlayableId(item.id);
    const track = soundId ? byId.get(soundId) : undefined;
    if (!track) {
      return undefined;
    }
    return {
      genre: track.genre ?? null,
      downloadable: track.downloadsEnabled === true && Boolean(track.playUrl),
      stats: {
        releaseDate: track.createdAt ?? null,
        likes: track.likeCount,
        plays: track.playCount,
        downloads: track.downloadCount,
        comments: track.commentCount,
      },
    };
  };
}

export function ArtistPopularTracks({
  items,
  tracks = [],
  isOwner,
  onEditTrack,
}: {
  items: TahtiPlayable[];
  tracks?: PublicProfileTrack[];
  isOwner: boolean;
  onEditTrack: (soundId: string | null) => void;
}) {
  const { t } = useTranslation(['web', 'channel']);
  const getTrackMeta = useMemo(() => profileTrackMeta(tracks), [tracks]);
  const { djSets, split } = useMemo(() => {
    const byKind = splitDjSets(items, (item) => item.contentType);
    return {
      djSets: byKind.djSets,
      split: splitEmbedPlayables(byKind.tracks),
    };
  }, [items]);
  const onEdit = isOwner
    ? (item: TahtiPlayable) => onEditTrack(soundIdFromPlayableId(item.id))
    : undefined;
  return (
    <>
      {split.tracks.length > 0 ? (
        <ProfileSection
          title={t('channel:artistReferenceSections.tracks')}
          data-testid="artist-popular"
        >
          <TopListRankBadges items={split.tracks} />
          <PlayableAmbientTrackList
            items={split.tracks}
            playAll
            filterable
            initialLimit={24}
            allowGrid={false}
            surfaceClassName="bg-background-secondary"
            flushOnPhone
            hideArtist
            getTrackMeta={getTrackMeta}
            emptyMessage={t(
              'channel:artistReferenceSections.noPlayableTracksOnThis',
            )}
            onEdit={onEdit}
          />
        </ProfileSection>
      ) : null}
      {djSets.length > 0 ? (
        <ProfileSection
          title={t('channel:artistReferenceSections.djSets')}
          data-testid="artist-dj-sets"
        >
          <PlayableAmbientTrackList
            items={djSets}
            playAll
            filterable
            initialLimit={12}
            allowGrid={false}
            surfaceClassName="bg-background-secondary"
            flushOnPhone
            hideArtist
            getTrackMeta={getTrackMeta}
            onEdit={onEdit}
          />
        </ProfileSection>
      ) : null}
      {split.embeds.length > 0 ? (
        <ProfileSection
          title={t('channel:artistReferenceSections.embeds')}
          data-testid="artist-embeds"
        >
          <PlayableAmbientTrackList
            items={split.embeds}
            playAll
            filterable
            initialLimit={24}
            allowGrid={false}
            surfaceClassName="bg-background-secondary"
            flushOnPhone
            emptyMessage={t(
              'channel:artistReferenceSections.noEmbedsOnThisProfile',
            )}
            onEdit={onEdit}
          />
        </ProfileSection>
      ) : null}
    </>
  );
}

export function ArtistRelatedArtists({
  artists,
}: {
  artists: RelatedArtist[];
}) {
  const { t } = useTranslation(['web', 'channel']);
  return (
    <ProfileSection
      title={t('channel:artistReferenceSections.relatedArtists')}
      data-testid="artist-related"
    >
      <ul className="border-border bg-background-secondary divide-border flex flex-col divide-y overflow-hidden rounded-lg border">
        {artists.map((related) => (
          <li key={related.username}>
            <Link
              to="/u/$username"
              params={{ username: related.username }}
              className="hover:bg-primary/10 focus-visible:bg-primary/10 focus-visible:ring-primary flex items-center gap-3 px-3 py-2 outline-none focus-visible:ring-2 focus-visible:ring-inset"
            >
              <MediaArtwork
                size="sm"
                src={placeholderArtworkUrl(related.username)}
                alt=""
                className="size-8 shrink-0 rounded-full"
              />
              <span className="min-w-0 truncate text-sm font-medium">
                {related.displayName}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </ProfileSection>
  );
}

export function ArtistReleasesGrid({
  releases,
  artistName,
  channelSlug,
  onPlayRelease,
  onQueueRelease,
  onTitleClick,
}: {
  releases: Array<{
    release: PublicProfileRelease;
    playable: TahtiPlayable | null;
  }>;
  artistName: string;
  channelSlug: string | undefined;
  onPlayRelease: (release: PublicProfileRelease) => void;
  onQueueRelease: (
    release: PublicProfileRelease,
    playables: TahtiPlayable[],
  ) => void;
  onTitleClick: (release: PublicProfileRelease) => void;
}) {
  const { canLike, isLiked, toggleLike } = useTrackLikes();
  const { t } = useTranslation(['web', 'channel']);
  const navigate = useNavigate();
  return (
    <ProfileSection
      title={t('channel:artistReferenceSections.releases')}
      data-testid="artist-releases"
    >
      {releases.length === 0 ? (
        <PageEmpty title={t('empties.noReleases')} />
      ) : (
        <CardGrid className="grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] pr-0">
          {releases.map(({ release, playable }) => {
            const playables = releasePlayables(
              release,
              artistName,
              channelSlug,
            );
            const totalSec = (release.tracks ?? []).reduce(
              (total, track) => total + (track.durationSec ?? 0),
              0,
            );
            const subtitle = [
              isPinned(release) ? webT()('strings50n.pinned') : null,
              release.type ?? webT()('strings50n.release'),
              release.tracks?.length ? `${release.tracks.length} tracks` : null,
              totalSec > 0 ? formatDuration(totalSec) : null,
            ]
              .filter(Boolean)
              .join(' · ');
            return (
              <Card
                key={release.id}
                className="w-full"
                title={release.title}
                subtitle={subtitle}
                src={release.artworkUrl ?? placeholderArtworkUrl(release.id)}
                thumbSrc={release.artworkThumbUrl}
                seed={release.id}
                onClick={
                  release.smartLinkSlug
                    ? () =>
                        void navigate({
                          to: '/r/$slug',
                          params: { slug: release.smartLinkSlug! },
                        })
                    : undefined
                }
                onTitleClick={() => onTitleClick(release)}
                onPlay={playable ? () => onPlayRelease(release) : undefined}
                playLabel={webT()('a11yNamed.play', { name: release.title })}
                onQueue={
                  playables.length > 0
                    ? () => onQueueRelease(release, playables)
                    : undefined
                }
                queueLabel={webT()('a11yNamed.queue', { name: release.title })}
                onFavorite={
                  playable && canLike(playable)
                    ? () => toggleLike(playable)
                    : undefined
                }
                favorited={playable ? isLiked(playable) : false}
              />
            );
          })}
        </CardGrid>
      )}
    </ProfileSection>
  );
}

export function ArtistPlaylistsGrid({
  collections,
  username,
}: {
  collections: PublicProfileCollection[];
  username: string;
}) {
  const { t } = useTranslation(['web', 'channel']);
  const navigate = useNavigate();
  return (
    <ProfileSection
      title={t('channel:artistReferenceSections.playlists')}
      data-testid="artist-playlists"
    >
      {collections.length === 0 ? (
        <PageEmpty title={t('empties.noPlaylists')} />
      ) : (
        <CardGrid className="grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] pr-0">
          {collections.map((collection) => (
            <Card
              key={collection.slug}
              className="w-full"
              title={collection.name}
              subtitle={[
                t('library.collectionItems', { count: collection.itemCount }),
                collection.isFeatured ? webT()('strings50n.featured') : null,
              ]
                .filter(Boolean)
                .join(' · ')}
              src={
                collection.coverUrl ?? placeholderArtworkUrl(collection.slug)
              }
              thumbSrc={collection.coverThumbUrl}
              seed={collection.slug}
              onClick={() =>
                void navigate({
                  to: '/u/$username/c/$slug',
                  params: { username, slug: collection.slug },
                })
              }
            />
          ))}
        </CardGrid>
      )}
    </ProfileSection>
  );
}
