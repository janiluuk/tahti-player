import { Link, useNavigate } from '@tanstack/react-router';
import {
  ArrowRightLeftIcon,
  DownloadIcon,
  PencilIcon,
  PlusIcon,
  TrashIcon,
} from 'lucide-react';
import {
  lazy,
  Suspense,
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { toast } from 'sonner';

import { i18n, useTranslation } from '@tahti-player/i18n';
import {
  Button,
  FilterBar,
  shouldHandleTrackContextMenu,
} from '@tahti-player/ui';

import type { TahtiPlayable } from '../api/types';
import { useRowPeaks } from '../hooks/useRowPeaks';
import { useTrackLikes } from '../hooks/useTrackLikes';
import { formatDuration, playableToTrack } from '../lib/playableToTrack';
import { soundIdFromPlayableId } from '../lib/soundId';
import { titleWithoutArtist } from '../lib/titleWithoutArtist';
import { downloadTrackFromRow } from '../lib/trackDownload';
import { sortTracks, useTrackSort } from '../lib/trackSort';
import { useAuthStore } from '../stores/authStore';
import { usePlayerStore } from '../stores/playerStore';
import { useSoundLikesStore } from '../stores/soundLikesStore';
import { AddToPlaylistPanel } from './AddToPlaylistPanel';
import {
  AmbientTrackList,
  type AmbientTrackListItem,
  type AmbientTrackListProps,
  type AmbientTrackListView,
} from './AmbientTrackList';
import type {
  AmbientTrackRowDensity,
  AmbientTrackStats,
} from './AmbientTrackRow';
import {
  likeIconAction,
  MediaIconActions,
  playQueueFavoriteActions,
} from './MediaIconActions';
import { PageLoading } from './PageStates';
import {
  PlayableTrackContextMenu,
  PlayableTrackResolverContext,
} from './PlayableTrackContextMenu';
import { TrackSortButton } from './TrackSortButton';
import type { WebConvertTarget } from './WebTrackConvertDialog';

const WebTrackConvertDialog = lazy(() =>
  import('./WebTrackConvertDialog').then((m) => ({
    default: m.WebTrackConvertDialog,
  })),
);

// The table pulls @tanstack/table-core into whichever chunk imports it; lazy
// here keeps it out of the app shell that Listen (the index route) lives in.
type TableModule = {
  default: typeof import('./PlayableTrackTable').PlayableTrackTable;
};
let loadedTable: TableModule | null = null;
const loadPlayableTrackTable = () =>
  import('./PlayableTrackTable').then((m) => {
    loadedTable = { default: m.PlayableTrackTable };
    return loadedTable;
  });

const PlayableTrackTable = lazy(() =>
  loadedTable
    ? ({
        then: (resolve: (module: TableModule) => void) => resolve(loadedTable!),
      } as unknown as Promise<TableModule>)
    : loadPlayableTrackTable(),
);

export function preloadPlayableTrackTable(): void {
  void loadPlayableTrackTable().catch(() => undefined);
}

export function PlayableAmbientTrackList({
  items,
  emptyMessage,
  getAnnotation,
  compactActions,
  playAll = false,
  onEdit,
  onRemove,
  selectable = false,
  onBulkRemove,
  getTrackMeta,
  onDownload,
  defaultDensity = 'compact',
  toolbarStart,
  filterable = false,
  allowGrid = true,
  initialView,
  heading,
  surfaceClassName,
  flushOnPhone,
  hideArtist = false,
  initialLimit,
  itemNoun = 'tracks',
  className,
}: {
  items: TahtiPlayable[];
  emptyMessage?: string;
  getAnnotation?: (item: TahtiPlayable) => ReactNode;
  compactActions?: boolean;
  playAll?: boolean;
  onEdit?: (item: TahtiPlayable) => void;
  /** Same contract as `PlayableTrackTable`'s: only for items the viewer
   * owns outright, removed without a confirmation dialog. */
  onRemove?: (item: TahtiPlayable) => void;
  /** Multi-select and bulk actions live in the List view. */
  selectable?: boolean;
  onBulkRemove?: (items: TahtiPlayable[]) => void;
  /** Genre and public totals for a track, when the page has them. Keep it
   * stable (useMemo / useCallback): the rows are memoized on it. */
  getTrackMeta?: (item: TahtiPlayable) =>
    | {
        genre?: string | null;
        stats?: AmbientTrackStats;
        trackNumber?: number;
        /** The artist allows downloads: the row offers a download action. */
        downloadable?: boolean;
      }
    | undefined;
  /** When set with `downloadable`, calls this instead of the channel sound download. */
  onDownload?: (item: TahtiPlayable) => void;
  defaultDensity?: AmbientTrackRowDensity;
  /** Leads the toolbar row beside sort and size, e.g. a filter box. */
  toolbarStart?: ReactNode;
  /** Adds a search box that filters rows by title or artist. Ignored when
   * `toolbarStart` is set. */
  filterable?: boolean;
  /** Offers the cover-card grid view beside the list. */
  allowGrid?: boolean;
  /** Starting view for this list only, e.g. `list` for collections. */
  initialView?: AmbientTrackListView;
  /** Section title shown in the toolbar instead of the track count. */
  heading?: ReactNode;
  surfaceClassName?: AmbientTrackListProps['surfaceClassName'];
  flushOnPhone?: AmbientTrackListProps['flushOnPhone'];
  /** Every row is by the same artist, e.g. on that artist's own page. */
  hideArtist?: boolean;
  /** Renders only this many rows (after sorting) until the viewer taps
   * Show more or types in the filter, which searches every track. Playback
   * still queues the whole list. */
  initialLimit?: number;
  itemNoun?: 'tracks' | 'sets';
  className?: string;
}) {
  const play = usePlayerStore((s) => s.play);
  const enqueue = usePlayerStore((s) => s.enqueue);
  const queue = usePlayerStore((s) => s.queue);
  const currentId = usePlayerStore((s) => s.currentId);
  const status = usePlayerStore((s) => s.status);
  // One value, not currentTime and duration: a live stream (no duration)
  // then never re-renders the list on a progress tick.
  const progress = usePlayerStore((s) =>
    s.duration > 0 ? s.currentTime / s.duration : null,
  );
  const seekTo = usePlayerStore((s) => s.seekTo);
  const setStatus = usePlayerStore((s) => s.setStatus);
  const navigate = useNavigate();
  const { t } = useTranslation('web');
  const filterLabel = t(
    itemNoun === 'sets' ? 'library.filterSets' : 'library.filterTracks',
  );
  const resolvedEmptyMessage = emptyMessage ?? t('library.noTracksYet');
  const [playlistTarget, setPlaylistTarget] = useState<{
    soundId: string;
    title: string;
  } | null>(null);
  const [convertTarget, setConvertTarget] = useState<WebConvertTarget | null>(
    null,
  );
  const closeConvert = useCallback(() => setConvertTarget(null), []);
  const [contextMenu, setContextMenu] = useState<{
    item: TahtiPlayable;
    x: number;
    y: number;
  } | null>(null);
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const likedIds = useSoundLikesStore((s) => s.liked);
  const likeCounts = useSoundLikesStore((s) => s.counts);
  const toggleLike = useSoundLikesStore((s) => s.toggle);
  const { canLike, isLiked, toggleLike: toggleTrackLike } = useTrackLikes();
  const [sort, setSort] = useTrackSort();
  const [query, setQuery] = useState('');
  const filtered = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    if (!filterable || !needle) {
      return items;
    }
    return items.filter((item) =>
      `${item.title} ${item.artist}`.toLocaleLowerCase().includes(needle),
    );
  }, [items, query, filterable]);
  const sorted = useMemo(() => sortTracks(filtered, sort), [filtered, sort]);
  const [expanded, setExpanded] = useState(false);
  const limited =
    initialLimit != null &&
    !expanded &&
    !query.trim() &&
    sorted.length > initialLimit;
  const shown = useMemo(
    () => (limited ? sorted.slice(0, initialLimit) : sorted),
    [limited, sorted, initialLimit],
  );
  const rowPeaks = useRowPeaks(shown);
  const filterBox =
    filterable && items.length > 1 ? (
      <FilterBar
        searchValue={query}
        onSearchChange={setQuery}
        searchLabel={filterLabel}
        searchPlaceholder={filterLabel}
      />
    ) : undefined;
  const shownEmptyMessage =
    filterable && query.trim() && items.length > 0
      ? t('library.noTracksMatch', { query: query.trim() })
      : resolvedEmptyMessage;

  // Built without the playback position: a progress tick then only replaces
  // the current row, and the memoized rows skip re-rendering.
  const baseItems = useMemo(
    () =>
      shown.map((item): AmbientTrackListItem => {
        const isCurrent = currentId === item.id;
        const isPlaying =
          isCurrent && (status === 'playing' || status === 'loading');
        const soundId = soundIdFromPlayableId(item.id);
        const rest = sorted.filter((other) => other.id !== item.id);
        const annotation = getAnnotation?.(item);
        const meta = getTrackMeta?.(item);
        const publicLikes = meta?.stats?.likes;
        const like =
          userId && soundId && item.channelSlug && publicLikes != null
            ? {
                liked: likedIds.has(soundId),
                count: likeCounts[soundId] ?? publicLikes,
                onToggle: () => {
                  void toggleLike(item.channelSlug!, soundId).then((error) => {
                    if (error) {
                      toast.error(error);
                    }
                  });
                },
              }
            : undefined;
        // Artist already has its own row field — drop a leading "Artist — " from the title.
        const displayTitle = titleWithoutArtist(item.title, item.artist);
        return {
          id: item.id,
          trackId: item.id,
          title: displayTitle,
          titleNode: soundId ? (
            <Link
              to="/t/$id"
              params={{ id: soundId }}
              className="hover:underline"
            >
              {displayTitle}
            </Link>
          ) : undefined,
          belowTitle: annotation ? (
            <div className="text-foreground-secondary text-xs">
              {annotation}
            </div>
          ) : undefined,
          artist: hideArtist ? '' : item.artist,
          coverUrl: item.coverUrl,
          durationLabel:
            item.durationSec != null
              ? formatDuration(item.durationSec)
              : undefined,
          durationSec: item.durationSec ?? null,
          genreLabel: meta?.genre ?? undefined,
          stats: meta?.stats,
          trackNumber: meta?.trackNumber,
          like,
          peaks: item.peaks ?? rowPeaks[item.id] ?? null,
          progress: 0,
          isPlaying,
          isCurrent,
          onPlay: () => {
            if (isCurrent) {
              setStatus(isPlaying ? 'paused' : 'playing');
              return;
            }
            play(item, { enqueueRest: rest });
          },
          onQueue: () => enqueue(item),
          onContextMenu: (event) => {
            if (!shouldHandleTrackContextMenu(event)) {
              return;
            }
            event.preventDefault();
            setContextMenu({
              item,
              x: event.clientX,
              y: event.clientY,
            });
          },
          actions: (
            <MediaIconActions
              actions={playQueueFavoriteActions({
                itemName: item.title,
                onPlay: () => play(item, { enqueueRest: rest }),
                onQueue: () => enqueue(item),
                queued: queue.some((queued) => queued.id === item.id),
              })
                .filter((action) => action.id !== 'play')
                .concat(
                  !like && canLike(item)
                    ? [
                        likeIconAction({
                          itemName: item.title,
                          liked: isLiked(item),
                          onToggle: () => toggleTrackLike(item),
                        }),
                      ]
                    : [],
                )
                .concat(
                  userId && soundId && item.kind === 'sound' && !item.embed
                    ? [
                        {
                          id: 'add-to-playlist',
                          label: t('actions.addToPlaylistItem', {
                            title: item.title,
                          }),
                          title: t('actions.addToPlaylist'),
                          icon: <PlusIcon size={16} />,
                          onClick: () =>
                            setPlaylistTarget({ soundId, title: item.title }),
                        },
                      ]
                    : [],
                )
                .concat(
                  meta?.downloadable &&
                    (onDownload || (soundId && item.channelSlug))
                    ? [
                        {
                          id: 'download',
                          label: t('actions.downloadItem', {
                            title: item.title,
                          }),
                          title: t('actions.download'),
                          icon: <DownloadIcon size={16} />,
                          onClick: () => {
                            if (onDownload) {
                              onDownload(item);
                              return;
                            }
                            void downloadTrackFromRow(
                              item.channelSlug!,
                              soundId!,
                              item.title,
                            ).then((outcome) => {
                              if (outcome.kind === 'gated') {
                                toast.info(
                                  i18n.t(
                                    'web:batch51.followOrShareBeforeDownload',
                                  ),
                                );
                                void navigate({
                                  to: '/t/$id',
                                  params: { id: soundId! },
                                });
                              } else if (outcome.kind === 'failed') {
                                toast.error(outcome.error);
                              }
                            });
                          },
                        },
                      ]
                    : [],
                )
                .concat(
                  meta?.downloadable && soundId && item.channelSlug
                    ? [
                        {
                          id: 'convert',
                          label: t('trackConvert.rowAction', {
                            title: item.title,
                          }),
                          title: t('trackConvert.menu'),
                          icon: <ArrowRightLeftIcon size={16} />,
                          onClick: () =>
                            setConvertTarget({
                              channelSlug: item.channelSlug!,
                              soundId,
                              title: item.title,
                              artist: item.artist,
                            }),
                        },
                      ]
                    : [],
                )
                .concat(
                  onEdit
                    ? [
                        {
                          id: 'edit',
                          label: t('actions.edit'),
                          icon: <PencilIcon size={16} />,
                          onClick: () => onEdit(item),
                        },
                      ]
                    : [],
                )
                .concat(
                  onRemove
                    ? [
                        {
                          id: 'remove',
                          label: t('actions.removeItem', {
                            title: item.title,
                          }),
                          title: t('actions.remove'),
                          icon: (
                            <TrashIcon
                              className="text-accent-red-strong"
                              size={16}
                            />
                          ),
                          onClick: () => onRemove(item),
                        },
                      ]
                    : [],
                )}
            />
          ),
        };
      }),
    [
      sorted,
      shown,
      rowPeaks,
      currentId,
      status,
      queue,
      canLike,
      isLiked,
      toggleTrackLike,
      getAnnotation,
      getTrackMeta,
      onDownload,
      userId,
      likedIds,
      likeCounts,
      toggleLike,
      navigate,
      onEdit,
      onRemove,
      play,
      enqueue,
      setStatus,
      hideArtist,
      t,
    ],
  );

  const listItems = useMemo(
    () =>
      progress != null
        ? baseItems.map((item) =>
            item.id === currentId
              ? {
                  ...item,
                  progress,
                  onSeek: (fraction: number) =>
                    seekTo(fraction * usePlayerStore.getState().duration),
                }
              : item,
          )
        : baseItems,
    [baseItems, currentId, progress, seekTo],
  );

  // One filter per list: the toolbar's when it has one, else the table's own.
  const tableFilterable = !filterBox && !toolbarStart;
  // The same element on every progress tick lets React skip the whole table.
  const listView = useMemo(
    () => (
      <Suspense fallback={<PageLoading label={t('loading.loading')} />}>
        <PlayableTrackTable
          items={shown}
          emptyMessage={shownEmptyMessage}
          filterable={tableFilterable}
          playAll={playAll}
          compactActions={compactActions}
          getAnnotation={getAnnotation}
          onEdit={onEdit}
          onRemove={onRemove}
          selectable={selectable}
          onBulkRemove={onBulkRemove}
          hideArtist={hideArtist}
        />
      </Suspense>
    ),
    [
      t,
      shown,
      shownEmptyMessage,
      tableFilterable,
      playAll,
      compactActions,
      getAnnotation,
      onEdit,
      onRemove,
      selectable,
      onBulkRemove,
      hideArtist,
    ],
  );

  return (
    <>
      <AmbientTrackList
        items={listItems}
        allowGrid={allowGrid}
        initialView={initialView}
        heading={heading}
        surfaceClassName={surfaceClassName}
        flushOnPhone={flushOnPhone}
        defaultDensity={defaultDensity}
        emptyMessage={shownEmptyMessage}
        toolbarStart={toolbarStart ?? filterBox}
        className={className}
        toolbarEnd={
          items.length > 1 ? (
            <TrackSortButton value={sort} onChange={setSort} />
          ) : undefined
        }
        renderList={() => listView}
      />
      {limited ? (
        <div className="flex justify-center pt-3">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            data-testid="track-list-show-more"
            onClick={() => setExpanded(true)}
          >
            {t(
              itemNoun === 'sets'
                ? 'library.showMoreSets'
                : 'library.showMoreTracks',
              { count: sorted.length - (initialLimit ?? 0) },
            )}
          </Button>
        </div>
      ) : null}
      {convertTarget ? (
        <Suspense fallback={null}>
          <WebTrackConvertDialog
            target={convertTarget}
            onClose={closeConvert}
          />
        </Suspense>
      ) : null}
      {playlistTarget ? (
        <AddToPlaylistPanel
          isOpen
          soundId={playlistTarget.soundId}
          trackTitle={playlistTarget.title}
          onClose={() => setPlaylistTarget(null)}
        />
      ) : null}
      {contextMenu ? (
        <PlayableTrackResolverContext.Provider value={() => contextMenu.item}>
          <PlayableTrackContextMenu
            key={`${contextMenu.item.id}-${contextMenu.x}-${contextMenu.y}`}
            track={playableToTrack(contextMenu.item)}
            open
            onOpenChange={(open) => {
              if (!open) {
                setContextMenu(null);
              }
            }}
            align="start"
          >
            <span
              aria-hidden
              style={{
                position: 'fixed',
                left: contextMenu.x,
                top: contextMenu.y,
                width: 0,
                height: 0,
                pointerEvents: 'none',
              }}
            />
          </PlayableTrackContextMenu>
        </PlayableTrackResolverContext.Provider>
      ) : null}
    </>
  );
}
