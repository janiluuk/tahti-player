import { Link } from '@tanstack/react-router';
import { PlayIcon } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';

import { useTranslation, type TFunction } from '@tahti-player/i18n';
import {
  Button,
  ButtonLink,
  MediaArtwork,
  StoryCard,
  StoryRow,
  ViewShell,
} from '@tahti-player/ui';

import { fetchArtistPlayables, fetchFeed, fetchProfile } from '../api/client';
import type {
  FeedItem,
  FeedResponse,
  PublicProfileRelease,
  TahtiPlayable,
} from '../api/types';
import { FeedStoryDialog, type FeedStory } from '../components/FeedStoryDialog';
import { LatestNewsWidget } from '../components/LatestNewsWidget';
import {
  PageEmpty,
  PageError,
  PageErrorBanner,
  PageLoading,
} from '../components/PageStates';
import { releasePlayables } from '../components/ReleaseTracklistDialog';
import { StoryTitleButton } from '../components/StoryTitleButton';
import {
  postActivityLabel,
  postCategoryLabel,
  releaseActivityLabel,
} from '../lib/postLabels';
import { releaseTypeLabel } from '../lib/releaseLabels';
import { storyDate } from '../lib/storyDate';
import { apiResult, useSnapshotFetch } from '../lib/useSnapshotFetch';
import { webT } from '../lib/webT';
import { useAuthModalStore } from '../stores/authModalStore';
import { useAuthStore } from '../stores/authStore';
import { usePlayerStore } from '../stores/playerStore';

function feedActivity(item: FeedItem, t: TFunction<'web'>): string {
  if (item.kind === 'post') {
    return postActivityLabel(item.category, t);
  }
  if (item.kind === 'track') {
    return t('postLabels.releasedTrack');
  }
  if (item.kind === 'repost') {
    return item.contentType === 'DJ_SET'
      ? t('postLabels.repostedSet')
      : t('postLabels.repostedTrack');
  }
  return releaseActivityLabel(item.releaseType, t);
}

function feedStory(item: FeedItem, t: TFunction<'web'>): FeedStory {
  const name = item.artist.displayName || item.artist.username;
  const author = {
    name,
    avatarUrl: item.artist.avatarUrl,
    username: item.artist.username,
  };
  if (item.kind === 'post') {
    return {
      id: item.id,
      kind: postCategoryLabel(item.category, t),
      title: item.title || t('feedStory.postedUpdate', { name }),
      publishedAt: item.date,
      author,
      imageUrl: item.images?.[0] ?? null,
      paragraphs: item.body.split(/\n\s*\n/),
      link: item.linkUrl ?? undefined,
      linkLabel: item.linkLabel ?? undefined,
    };
  }
  if (item.kind === 'repost') {
    const values = {
      name,
      title: item.title,
      artist: item.trackArtist.displayName || item.trackArtist.username,
    };
    return {
      id: item.id,
      kind: t('actions.reposted'),
      title: item.title,
      publishedAt: item.date,
      author,
      imageUrl: item.bannerUrl,
      paragraphs: [
        item.contentType === 'DJ_SET'
          ? t('feedStory.repostedSet', values)
          : t('feedStory.repostedTrack', values),
        t('feedStory.playOrOpen'),
      ],
    };
  }
  return {
    id: item.id,
    kind:
      item.kind === 'track'
        ? t('postLabels.kindTrack')
        : releaseTypeLabel(item.releaseType, t),
    title: item.title,
    publishedAt: item.date,
    author,
    imageUrl: item.kind === 'track' ? item.bannerUrl : item.artworkUrl,
    paragraphs: [
      item.kind === 'track'
        ? t('feedStory.sharedTrack', { name, title: item.title })
        : t('feedStory.releasedSomething', { name, title: item.title }),
      t('feedStory.playOrOpen'),
    ],
  };
}

type SoundFeedItem = Extract<FeedItem, { kind: 'track' | 'repost' }>;

function soundId(item: SoundFeedItem): string {
  return item.kind === 'repost' ? item.soundId : item.id;
}

function soundOwner(item: SoundFeedItem): string {
  return item.kind === 'repost'
    ? item.trackArtist.username
    : item.artist.username;
}

const NO_ITEMS: FeedItem[] = [];

