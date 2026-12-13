import { useNavigate } from '@tanstack/react-router';
import { useState, type ReactNode } from 'react';
import { toast } from 'sonner';

import { i18n, useTranslation } from '@tahti-player/i18n';
import type { Track } from '@tahti-player/model';
import { Button, Dialog, TrackTable } from '@tahti-player/ui';

import { ANNOTATED_ROW_HEIGHT } from '../api/collection-contribution';
import type { TahtiPlayable } from '../api/types';
import { useTrackLikes } from '../hooks/useTrackLikes';
import { playableToTrack } from '../lib/playableToTrack';
import { soundIdFromPlayableId } from '../lib/soundId';
import { titleWithoutArtist } from '../lib/titleWithoutArtist';
import { trackTableLabels } from '../lib/trackTableLabels';
import { toastWithUndo } from '../lib/undoToast';
import { usePlayerStore } from '../stores/playerStore';
import { useTrackDetailStore } from '../stores/trackDetailStore';
import { PageEmpty } from './PageStates';
import {
  PlayableTrackContextMenu,
  PlayableTrackResolverContext,
} from './PlayableTrackContextMenu';

function undoQueueAdd(
  added: TahtiPlayable[],
  removeFromQueue: (id: string) => void,
  message: string,
) {
  const count = added.length;
  toastWithUndo(message, {
    undo: async () => {
      for (const item of added) {
        removeFromQueue(item.id);
      }
      return { ok: true };
    },
    undoneMessage:
      count === 1 && added[0]
        ? i18n.t('web:playableTrackTableBatch35.removedNamed', {
            title: added[0].title,
          })
        : i18n.t('web:playableTrackTableBatch35.removedCount', { count }),
  });
}

type Props = {
  items: TahtiPlayable[];
  emptyMessage?: string;
  playAll?: boolean;
  /** Off for a secondary table on the same page (e.g. channel Pinned above Catalog). */
  filterable?: boolean;
  addAllToQueue?: boolean;
  quietHeader?: boolean;
  compactActions?: boolean;
  /** Present only when the caller has already decided the viewer can
   * edit these tracks (e.g. their own catalog) -- omit entirely to keep
   * the edit icon off tables of other people's/aggregated tracks. */
  onEdit?: (item: TahtiPlayable) => void;
  /** Present only when the caller owns these items outright and deletion
   * needs no confirmation dialog of its own (e.g. the local library panel,
   * where "remove" just forgets a file reference) -- omit to keep the
   * delete icon off tables where removal isn't a thing (most callers). */
  onRemove?: (item: TahtiPlayable) => void;
  /** Turns on checkbox multi-select + a bulk-action toolbar (select-all,
   * "N selected", bulk queue/remove). "Add selected to queue" needs no
   * caller callback -- queueing is generic, handled here directly, same
   * as the existing addAllToQueue confirm flow -- but bulk remove only
   * appears when `onBulkRemove` is provided, same convention as `onRemove`. */
  selectable?: boolean;
  onBulkRemove?: (items: TahtiPlayable[]) => void;
  /** Secondary line under a row's title, e.g. who added it to a shared
   * playlist. Rows grow taller only when some item has one. */
  getAnnotation?: (item: TahtiPlayable) => ReactNode;
  /** Hide the Artist column (e.g. own channel where every row is the owner). */
  hideArtist?: boolean;
};

