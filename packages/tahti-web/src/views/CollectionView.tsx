import { Link, useNavigate } from '@tanstack/react-router';
import {
  BellIcon,
  BellRingIcon,
  BookmarkIcon,
  CodeIcon,
  FlagIcon,
  ListPlusIcon,
  MoreHorizontalIcon,
  MusicIcon,
  PauseIcon,
  PlayIcon,
  RadioIcon,
  RssIcon,
  UsersIcon,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

import { i18n, useTranslation } from '@tahti-player/i18n';
import {
  BackButtonLink,
  Button,
  EditIconLink,
  OverflowMenu,
  Tooltip,
  type OverflowMenuItem,
} from '@tahti-player/ui';

import {
  fetchCollection,
  fetchCollectionSubscription,
  setCollectionSubscription,
} from '../api/client';
import {
  contributionLine,
  type ContributionLine,
} from '../api/collection-contribution';
import type { CollectionTextLayer } from '../api/collection-text-layer';
import { createJam } from '../api/jam';
import type { PublicCollection } from '../api/types';
import { BoardCollectionSortSounds } from '../components/BoardCollectionSortSounds';
import { ChannelTextOverlayView } from '../components/ChannelTextOverlayView';
import { CollaborativePlaylistAdd } from '../components/CollaborativePlaylistAdd';
import { CollectionContribution } from '../components/CollectionContribution';
import { CollectionTrackList } from '../components/CollectionTrackList';
import { EmbedButton } from '../components/EmbedButton';
import {
  EntitySocialHeader,
  type EntitySocialStat,
} from '../components/EntitySocialHeader';
import { OwnerCollectionSortSounds } from '../components/OwnerCollectionSortSounds';
import { PageFrame } from '../components/PageHeader';
import {
  PageEmpty,
  PageError,
  PageErrorBanner,
  PageLoading,
} from '../components/PageStates';
import { ReportButton } from '../components/ReportButton';
import { Eyebrow } from '../components/tahti/Eyebrow';
import { FULL_BLEED_TOP_CANCEL } from '../layout/contentPadding';
import { hasAccountRole } from '../lib/accountRoles';
import { resolveArtworkVisualizerPreset } from '../lib/artworkVisualizer';
import { collectionToPlayables } from '../lib/collectionPlayables';
import { collectionTintUrl } from '../lib/collectionTint';
import { collectionTrackMeta } from '../lib/collectionTrackMeta';
import { placeholderArtworkUrl } from '../lib/placeholderArt';
import { syncDocumentMetadata } from '../lib/seo';
import { useDominantColor } from '../lib/useDominantColor';
import { apiResult, useSnapshotFetch } from '../lib/useSnapshotFetch';
import { useAuthStore } from '../stores/authStore';
import { useLibraryStore } from '../stores/libraryStore';
import { usePlayerStore } from '../stores/playerStore';

function contributionsByPlayableId(
  col: PublicCollection,
): Map<string, ContributionLine> {
  const out = new Map<string, ContributionLine>();
  for (const item of col.items) {
    const line = contributionLine(item, col.user.username);
    if (item.sound && line) {
      out.set(`sound:${item.sound.id}`, line);
    }
  }
  return out;
}

export function CollectionView({ slug }: { slug: string }) {
  const { t } = useTranslation(['web', 'community']);
  const {
    data: collection,
    loading,
    error: loadError,
    retry,
  } = useSnapshotFetch<
    (PublicCollection & Partial<CollectionTextLayer>) | null
  >(`collection:${slug}`, async () => apiResult(await fetchCollection(slug)));
  const me = useAuthStore((s) => s.user);
  const play = usePlayerStore((s) => s.play);
  const enqueue = usePlayerStore((s) => s.enqueue);
  const currentId = usePlayerStore((s) => s.currentId);
  const playbackStatus = usePlayerStore((s) => s.status);
  const setPlaybackStatus = usePlayerStore((s) => s.setStatus);
  const isFavorite = useLibraryStore((s) =>
    s.favoritePlaylists.some((item) => item.slug === slug),
  );
  const toggleFavoritePlaylist = useLibraryStore(
    (s) => s.toggleFavoritePlaylist,
  );
  const navigate = useNavigate();
  const [subscription, setSubscription] = useState<{
    subscribed: boolean;
    subscriberCount: number;
  } | null>(null);
  const [subscriptionBusy, setSubscriptionBusy] = useState(false);
  const [embedOpen, setEmbedOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  useEffect(() => {
    if (!collection) {
      return;
    }
    syncDocumentMetadata(window.location.pathname, {
      title: t('community:collectionViewBatch33.documentTitle', {
        name: collection.name,
        artist: collection.user.displayName,
      }),
      description:
        collection.description ??
        t('community:collectionViewBatch33.documentDescription', {
          name: collection.name,
          artist: collection.user.displayName,
        }),
      image: collection.coverUrl ?? placeholderArtworkUrl(collection.slug),
    });
  }, [
    collection?.name,
    collection?.user.displayName,
    collection?.description,
    collection?.coverUrl,
    collection?.slug,
  ]);

  useEffect(() => {
    let cancelled = false;
    void fetchCollectionSubscription(slug).then((result) => {
      if (!cancelled) {
        setSubscription(result);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const trackMeta = useMemo(
    () => (collection ? collectionTrackMeta(collection) : undefined),
    [collection],
  );
  const playables = useMemo(
    () => (collection ? collectionToPlayables(collection) : []),
    [collection],
  );

  const contributions = useMemo(
    () =>
      collection
        ? contributionsByPlayableId(collection)
        : new Map<string, ContributionLine>(),
    [collection],
  );

  const coverRgb = useDominantColor(
    collection ? collectionTintUrl(collection) : null,
  );

  if (loading) {
    return <PageLoading label={t('community:collectionPage.loading')} />;
  }

  if (loadError && !collection) {
    return (
      <PageError
        title={t('community:collectionPage.loadError')}
        description={loadError}
        onRetry={retry}
      />
    );
  }

  if (!collection) {
    return (
      <PageEmpty
        headingLevel={1}
        title={t('community:collectionPage.notFound')}
        description={t('community:collectionPage.notFoundDescription')}
      />
    );
  }

  const isOwner = Boolean(me && me.username === collection.user.username);
  const isBoard = hasAccountRole(me, 'BOARD');
  const coverUrl =
    collection.coverUrl ?? placeholderArtworkUrl(collection.slug);
  const backdropUrl =
    collection.backdropUrl ??
    collection.slideshowImages?.[0] ??
    collection.videoBackgroundUrl ??
    null;

  const headerStats: EntitySocialStat[] = [
    ...(playables.length > 0
      ? [
          {
            key: 'tracks',
            label: t('community:collectionPage.tracks'),
            value: playables.length,
            icon: MusicIcon,
          },
        ]
      : []),
    ...(subscription && subscription.subscriberCount > 0
      ? [
          {
            key: 'subscribers',
            label: t('community:collectionPage.followers'),
            value: subscription.subscriberCount,
            icon: UsersIcon,
          },
        ]
      : []),
  ];

  const isCurrentCollection =
    currentId !== null && playables.some((item) => item.id === currentId);
  const canResume =
    isCurrentCollection &&
    (playbackStatus === 'playing' ||
      playbackStatus === 'loading' ||
      playbackStatus === 'paused');
  const collectionPlaying = canResume && playbackStatus !== 'paused';

  const playAll = () => {
    if (canResume) {
      setPlaybackStatus(collectionPlaying ? 'paused' : 'playing');
      return;
    }
    const [head, ...rest] = playables;
    if (head) {
      play(head, { enqueueRest: rest });
    }
  };

  const queueAll = () => {
    for (const item of playables) {
      enqueue(item);
    }
  };

  const startJam = async () => {
    if (!me) {
      void navigate({ to: '/login' });
      return;
    }
    try {
      const session = await createJam(slug);
      void navigate({ to: '/jam/$code', params: { code: session.code } });
    } catch {
      toast.error(t('toasts.jamStartFailed'));
    }
  };

  const toggleSubscription = async () => {
    if (!subscription || subscriptionBusy) {
      return;
    }
    if (!me) {
      void navigate({ to: '/login' });
      return;
    }
    setSubscriptionBusy(true);
    try {
      setSubscription(
        await setCollectionSubscription(slug, !subscription.subscribed),
      );
    } finally {
      setSubscriptionBusy(false);
    }
  };

  const rssUrl = collection.isPublic ? collection.links?.rss : undefined;
  const copyRss = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success(i18n.t('web:batch51.feedLinkCopied'));
    } catch {
      toast.error(t('uiLabels.copyFeedFailed'));
    }
  };
  const canReport = !isOwner && collection.isPublic;
  const moreItems: OverflowMenuItem[] = [
    {
      id: 'embed',
      label: t('embedButton.embed'),
      icon: <CodeIcon size={16} aria-hidden />,
      onSelect: () => setEmbedOpen(true),
    },
    ...(rssUrl
      ? [
          {
            id: 'rss',
            label: t('channelShare.copyRss'),
            icon: <RssIcon size={16} aria-hidden />,
            onSelect: () => void copyRss(rssUrl),
          },
        ]
      : []),
    ...(!isOwner && collection.isPublic && subscription
      ? [
          {
            id: 'subscribe',
            label: `${
              subscription.subscribed
                ? t('community:collectionViewStates.subscribed')
                : t('community:collectionViewStates.subscribe')
            }${
              subscription.subscriberCount > 0
                ? ` (${subscription.subscriberCount})`
                : ''
            }`,
            icon: subscription.subscribed ? (
              <BellRingIcon size={16} aria-hidden />
            ) : (
              <BellIcon size={16} aria-hidden />
            ),
            disabled: subscriptionBusy,
            onSelect: () => void toggleSubscription(),
          },
        ]
      : []),
    ...(canReport
      ? [
          {
            id: 'report',
            label: t('reportButton.report'),
            icon: <FlagIcon size={16} aria-hidden />,
            destructive: true,
            onSelect: () => setReportOpen(true),
          },
        ]
      : []),
  ];

  return (
    // Full-bleed like the track page: cancel AppShell's content padding.
    <div className={`min-h-full ${FULL_BLEED_TOP_CANCEL}`}>
      <PageFrame maxWidth="full" className="relative">
        {loadError ? (
          <PageErrorBanner
            title={t('pageStates.refreshFailed')}
            description={loadError}
            onRetry={retry}
          />
        ) : null}

        <EntitySocialHeader
          compactOnPhone
          leading={
            <Tooltip content={t('collectionView.backToListen')} side="right">
              <BackButtonLink
                to="/"
                aria-label={t('collectionView.backToListen')}
              />
            </Tooltip>
          }
          title={collection.name}
          imageUrl={coverUrl}
          imageAlt=""
          subtitle={
            <>
              {t('community:collectionViewBatch33.by')}{' '}
              <Link
                to="/u/$username"
                params={{ username: collection.user.username }}
                className="hover:text-foreground underline-offset-2 hover:underline"
              >
                {collection.user.displayName}
              </Link>
              {collection.collaborative
                ? ` ${t('community:collectionViewBatch33.collaborative')}`
                : ''}
            </>
          }
          description={collection.description}
          backdropUrl={backdropUrl}
          ambient={{ rgb: coverRgb }}
          visualizerPreset={resolveArtworkVisualizerPreset(collection.slug)}
          artworkUrlForVisualizer={coverUrl}
          stats={headerStats}
          actions={
            isOwner ? (
              <EditIconLink
                to="/studio/collections/$slug"
                params={{ slug }}
                label={t('actions.editInStudio')}
                search={{ edit: true }}
                className="bg-background border-border rounded-md border-(length:--border-width)"
              />
            ) : undefined
          }
          data-testid="collection-social-header"
        >
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              onClick={playAll}
              disabled={playables.length === 0}
              aria-label={
                collectionPlaying
                  ? t('actions.pauseItem', { title: collection.name })
                  : t('actions.playItem', { title: collection.name })
              }
              data-testid="collection-play-toggle"
            >
              {collectionPlaying ? (
                <PauseIcon size={16} aria-hidden className="mr-1.5" />
              ) : (
                <PlayIcon size={16} aria-hidden className="mr-1.5" />
              )}
              {collectionPlaying ? t('actions.pause') : t('actions.play')}
            </Button>
            <Tooltip content={t('actions.addAllToQueue')} side="top">
              <Button
                variant="secondary"
                size="icon"
                onClick={queueAll}
                disabled={playables.length === 0}
                aria-label={t('actions.addAllToQueue')}
              >
                <ListPlusIcon size={16} aria-hidden />
              </Button>
            </Tooltip>
            <Button variant="secondary" onClick={() => void startJam()}>
              <RadioIcon size={15} aria-hidden className="mr-1.5" />
              {t('actions.startJam')}
            </Button>
            {isOwner ? (
              <OwnerCollectionSortSounds slug={slug} onSaved={retry} />
            ) : isBoard ? (
              <BoardCollectionSortSounds slug={slug} onSaved={retry} />
            ) : null}
            {!isOwner ? (
              <Button
                variant={isFavorite ? 'default' : 'secondary'}
                aria-pressed={isFavorite}
                aria-label={t('actions.favoriteItem', {
                  title: collection.name,
                })}
                onClick={() =>
                  toggleFavoritePlaylist({
                    slug,
                    name: collection.name,
                    ownerUsername: collection.user.username,
                    coverUrl: collection.coverUrl,
                  })
                }
              >
                <BookmarkIcon
                  size={15}
                  aria-hidden
                  className={isFavorite ? 'mr-1.5 fill-current' : 'mr-1.5'}
                />
                {isFavorite ? t('actions.favorited') : t('actions.favorite')}
              </Button>
            ) : null}
            {moreItems.length > 0 ? (
              <OverflowMenu
                label={t('actions.more')}
                items={moreItems}
                trigger={
                  <Button
                    variant="secondary"
                    data-testid="collection-more-actions"
                  >
                    <MoreHorizontalIcon
                      size={16}
                      aria-hidden
                      className="mr-1.5"
                    />
                    {t('actions.more')}
                  </Button>
                }
              />
            ) : null}
            <EmbedButton
              target={{ kind: 'collection', slug }}
              open={embedOpen}
              onOpenChange={setEmbedOpen}
              showTrigger={false}
            />
            {canReport ? (
              <ReportButton
                targetType="COLLECTION"
                targetId={slug}
                label={collection.name}
                open={reportOpen}
                onOpenChange={setReportOpen}
                showTrigger={false}
              />
            ) : null}
          </div>
        </EntitySocialHeader>

        <ChannelTextOverlayView
          mode={collection.textLayerMode}
          text={collection.textLayerText}
          align={collection.textLayerAlign}
        />

        <CollectionTrackList
          initialView="list"
          items={playables}
          getTrackMeta={trackMeta}
          compactActions
          getAnnotation={(item) => {
            const line = contributions.get(item.id);
            return line ? <CollectionContribution line={line} /> : null;
          }}
          empty={{
            title: t('community:collectionPage.emptyTracksTitle'),
            description: isOwner
              ? t('community:collectionPage.emptyTracksOwner')
              : t('community:collectionPage.emptyTracksGuest'),
          }}
        />

        {collection.items.some((i) => i.release && !i.sound) && (
          <section className="flex flex-col gap-2">
            <h2>
              <Eyebrow>{t('collectionView.linkedReleases')}</Eyebrow>
            </h2>
            <ul className="text-sm">
              {collection.items
                .filter((i) => i.release)
                .map((i) => (
                  <li key={i.release!.id}>
                    {i.release!.smartLinkSlug ? (
                      <Link
                        to="/r/$slug"
                        params={{ slug: i.release!.smartLinkSlug }}
                        className="underline-offset-2 hover:underline"
                      >
                        {i.release!.title}
                      </Link>
                    ) : (
                      i.release!.title
                    )}
                  </li>
                ))}
            </ul>
          </section>
        )}

        {collection.collaborative && collection.isPublic ? (
          <CollaborativePlaylistAdd
            slug={collection.slug}
            existingSoundIds={collection.items.flatMap((item) =>
              item.sound ? [item.sound.id] : [],
            )}
            onAdded={retry}
          />
        ) : null}
      </PageFrame>
    </div>
  );
}