export function FeedView({ embedded = false }: { embedded?: boolean }) {
  const { t } = useTranslation(['web', 'discover']);
  const user = useAuthStore((s) => s.user);
  const hydrated = useAuthStore((s) => s.hydrated);
  const userId = user?.id ?? null;
  const {
    data: feed,
    loading,
    error: loadError,
    retry,
  } = useSnapshotFetch<FeedResponse | null>(`feed:${userId ?? ''}`, async () =>
    userId ? apiResult(await fetchFeed()) : null,
  );
  const items = feed?.items ?? NO_ITEMS;
  const followingCount = feed?.followingCount ?? 0;
  const [openItem, setOpenItem] = useState<FeedItem | null>(null);
  const [feedPlayables, setFeedPlayables] = useState<
    Record<string, TahtiPlayable>
  >({});
  const [releaseFeedPlayables, setReleaseFeedPlayables] = useState<
    Record<string, TahtiPlayable[]>
  >({});
  const play = usePlayerStore((s) => s.play);
  const enqueue = usePlayerStore((s) => s.enqueue);
  const queue = usePlayerStore((s) => s.queue);

  useEffect(() => {
    if (items.length === 0) {
      return;
    }
    let cancelled = false;
    const tracks = items.filter(
      (item): item is SoundFeedItem =>
        (item.kind === 'track' || item.kind === 'repost') && !item.audioUrl,
    );
    const trackUsernames = [...new Set(tracks.map(soundOwner))];
    // One playables fetch per artist, then map each track — avoids N+1.
    void Promise.all(
      trackUsernames.map(async (username) => {
        const result = await fetchArtistPlayables(username);
        return [username, result.data] as const;
      }),
    ).then((entries) => {
      if (cancelled) {
        return;
      }
      const byUsername = new Map(entries);
      setFeedPlayables(
        Object.fromEntries(
          tracks.flatMap((item) => {
            const catalog = byUsername.get(soundOwner(item)) ?? [];
            const playable =
              catalog.find(
                (candidate) => candidate.id === `sound:${soundId(item)}`,
              ) ?? catalog.find((candidate) => candidate.title === item.title);
            return playable ? [[item.id, playable]] : [];
          }),
        ),
      );
    });

    const releases = items.filter(
      (item): item is Extract<FeedItem, { kind: 'release' }> =>
        item.kind === 'release',
    );
    const usernames = [
      ...new Set(releases.map((item) => item.artist.username)),
    ];
    void Promise.all(
      usernames.map((username) =>
        fetchProfile(username)
          .then(
            (result) =>
              [username, result.data.releases] as [
                string,
                PublicProfileRelease[],
              ],
          )
          .catch(() => [username, []] as [string, PublicProfileRelease[]]),
      ),
    ).then((profiles) => {
      if (cancelled) {
        return;
      }
      const releasesByUsername = new Map(profiles);
      setReleaseFeedPlayables(
        Object.fromEntries(
          releases.flatMap((item) => {
            const artistReleases =
              releasesByUsername.get(item.artist.username) ?? [];
            const release = artistReleases.find((r) => r.id === item.id);
            if (!release) {
              return [];
            }
            const playables = releasePlayables(
              release,
              item.artist.displayName,
            );
            return playables.length > 0 ? [[item.id, playables]] : [];
          }),
        ),
      );
    });
    return () => {
      cancelled = true;
    };
  }, [items]);

  const wrapFeed = (body: ReactNode) =>
    embedded ? (
      body
    ) : (
      <ViewShell
        title={t('discover:feedView.feed')}
        classes={{ root: 'px-0 pt-0' }}
      >
        {body}
      </ViewShell>
    );

  if (!hydrated || (user && loading)) {
    return wrapFeed(<PageLoading label={t('loading.loadingYourFeed')} />);
  }

  if (!user) {
    return wrapFeed(
      <PageEmpty
        icon="inbox"
        title={t('empties.signInToSeeYourFeed')}
        description={t('empties.followArtistsToBuildAPersonal')}
        action={
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button onClick={() => useAuthModalStore.getState().open('login')}>
              {t('discover:feedView.logIn')}
            </Button>
            <ButtonLink
              to="/discover"
              search={{ tab: 'artists' }}
              size="sm"
              variant="secondary"
            >
              {t('discover:feedView.discoverArtists')}
            </ButtonLink>
          </div>
        }
      />,
    );
  }

  const feedTarget = (item: FeedItem) =>
    item.kind === 'release' && item.smartLinkSlug
      ? { to: '/r/$slug' as const, params: { slug: item.smartLinkSlug } }
      : item.kind === 'track' || item.kind === 'repost'
        ? {
            to: '/channel/$slug' as const,
            params: { slug: item.channelSlug },
          }
        : {
            to: '/u/$username' as const,
            params: { username: item.artist.username },
          };

  const trackPlayable = (item: SoundFeedItem): TahtiPlayable | null =>
    item.audioUrl
      ? {
          id: `sound:${soundId(item)}`,
          kind: 'sound',
          title: item.title,
          artist:
            item.kind === 'repost'
              ? item.trackArtist.displayName || item.trackArtist.username
              : item.artist.displayName,
          coverUrl: item.bannerUrl ?? undefined,
          peaks: item.peaks ?? null,
          streamUrl: item.audioUrl,
          protocol: 'https',
          channelSlug: item.channelSlug,
        }
      : (feedPlayables[item.id] ?? null);

  const feedMedia = (item: FeedItem): ReactNode => {
    if (item.kind === 'post') {
      return undefined;
    }
    if (item.kind === 'track' || item.kind === 'repost') {
      const playable = trackPlayable(item);
      return (
        <MediaArtwork
          size="fill"
          src={item.bannerUrl}
          alt=""
          seed={soundId(item)}
          onArtworkClick={() => setOpenItem(item)}
          onPlay={playable ? () => play(playable) : undefined}
          playDisabled={!playable}
          playLabel={webT()('a11yNamed.play', { name: item.title })}
          onQueue={playable ? () => enqueue(playable) : undefined}
          queueDisabled={!playable}
          queueLabel={webT()('a11yNamed.queue', { name: item.title })}
          queueActive={Boolean(
            playable && queue.some((queueItem) => queueItem.id === playable.id),
          )}
        />
      );
    }
    const [first, ...rest] = releaseFeedPlayables[item.id] ?? [];
    return (
      <MediaArtwork
        size="fill"
        src={item.artworkUrl}
        thumbSrc={item.artworkThumbUrl}
        alt=""
        seed={item.smartLinkSlug ?? item.id}
        onArtworkClick={() => setOpenItem(item)}
        onPlay={first ? () => play(first, { enqueueRest: rest }) : undefined}
        playDisabled={!first}
        playLabel={webT()('a11yNamed.play', { name: item.title })}
        onQueue={
          first
            ? () => {
                enqueue(first);
                rest.forEach((p) => enqueue(p));
              }
            : undefined
        }
        queueDisabled={!first}
        queueLabel={webT()('a11yNamed.queue', { name: item.title })}
      />
    );
  };

  const storyActions = (item: FeedItem): ReactNode => {
    let play_: ReactNode = null;
    if (item.kind === 'track' || item.kind === 'repost') {
      const playable = trackPlayable(item);
      play_ = playable ? (
        <Button variant="secondary" onClick={() => play(playable)}>
          <PlayIcon size={15} aria-hidden className="mr-1.5" />
          {t('actions.play')}
        </Button>
      ) : null;
    } else if (item.kind === 'release') {
      const [first, ...rest] = releaseFeedPlayables[item.id] ?? [];
      play_ = first ? (
        <Button
          variant="secondary"
          onClick={() => play(first, { enqueueRest: rest })}
        >
          <PlayIcon size={15} aria-hidden className="mr-1.5" />
          {t('actions.play')}
        </Button>
      ) : null;
    }
    return (
      <>
        {play_}
        <ButtonLink {...feedTarget(item)} variant="secondary">
          {item.kind === 'post'
            ? t('trackInfo.artistPage')
            : item.kind === 'track' || item.kind === 'repost'
              ? t('actions.openChannel')
              : t('feedStory.openRelease')}
        </ButtonLink>
      </>
    );
  };

  const storyPager = (item: FeedItem) => {
    const index = items.indexOf(item);
    const newer = index > 0 ? items[index - 1] : undefined;
    const older = index >= 0 ? items[index + 1] : undefined;
    return {
      newer: newer ? () => setOpenItem(newer) : undefined,
      older: older ? () => setOpenItem(older) : undefined,
    };
  };

  const content = (
    <div className="flex min-w-0 flex-col gap-10">
      {loadError && items.length > 0 ? (
        <PageErrorBanner
          title={t('loadErrors.couldNotRefreshYourFeed')}
          description={loadError}
          onRetry={retry}
        />
      ) : null}
      {loadError && items.length === 0 ? (
        <PageError
          title={t('loadErrors.couldNotLoadYourFeed')}
          description={loadError}
          onRetry={retry}
        />
      ) : items.length === 0 ? (
        <PageEmpty
          icon="inbox"
          title={
            followingCount === 0
              ? t('discover:feedViewBatch33.notFollowingAnyone')
              : t('discover:feedViewBatch33.allQuiet')
          }
          description={
            followingCount === 0
              ? t('discover:feedViewStates.discoverArtistsUnderDiscoverArtists')
              : t('discover:feedViewStates.newPostsTracksAndReleases')
          }
          action={
            <ButtonLink
              to="/discover"
              search={{ tab: 'artists' }}
              size="sm"
              variant="secondary"
            >
              {t('discover:feedView.discoverArtists')}
            </ButtonLink>
          }
        />
      ) : (
        <StoryRow
          title={t('discover:feedView.yourFeed')}
          data-testid="feed-stories"
        >
          {items.map((item) => (
            <StoryCard
              key={`${item.kind}-${item.id}`}
              data-testid="feed-story"
              imageSrc={
                item.kind === 'post' ? (item.images?.[0] ?? null) : null
              }
              artworkSeed={`${item.kind}-${item.id}`}
              media={feedMedia(item)}
              kind={feedActivity(item, t)}
              date={storyDate(item.date)}
              dateTime={item.date}
              title={
                <StoryTitleButton onOpen={() => setOpenItem(item)}>
                  {feedStory(item, t).title}
                </StoryTitleButton>
              }
              onOpen={() => setOpenItem(item)}
              openLabel={t('feedStory.readTitle', {
                title: feedStory(item, t).title,
              })}
              excerpt={item.kind === 'post' ? item.body : undefined}
              authorName={item.artist.displayName || item.artist.username}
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
          ))}
        </StoryRow>
      )}

      <LatestNewsWidget surface="feed" />

      <FeedStoryDialog
        story={openItem ? feedStory(openItem, t) : null}
        onClose={() => setOpenItem(null)}
        actions={openItem ? storyActions(openItem) : null}
        pager={openItem ? storyPager(openItem) : undefined}
      />
    </div>
  );

  return wrapFeed(content);
}