export function PlayableTrackTable({
  items,
  emptyMessage,
  playAll = true,
  filterable = true,
  addAllToQueue: showAddAllToQueue = true,
  quietHeader = false,
  compactActions = false,
  onEdit,
  onRemove,
  selectable = false,
  onBulkRemove,
  getAnnotation,
  hideArtist = false,
}: Props) {
  const { t } = useTranslation('web');
  const navigate = useNavigate();
  const play = usePlayerStore((s) => s.play);
  const enqueue = usePlayerStore((s) => s.enqueue);
  const removeFromQueue = usePlayerStore((s) => s.removeFromQueue);
  const queue = usePlayerStore((s) => s.queue);
  const currentId = usePlayerStore((s) => s.currentId);
  const playerStatus = usePlayerStore((s) => s.status);
  const setPlayerStatus = usePlayerStore((s) => s.setStatus);
  const { canLike, isLiked, toggleLike } = useTrackLikes();
  const [confirmAddAllOpen, setConfirmAddAllOpen] = useState(false);
  const rememberTrackDetail = useTrackDetailStore((s) => s.remember);

  if (items.length === 0) {
    return <PageEmpty title={emptyMessage ?? t('library.noTracksYet')} />;
  }

  // The artist has its own column, so a title that repeats it drops it.
  const tracks: Track[] = items.map((item) =>
    playableToTrack({
      ...item,
      title: titleWithoutArtist(item.title, item.artist),
    }),
  );
  // Keyed the same way `playableToTrack` sets `source.id` -- an embed
  // item's source.id is its `embedUri`, not `item.id` -- so lookups from
  // both a `Track` (via `resolve`) and a raw id string (bulk actions) hit
  // the same map instead of silently missing for embed-only tracks.
  const byId = new Map(items.map((i) => [i.embed?.embedUri ?? i.id, i]));

  const resolve = (track: Track): TahtiPlayable | null =>
    byId.get(track.source.id) ?? null;

  const annotations = getAnnotation
    ? new Map(items.map((i) => [i.embed?.embedUri ?? i.id, getAnnotation(i)]))
    : null;
  const hasAnnotations = annotations
    ? [...annotations.values()].some(Boolean)
    : false;

  const resolveSelection = (ids: string[]): TahtiPlayable[] =>
    ids
      .map((id) => byId.get(id))
      .filter((item): item is TahtiPlayable => item !== undefined);

  // The listener-facing track page (waveform, artwork, comments — see
  // TrackDetailView) is the default destination for both the title text
  // and the "Open track" action icon. Embed-only sources (hearthis.at,
  // etc.) have no internal detail page, so clicking the title falls back
  // to playing instead (matching TrackTable's own default when there's no
  // onOpenDetails handler at all).
  const openDetail = (track: Track) => {
    const item = resolve(track);
    if (!item) {
      return;
    }
    const soundId = soundIdFromPlayableId(track.source.id);
    if (soundId) {
      rememberTrackDetail(item);
      void navigate({ to: '/t/$id', params: { id: soundId } });
      return;
    }
    if (currentId === item.id) {
      setPlayerStatus(
        playerStatus === 'playing' || playerStatus === 'loading'
          ? 'paused'
          : 'playing',
      );
      return;
    }
    const rest = items.filter((i) => i.id !== item.id);
    play(item, { enqueueRest: rest });
  };

  const addAllToQueue = () => {
    const queuedIds = new Set(queue.map((queueItem) => queueItem.id));
    const newItems = items.filter((item) => !queuedIds.has(item.id));
    for (const item of newItems) {
      enqueue(item);
    }
    if (newItems.length === 0) {
      toast.info(i18n.t('web:toasts.allTracksAlreadyQueued'));
    } else {
      undoQueueAdd(
        newItems,
        removeFromQueue,
        t('playableTrackTableBatch35.addedCount', {
          count: newItems.length,
        }),
      );
    }
  };

  return (
    <>
      <PlayableTrackResolverContext.Provider value={resolve}>
        <div className="flex min-h-[240px] flex-col gap-3">
          <TrackTable
            tracks={tracks}
            labels={trackTableLabels}
            rowHeight={hasAnnotations ? ANNOTATED_ROW_HEIGHT : undefined}
            classes={
              quietHeader
                ? {
                    header: 'bg-foreground/10 text-inherit border-border/50',
                  }
                : undefined
            }
            features={{
              header: true,
              filterable,
              sortable: true,
              favorites: true,
              playAll,
              addAllToQueue: showAddAllToQueue,
              reorderable: false,
              contextMenu: true,
              selectable,
            }}
            display={{
              displayThumbnail: true,
              displayFavorite: true,
              displayArtist: !hideArtist,
              displayDuration: true,
              displayAlbum: items.some((i) =>
                Boolean(i.sourceProvider && i.sourceProvider !== 'tahti'),
              ),
              displayReleaseDate: items.some((i) => Boolean(i.releaseDate)),
              displayQueueControls: !compactActions,
              displayPosition: false,
              displayDeleteButton: Boolean(onRemove),
            }}
            actions={{
              onPlayNow: (track) => {
                const item = resolve(track);
                if (!item) {
                  return;
                }
                if (currentId === item.id) {
                  setPlayerStatus(
                    playerStatus === 'playing' || playerStatus === 'loading'
                      ? 'paused'
                      : 'playing',
                  );
                  return;
                }
                const rest = items.filter((i) => i.id !== item.id);
                play(item, { enqueueRest: rest });
              },
              onOpenDetails: openDetail,
              onOpenDetail: openDetail,
              onAddToQueue: (track) => {
                const item = resolve(track);
                if (item) {
                  if (queue.some((queueItem) => queueItem.id === item.id)) {
                    toast.info(
                      t('playableTrackTableBatch35.alreadyQueued', {
                        title: item.title,
                      }),
                    );
                    return;
                  }
                  enqueue(item);
                  undoQueueAdd(
                    [item],
                    removeFromQueue,
                    t('playableTrackTableBatch35.addedNamed', {
                      title: item.title,
                    }),
                  );
                }
              },
              onPlayAll: () => {
                const [head, ...rest] = items;
                if (head) {
                  play(head, { enqueueRest: rest });
                }
              },
              onAddAllToQueue: () => setConfirmAddAllOpen(true),
              onToggleFavorite: items.some(canLike)
                ? (track) => {
                    const item = resolve(track);
                    if (item) {
                      toggleLike(item);
                    }
                  }
                : undefined,
              onRemove: onRemove
                ? (track) => {
                    const item = resolve(track);
                    if (item) {
                      onRemove(item);
                    }
                  }
                : undefined,
              onEdit: onEdit
                ? (track) => {
                    const item = resolve(track);
                    if (item) {
                      onEdit(item);
                    }
                  }
                : undefined,
              onAddSelectedToQueue: (ids) => {
                const selected = resolveSelection(ids);
                const queuedIds = new Set(queue.map((q) => q.id));
                const newItems = selected.filter(
                  (item) => !queuedIds.has(item.id),
                );
                for (const item of newItems) {
                  enqueue(item);
                }
                if (newItems.length > 0) {
                  undoQueueAdd(
                    newItems,
                    removeFromQueue,
                    t('playableTrackTableBatch35.addedCount', {
                      count: newItems.length,
                    }),
                  );
                }
              },
              onRemoveSelected: onBulkRemove
                ? (ids) => onBulkRemove(resolveSelection(ids))
                : undefined,
            }}
            meta={{
              isTrackFavorite: (track) => {
                const item = resolve(track);
                return item ? isLiked(item) : false;
              },
              canFavoriteTrack: (track) => {
                const item = resolve(track);
                return item ? canLike(item) : false;
              },
              isCurrentTrack: (track) => track.source.id === currentId,
              isTrackPlaying: (track) =>
                track.source.id === currentId &&
                (playerStatus === 'playing' || playerStatus === 'loading'),
              isTrackQueued: (track) =>
                queue.some((queueItem) => queueItem.id === track.source.id),
              canEditTrack: onEdit ? () => true : undefined,
              // Embed-only sources (hearthis.at, etc.) have no internal detail
              // page to open, so the icon is hidden for them rather than
              // rendering a dead link.
              canOpenDetail: (track) =>
                Boolean(soundIdFromPlayableId(track.source.id)),
              getTrackAnnotation: annotations
                ? (track) => annotations.get(track.source.id)
                : undefined,
              ContextMenuWrapper: PlayableTrackContextMenu,
            }}
          />
        </div>
      </PlayableTrackResolverContext.Provider>
      <Dialog.Root
        isOpen={confirmAddAllOpen}
        onClose={() => setConfirmAddAllOpen(false)}
      >
        <Dialog.Title>
          {t('playableTrackTable.addTracksToQueue', { count: items.length })}
        </Dialog.Title>
        <Dialog.Description>
          {t('playableTrackTable.thisAddsEveryTrackIn')}
        </Dialog.Description>
        <Dialog.Actions>
          <Dialog.Close>{t('playableTrackTable.cancel')}</Dialog.Close>
          <Button
            onClick={() => {
              addAllToQueue();
              setConfirmAddAllOpen(false);
            }}
          >
            {t('playableTrackTable.addToQueue')}
          </Button>
        </Dialog.Actions>
      </Dialog.Root>
    </>
  );
}
