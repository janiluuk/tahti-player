import { useNavigate, useSearch } from '@tanstack/react-router';
import {
  CheckIcon,
  ChevronDownIcon,
  PencilRulerIcon,
  PlusIcon,
  SlidersHorizontalIcon,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  Button,
  ButtonLink,
  FilterChips,
  Masonry,
  Select,
  TabLabel,
  Tabs,
  Tooltip,
  ViewShell,
} from '@tahti-player/ui';

import {
  fetchDirectory,
  fetchTrackDetail,
  type FetchMeta,
} from '../api/client';
import {
  fetchArtistOfTheWeek,
  fetchLatestTracks,
  fetchLovedTracks,
  fetchNewToYou,
  fetchPublicCollections,
  fetchRandomArtist,
  fetchTahtiSelects,
  fetchTopTracks,
} from '../api/discover';
import type { DiscoverArtistOfWeek } from '../api/discover';
import {
  fetchLatestReleases,
  type LatestRelease,
} from '../api/latest-releases';
import type {
  ChannelDirectoryItem,
  DiscoverCollection,
  DiscoverTrackItem,
  TahtiPlayable,
} from '../api/types';
import {
  fetchComingUpEvents,
  type UpcomingEvent,
} from '../api/upcoming-events';
import { DirectoryArtistsBrowser } from '../components/DirectoryArtistsBrowser';
import { DiscoverAddWidgetButton } from '../components/discover/DiscoverAddWidgetButton';
import { DiscoverEventsPanel } from '../components/discover/DiscoverEventsPanel';
import { DiscoverFeedPanel } from '../components/discover/DiscoverFeedPanel';
import {
  DiscoverPartiesPanel,
  DiscoverPartiesRow,
} from '../components/discover/DiscoverPartiesPanel';
import {
  DiscoverWaveformPlayer,
  type DiscoverSelection,
} from '../components/discover/DiscoverWaveformPlayer';
import {
  eventsFiltersFromSearch,
  eventsFiltersToSearch,
} from '../components/discover/eventFilters';
import { RandomTrackGenres } from '../components/discover/RandomTrackGenres';
import { WidgetCard } from '../components/discover/WidgetCard';
import {
  latestWidgetFilters,
  pickRandomTrack,
  TOP_LIST_WIDGET_IDS,
  WIDGET_LABEL_KEYS,
  widgetEmptyKey,
} from '../components/discover/widgetMeta';
import { DiscoverGatewayBackground } from '../components/DiscoverGatewayBackground';
import { GroupsDirectory } from '../components/GroupsDirectory';
import { HomeNews } from '../components/listen-view/HomeNews';
import { PageError, PageErrorBanner } from '../components/PageStates';
import {
  PHONE_SCROLL_TAB_LIST,
  useSelectedTabInView,
} from '../components/SectionTabs';
import { VenuesDirectory } from '../components/VenuesDirectory';
import {
  discoverContentTypeFilters,
  expandDiscoverContentTypes,
  normalizeDiscoverContentTypeFilter,
} from '../content/contentTypes';
import { hasAccountRole } from '../lib/accountRoles';
import { ALL_FILTER_ID, allOrSpecific } from '../lib/allOrSpecific';
import {
  discoverTabFromSearch,
  type DiscoverSearch,
} from '../lib/discoverTabs';
import { PRESET_GENRES } from '../lib/genres';
import { randomTrackDrawPool } from '../lib/randomTrackDrawPool';
import {
  apiResult,
  peekSnapshot,
  saveSnapshot,
  useSnapshotFetch,
} from '../lib/useSnapshotFetch';
import { useAuthStore } from '../stores/authStore';
import {
  ALL_WIDGET_IDS,
  useDiscoverStore,
  type DiscoverWidgetId,
} from '../stores/discoverStore';
import { usePlayerStore } from '../stores/playerStore';
import { DISCOVER_TABS } from './discoverViewTabs';

const NO_ARTISTS: ChannelDirectoryItem[] = [];

function apiReason(meta: FetchMeta): string | null {
  return meta.source === 'api' ? (meta.reason ?? null) : null;
}

type WidgetData = {
  loading: boolean;
  error?: string | null;
  refreshError?: string | null;
  items: DiscoverTrackItem[];
  collections?: DiscoverCollection[];
  releases?: LatestRelease[];
  events?: UpcomingEvent[];
  subtitle?: string;
  artist?: DiscoverArtistOfWeek;
};

const AUTH_ONLY_WIDGET_IDS = new Set<DiscoverWidgetId>(['new-to-you']);

export function DiscoverView() {
  const { t } = useTranslation(['web', 'discover']);
  const user = useAuthStore((state) => state.user);
  const enabledWidgets = useDiscoverStore((s) => s.enabledWidgets);
  const columnWidgets = useMemo(
    () =>
      user
        ? enabledWidgets
        : enabledWidgets.filter((id) => !AUTH_ONLY_WIDGET_IDS.has(id)),
    [enabledWidgets, user],
  );
  const genreFilter = useDiscoverStore((s) => s.genreFilter);
  const contentTypeFilter = useDiscoverStore((s) => s.contentTypeFilter);
  const storeAddWidget = useDiscoverStore((s) => s.addWidget);
  const [justAdded, setJustAdded] = useState<DiscoverWidgetId | null>(null);
  const addWidget = (id: DiscoverWidgetId) => {
    storeAddWidget(id);
    setJustAdded(id);
  };
  useEffect(() => {
    if (!justAdded) {
      return;
    }
    document
      .querySelector(`[data-widget-id="${justAdded}"]`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [justAdded]);
  const removeWidget = useDiscoverStore((s) => s.removeWidget);
  const moveWidget = useDiscoverStore((s) => s.moveWidget);
  const setGenreFilter = useDiscoverStore((s) => s.setGenreFilter);
  const setContentTypeFilter = useDiscoverStore((s) => s.setContentTypeFilter);
  const randomArtistRotationDays = useDiscoverStore(
    (s) => s.randomArtistRotationDays,
  );
  const setRandomArtistRotationDays = useDiscoverStore(
    (s) => s.setRandomArtistRotationDays,
  );
  const randomTrackGenres = useDiscoverStore((s) => s.randomTrackGenres);
  const setRandomTrackGenres = useDiscoverStore((s) => s.setRandomTrackGenres);
  const randomTrackReverse = useDiscoverStore((s) => s.randomTrackReverse);
  const setRandomTrackReverse = useDiscoverStore(
    (s) => s.setRandomTrackReverse,
  );
  const randomTrackPool = useRef<DiscoverTrackItem[]>([]);
  const play = usePlayerStore((state) => state.play);
  const isAdmin = hasAccountRole(user, 'BOARD');
  const viewerId = user?.id ?? null;
  const widgetKey = (id: DiscoverWidgetId) =>
    `discover-widget:${id}:${JSON.stringify([
      viewerId,
      genreFilter,
      contentTypeFilter,
      randomArtistRotationDays,
      randomTrackGenres,
    ])}`;
  const [data, setData] = useState<Record<string, WidgetData>>(() =>
    Object.fromEntries(
      columnWidgets.flatMap((id) => {
        const saved = peekSnapshot<WidgetData>(widgetKey(id));
        return saved ? [[id, saved]] : [];
      }),
    ),
  );
  const [genresOpen, setGenresOpen] = useState(false);
  const [contentTypesOpen, setContentTypesOpen] = useState(false);
  const [selectedTrack, setSelectedTrack] = useState<DiscoverSelection | null>(
    null,
  );
  const [reloadKey, setReloadKey] = useState(0);
  const [editingLayout, setEditingLayout] = useState(false);
  const search = useSearch({ strict: false }) as DiscoverSearch;
  const activeTab = discoverTabFromSearch(search.tab);
  const activeTabIndex = DISCOVER_TABS.findIndex(
    (item) => item.id === activeTab,
  );
  const tabRowRef = useSelectedTabInView(activeTabIndex);
  const navigate = useNavigate();
  const eventsFilters = useMemo(
    () => eventsFiltersFromSearch(search),
    [search],
  );

  const discoverTypeChips = useMemo(
    () => normalizeDiscoverContentTypeFilter(contentTypeFilter),
    [contentTypeFilter],
  );
  const filters = useMemo(
    () => ({
      genres: genreFilter,
      contentTypes: expandDiscoverContentTypes(contentTypeFilter),
    }),
    [genreFilter, contentTypeFilter],
  );

  const directory = useSnapshotFetch<ChannelDirectoryItem[]>(
    'discover-artists',
    async () =>
      apiResult(await fetchDirectory()).items.filter(
        (artist) => artist.slug !== 'tahti-radio',
      ),
  );
  const artists = directory.data ?? NO_ARTISTS;
  const artistsLoading = directory.loading;
  const artistsError = directory.data ? null : directory.error;

  useEffect(() => {
    let cancelled = false;

    for (const id of columnWidgets) {
      const key = widgetKey(id);
      const saved = peekSnapshot<WidgetData>(key);
      setData((prev) => ({
        ...prev,
        [id]: saved ?? { loading: true, items: prev[id]?.items ?? [] },
      }));

      const load = async (): Promise<WidgetData> => {
        switch (id) {
          case 'artist-of-the-week': {
            const { data: artist, meta } = await fetchArtistOfTheWeek();
            return {
              loading: false,
              error: apiReason(meta),
              items: [],
              artist: artist ?? undefined,
            };
          }
          case 'random-artist': {
            const { data: artist, meta } = await fetchRandomArtist(
              randomArtistRotationDays,
            );
            return {
              loading: false,
              error: apiReason(meta),
              items: [],
              artist: artist ?? undefined,
            };
          }
          case 'this-week-most-played': {
            const { data: items, meta } = await fetchTopTracks(
              'week',
              'desc',
              filters,
            );
            return { loading: false, error: apiReason(meta), items };
          }
          case 'this-week-least-played': {
            const { data: items, meta } = await fetchTopTracks(
              'week',
              'asc',
              filters,
            );
            return { loading: false, error: apiReason(meta), items };
          }
          case 'most-played': {
            const { data: items, meta } = await fetchTopTracks(
              'all_time',
              'desc',
              filters,
            );
            return { loading: false, error: apiReason(meta), items };
          }
          case 'latest-tracks':
          case 'latest-dj-sets': {
            const { data: items, meta } = await fetchLatestTracks(
              latestWidgetFilters(id, filters),
            );
            return { loading: false, error: apiReason(meta), items };
          }
          case 'new-to-you': {
            const res = await fetchNewToYou();
            return {
              loading: false,
              error: apiReason(res.meta),
              items: res.data,
              subtitle: res.authenticated
                ? res.preferenceGenres.length > 0
                  ? t('discover:discoverViewBatch33.basedOnGenres', {
                      genres: res.preferenceGenres.join(', '),
                    })
                  : undefined
                : t('discover:discoverViewBatch33.signInForPicks'),
            };
          }
          case 'loved': {
            const { data: items, meta } = await fetchLovedTracks(filters);
            return { loading: false, error: apiReason(meta), items };
          }
          case 'public-playlists': {
            const { data: collections, meta } =
              await fetchPublicCollections(filters);
            return {
              loading: false,
              error: apiReason(meta),
              items: [],
              collections,
            };
          }
          case 'latest-releases': {
            const { data: releases, meta } = await fetchLatestReleases();
            return {
              loading: false,
              error: apiReason(meta),
              items: [],
              releases,
            };
          }
          case 'upcoming-events': {
            const { data: events, meta } = await fetchComingUpEvents();
            return {
              loading: false,
              error: apiReason(meta),
              items: [],
              events,
            };
          }
          case 'random-track': {
            // Reverse draws from every genre, then drops the picked ones.
            const reverse = randomTrackReverse && randomTrackGenres.length > 0;
            const trackFilters = {
              genres: reverse ? [] : randomTrackGenres,
              contentTypes: [],
            };
            const [latest, top] = await Promise.all([
              fetchLatestTracks(trackFilters),
              fetchTopTracks('all_time', 'desc', trackFilters),
            ]);
            const pool = [
              ...new Map(
                [...latest.data, ...top.data].map((item) => [item.id, item]),
              ).values(),
            ];
            const shown = randomTrackDrawPool(pool, randomTrackGenres, reverse);
            randomTrackPool.current = shown;
            return {
              loading: false,
              error: apiReason(latest.meta) ?? apiReason(top.meta),
              items: pickRandomTrack(shown, null),
            };
          }
          case 'tahti-selects': {
            const { data: items, meta } = await fetchTahtiSelects();
            return {
              loading: false,
              error: apiReason(meta),
              items,
              subtitle: t(
                'discover:discoverViewFields.pickedForTheTahtiSelects',
              ),
            };
          }
        }
      };

      void load().then((result) => {
        if (cancelled) {
          return;
        }
        if (!result.error) {
          saveSnapshot(key, result);
        }
        setData((prev) => ({
          ...prev,
          [id]:
            result.error && saved
              ? { ...saved, refreshError: result.error }
              : result,
        }));
      });
    }

    return () => {
      cancelled = true;
    };
  }, [
    columnWidgets,
    filters,
    randomArtistRotationDays,
    randomTrackGenres,
    randomTrackReverse,
    reloadKey,
    viewerId,
  ]);

  const shuffleRandomTrack = () =>
    setData((prev) => {
      const current = prev['random-track'];
      return current
        ? {
            ...prev,
            'random-track': {
              ...current,
              items: pickRandomTrack(
                randomTrackPool.current,
                current.items[0]?.id ?? null,
              ),
            },
          }
        : prev;
    });

  const widgetRefreshError =
    columnWidgets
      .map((id) => data[id]?.refreshError)
      .find((reason) => reason) ?? null;

  const availableToAdd = ALL_WIDGET_IDS.filter(
    (id) =>
      !enabledWidgets.includes(id) &&
      (Boolean(user) || !AUTH_ONLY_WIDGET_IDS.has(id)),
  );

  const selectTrack = async (item: DiscoverTrackItem) => {
    const detail = (await fetchTrackDetail(item.id.replace(/^sound:/, '')))
      .data;
    if (!detail?.audioUrl) {
      return;
    }
    const playable: TahtiPlayable = {
      id: item.id,
      kind: 'sound',
      title: detail.title,
      artist: detail.artistName,
      coverUrl: detail.bannerUrl ?? item.coverUrl ?? undefined,
      streamUrl: detail.audioUrl,
      protocol: detail.audioUrl.includes('.m3u8') ? 'hls' : 'https',
      channelSlug: detail.channelSlug,
      durationSec: detail.durationSec ?? undefined,
      peaks: detail.peaks,
    };
    setSelectedTrack({ item, playable });
    play(playable);
  };

  return (
    <div className="relative flex w-full max-w-7xl flex-col gap-3 sm:gap-4">
      <DiscoverGatewayBackground />
      <ViewShell
        title={t('nav.discover')}
        classes={{ root: 'px-0 pt-0', content: 'gap-4' }}
        actions={
          activeTab === 'discover' ? (
            <>
              <Tooltip
                content={
                  editingLayout
                    ? t('discover:discoverWidgetCard.done')
                    : t('discover:uxFollowupsListen.editLayout')
                }
                side="top"
              >
                <Button
                  size="icon"
                  variant={editingLayout ? 'default' : 'secondary'}
                  aria-pressed={editingLayout}
                  aria-label={t('discover:uxFollowupsListen.editLayout')}
                  onClick={() => setEditingLayout((on) => !on)}
                  data-testid="discover-edit-layout"
                  className="md:w-auto md:gap-2 md:px-4"
                >
                  {editingLayout ? (
                    <CheckIcon size={17} aria-hidden />
                  ) : (
                    <PencilRulerIcon size={17} aria-hidden />
                  )}
                  <span aria-hidden className="hidden md:inline">
                    {editingLayout
                      ? t('discover:discoverWidgetCard.done')
                      : t('discover:uxFollowupsListen.editLayout')}
                  </span>
                </Button>
              </Tooltip>
              <DiscoverAddWidgetButton
                availableToAdd={availableToAdd}
                onAdd={addWidget}
              />
            </>
          ) : undefined
        }
      >
        <div ref={tabRowRef} className="min-w-0">
          <Tabs.Root
            variant="underline"
            selectedIndex={Math.max(0, activeTabIndex)}
            onChange={(index) => {
              const next = DISCOVER_TABS[index];
              if (!next) {
                return;
              }
              void navigate({
                to: '/discover',
                search: next.id === 'discover' ? {} : { tab: next.id },
              });
            }}
          >
            <Tabs.List
              aria-label={t('discover:discover.sections')}
              className={`${PHONE_SCROLL_TAB_LIST} pb-0`}
            >
              {DISCOVER_TABS.map((item) => (
                <Tabs.Tab key={item.id}>
                  <span data-testid={`discover-tab-${item.id}`}>
                    <TabLabel icon={<item.icon size={14} />}>
                      {t(item.labelKey)}
                    </TabLabel>
                  </span>
                </Tabs.Tab>
              ))}
            </Tabs.List>
          </Tabs.Root>
        </div>
        {activeTab === 'venues' ? (
          <header className="mb-4 flex flex-wrap items-center gap-2">
            <ButtonLink to="/venues/register" size="sm" className="gap-1.5">
              <PlusIcon size={15} aria-hidden />
              {t('discover:discover.registerVenue')}
            </ButtonLink>
            {user ? (
              <ButtonLink to="/venues/mine" size="sm" variant="secondary">
                {t('discover:discover.myVenues')}
              </ButtonLink>
            ) : null}
          </header>
        ) : null}

        {activeTab === 'feed' ? (
          <DiscoverFeedPanel
            calendar={search.view === 'calendar'}
            onCalendarChange={(calendar) =>
              void navigate({
                to: '/discover',
                search: calendar
                  ? { tab: 'feed', view: 'calendar' }
                  : { tab: 'feed' },
              })
            }
          />
        ) : null}

        {activeTab === 'events' ? (
          <DiscoverEventsPanel
            filters={eventsFilters}
            onFiltersChange={(next, options) =>
              void navigate({
                to: '/discover',
                search: { tab: 'events', ...eventsFiltersToSearch(next) },
                replace: options?.replace,
              })
            }
          />
        ) : null}

        {activeTab === 'parties' ? <DiscoverPartiesPanel /> : null}

        {activeTab === 'groups' ? <GroupsDirectory /> : null}

        {activeTab === 'discover' ? <HomeNews /> : null}

        {activeTab === 'discover' ? (
          <div className="flex flex-col gap-3">
            <div
              data-testid="discover-filters"
              className="flex flex-wrap items-center gap-2"
            >
              <Button
                size="sm"
                variant="secondary"
                aria-expanded={genresOpen}
                onClick={() => setGenresOpen((open) => !open)}
              >
                <SlidersHorizontalIcon
                  size={15}
                  className="mr-1.5"
                  aria-hidden
                />
                {t('discover:discover.genres')}
                {genreFilter.length > 0 ? ` (${genreFilter.length})` : ''}
                <ChevronDownIcon
                  size={15}
                  className={`ml-1.5 transition-transform ${genresOpen ? 'rotate-180' : ''}`}
                  aria-hidden
                />
              </Button>
              <Button
                size="sm"
                variant="secondary"
                aria-expanded={contentTypesOpen}
                onClick={() => setContentTypesOpen((open) => !open)}
              >
                <SlidersHorizontalIcon
                  size={15}
                  className="mr-1.5"
                  aria-hidden
                />
                {t('discover:discover.types')}
                {discoverTypeChips.length > 0
                  ? ` (${discoverTypeChips.length})`
                  : ''}
                <ChevronDownIcon
                  size={15}
                  className={`ml-1.5 transition-transform ${contentTypesOpen ? 'rotate-180' : ''}`}
                  aria-hidden
                />
              </Button>
            </div>
            {genresOpen ? (
              <FilterChips
                aria-label={t('discover:discover.genres')}
                multiple
                items={[
                  { id: ALL_FILTER_ID, label: t('discover:discover.all') },
                  ...PRESET_GENRES.map((g) => ({ id: g, label: g })),
                ]}
                selected={
                  genreFilter.length > 0 ? genreFilter : [ALL_FILTER_ID]
                }
                onChange={(selected) =>
                  setGenreFilter(allOrSpecific(selected, genreFilter))
                }
              />
            ) : null}
            {contentTypesOpen ? (
              <FilterChips
                aria-label={t('discover:discover.contentTypes')}
                multiple
                items={[
                  { id: ALL_FILTER_ID, label: t('discover:discover.all') },
                  ...discoverContentTypeFilters(t),
                ]}
                selected={
                  discoverTypeChips.length > 0
                    ? discoverTypeChips
                    : [ALL_FILTER_ID]
                }
                onChange={(selected) =>
                  setContentTypeFilter(
                    normalizeDiscoverContentTypeFilter(
                      allOrSpecific(selected, discoverTypeChips),
                    ),
                  )
                }
              />
            ) : null}
          </div>
        ) : null}

        {activeTab === 'discover' && widgetRefreshError ? (
          <PageErrorBanner
            title={t('pageStates.refreshFailed')}
            description={widgetRefreshError}
            onRetry={() => setReloadKey((n) => n + 1)}
          />
        ) : null}

        {activeTab === 'discover' && (
          <Masonry data-testid="discover-widget-columns">
            {columnWidgets.map((id, index) => {
              const widgetData = data[id];
              return (
                <motion.div
                  key={id}
                  data-widget-id={id}
                  className="min-w-0"
                  initial={id === justAdded ? { opacity: 0, y: 12 } : false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, ease: 'easeOut' }}
                >
                  <WidgetCard
                    id={id}
                    title={t(WIDGET_LABEL_KEYS[id])}
                    subtitle={widgetData?.subtitle}
                    loading={widgetData?.loading ?? true}
                    error={widgetData?.error}
                    onRetry={() => setReloadKey((n) => n + 1)}
                    items={widgetData?.items ?? []}
                    collections={widgetData?.collections}
                    releases={widgetData?.releases}
                    events={widgetData?.events}
                    artist={widgetData?.artist}
                    showRank={TOP_LIST_WIDGET_IDS.has(id)}
                    emptyMessage={t(
                      widgetEmptyKey(
                        id,
                        genreFilter.length > 0 || discoverTypeChips.length > 0,
                      ),
                    )}
                    canMoveUp={index > 0}
                    canMoveDown={index < columnWidgets.length - 1}
                    onMove={moveWidget}
                    onRemove={removeWidget}
                    editing={editingLayout}
                    isAdmin={isAdmin}
                    onSelectTrack={(track) => void selectTrack(track)}
                    toolbar={
                      id === 'random-track' ? (
                        <RandomTrackGenres
                          genres={randomTrackGenres}
                          onChange={setRandomTrackGenres}
                          reverse={randomTrackReverse}
                          onReverseChange={setRandomTrackReverse}
                          onShuffle={shuffleRandomTrack}
                          shuffleDisabled={
                            (widgetData?.loading ?? true) ||
                            randomTrackPool.current.length < 2
                          }
                        />
                      ) : undefined
                    }
                    settings={
                      id === 'random-artist' ? (
                        <Select
                          label={t(
                            'discover:discoverViewText.keepTheSamePickFor',
                          )}
                          value={String(randomArtistRotationDays)}
                          onValueChange={(value) =>
                            setRandomArtistRotationDays(Number(value))
                          }
                          options={[1, 3, 7, 14, 30].map((count) => ({
                            id: String(count),
                            label: t('discover:discoverViewBatch33.days', {
                              count,
                            }),
                          }))}
                        />
                      ) : undefined
                    }
                  />
                </motion.div>
              );
            })}
            <DiscoverPartiesRow />
          </Masonry>
        )}

        {activeTab === 'artists' && artistsError && artists.length === 0 ? (
          <PageError
            title={t('discover:discover.artistDirectoryError')}
            description={artistsError}
            onRetry={directory.retry}
          />
        ) : activeTab === 'artists' ? (
          <DirectoryArtistsBrowser
            artists={artists}
            loading={artistsLoading}
            liveIndicator="badge"
          />
        ) : null}

        {activeTab === 'venues' && <VenuesDirectory />}

        {selectedTrack && (
          <DiscoverWaveformPlayer
            selection={selectedTrack}
            onClose={() => setSelectedTrack(null)}
          />
        )}
      </ViewShell>
    </div>
  );
}
