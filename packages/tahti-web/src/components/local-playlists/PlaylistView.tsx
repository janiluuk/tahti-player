import {
  ArrowLeftIcon,
  DownloadIcon,
  LinkIcon,
  ListPlusIcon,
  PlayIcon,
  ShuffleIcon,
  TrashIcon,
  Undo2Icon,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { toast } from 'sonner';

import { i18n, useTranslation } from '@tahti-player/i18n';
import {
  Button,
  CatalogTable,
  EditIconButton,
  EmptyState,
  Tooltip,
} from '@tahti-player/ui';

import { usePersistedCatalogTable } from '../../hooks/usePersistedCatalogTable';
import type {
  NativePlaylistEntry,
  NativePlaylistSummary,
  NativeRawPlaylistEntry,
  TahtiNativeLibrary,
} from '../../lib/nativeLibrary';
import { preparePlayables } from '../../lib/nativePlayback';
import { usePlayerStore } from '../../stores/playerStore';
import { ConfirmDialog } from '../ConfirmDialog';
import { PageEmpty } from '../PageStates';
import { PlaylistExportDialog } from '../PlaylistExportDialog';
import { PlaylistNameDialog } from '../PlaylistNameDialog';
import { playlistColumns, playPlaylist, summaryLine } from './shared';

const MAX_UNDO = 20;

type UndoStep = { label: string; run: () => Promise<void> };

type ViewProps = {
  library: TahtiNativeLibrary;
  id: string;
  onBack: () => void;
  onBrowseTracks?: () => void;
};

/** One playlist: entries in order, reorder, multi-remove with undo, play/shuffle. */
export function PlaylistView({
  library,
  id,
  onBack,
  onBrowseTracks,
}: ViewProps) {
  const { t } = useTranslation(['web', 'library']);
  const columns = useMemo(() => playlistColumns(t), [t]);
  const table = usePersistedCatalogTable('tahti-local-playlist-table', columns);
  const [summary, setSummary] = useState<NativePlaylistSummary | null>(null);
  const [entries, setEntries] = useState<NativePlaylistEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [undoDepth, setUndoDepth] = useState(0);
  const [renaming, setRenaming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [exporting, setExporting] = useState(false);
  const undoStack = useRef<UndoStep[]>([]);
  const requestRef = useRef(0);

  const load = useCallback(async () => {
    const request = ++requestRef.current;
    setLoading(true);
    try {
      const [list, page] = await Promise.all([
        library.playlists.list(),
        library.playlists.entries(id, 0),
      ]);
      if (request !== requestRef.current) {
        return;
      }
      const current = list.find((playlist) => playlist.id === id) ?? null;
      if (!current) {
        setError(t('library:playlistViewBatch31.noLongerExists'));
        return;
      }
      setSummary(current);
      setEntries(page.entries);
      setTotal(page.total);
      setError(null);
    } catch (failure) {
      if (request === requestRef.current) {
        setError(
          failure instanceof Error
            ? failure.message
            : t('library:playlistViewBatch31.couldNotLoad'),
        );
      }
    } finally {
      if (request === requestRef.current) {
        setLoading(false);
      }
    }
  }, [library, id]);

  useEffect(() => {
    undoStack.current = [];
    setUndoDepth(0);
    setSelectedIds(new Set());
    void load();
  }, [load]);

  const loadMore = async () => {
    if (loading || entries.length >= total) {
      return;
    }
    const request = ++requestRef.current;
    setLoading(true);
    try {
      const page = await library.playlists.entries(id, entries.length);
      if (request !== requestRef.current) {
        return;
      }
      setEntries((current) => [...current, ...page.entries]);
      setTotal(page.entries.length === 0 ? entries.length : page.total);
    } catch (failure) {
      toast.error(
        failure instanceof Error
          ? failure.message
          : t('library:localPlaylistViewLeftovers.couldNotLoadMore'),
      );
    } finally {
      if (request === requestRef.current) {
        setLoading(false);
      }
    }
  };

  const pushUndo = (step: UndoStep) => {
    undoStack.current = [...undoStack.current, step].slice(-MAX_UNDO);
    setUndoDepth(undoStack.current.length);
  };

  const undo = async () => {
    const step = undoStack.current.at(-1);
    if (!step || busy) {
      return;
    }
    undoStack.current = undoStack.current.slice(0, -1);
    setUndoDepth(undoStack.current.length);
    setBusy(true);
    try {
      await step.run();
      toast.success(i18n.t('web:toasts.undidStep', { label: step.label }));
      await load();
    } catch (failure) {
      toast.error(
        failure instanceof Error
          ? failure.message
          : t('library:localPlaylistViewLeftovers.couldNotUndo'),
      );
    } finally {
      setBusy(false);
    }
  };

  const withUndoToast = (label: string) =>
    toast.success(label, {
      action: {
        label: t('library:playlistViewFields.undo'),
        onClick: () => void undo(),
      },
    });

  const moveRows = async (rowIds: string[], toIndex: number) => {
    setBusy(true);
    try {
      const before = await library.playlists.entryIds(id);
      await library.playlists.moveEntries(id, rowIds, toIndex);
      pushUndo({
        label: t('library:playlistViewBatch31.undoMove', {
          count: rowIds.length,
        }),
        run: () => library.playlists.setOrder(id, before),
      });
      await load();
    } catch (failure) {
      toast.error(
        failure instanceof Error
          ? failure.message
          : t('library:localPlaylistViewLeftovers.couldNotMove'),
      );
    } finally {
      setBusy(false);
    }
  };

  const removeRows = async (rowIds: string[]) => {
    setBusy(true);
    try {
      const before = await library.playlists.entryIds(id);
      const removed: NativeRawPlaylistEntry[] =
        await library.playlists.removeEntries(id, rowIds);
      pushUndo({
        label: t('library:playlistViewBatch31.undoRemoval', {
          count: removed.length,
        }),
        run: () => library.playlists.restoreEntries(id, removed, before),
      });
      setSelectedIds(new Set());
      withUndoToast(
        t('library:playlistViewBatch31.removedEntries', {
          count: removed.length,
        }),
      );
      await load();
    } catch (failure) {
      toast.error(
        failure instanceof Error
          ? failure.message
          : t('library:localPlaylistViewLeftovers.couldNotRemove'),
      );
    } finally {
      setBusy(false);
    }
  };

  const play = async (options: {
    shuffle?: boolean;
    fromEntryIndex?: number;
  }) => {
    setBusy(true);
    try {
      const linkedBefore =
        options.fromEntryIndex === undefined
          ? 0
          : entries
              .slice(0, options.fromEntryIndex)
              .filter((entry) => entry.track).length;
      await playPlaylist(library, id, {
        shuffle: options.shuffle,
        startAtLinked: linkedBefore,
      });
    } catch (failure) {
      toast.error(
        failure instanceof Error
          ? failure.message
          : t('library:localPlaylistViewLeftovers.couldNotPlay'),
      );
    } finally {
      setBusy(false);
    }
  };

  const locateEntry = async (entry: NativePlaylistEntry) => {
    setBusy(true);
    try {
      if (await library.playlists.relinkEntry(id, entry.entryId)) {
        toast.success(
          i18n.t('web:toasts.linkedEntryToFile', { title: entry.title }),
        );
        await load();
      }
    } catch (failure) {
      toast.error(
        failure instanceof Error
          ? failure.message
          : t('library:localPlaylistViewLeftovers.couldNotLinkFile'),
      );
    } finally {
      setBusy(false);
    }
  };

  const queueSelected = async () => {
    const wanted = entries
      .filter((entry) => selectedIds.has(entry.entryId) && entry.track)
      .map((entry) => (entry.track as NonNullable<typeof entry.track>).id);
    if (!wanted.length) {
      toast.error(i18n.t('web:toasts.noneSelectedEntriesPlayable'));
      return;
    }
    const playables = await preparePlayables(library, wanted);
    usePlayerStore.getState().enqueueMany(playables);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (
      (event.ctrlKey || event.metaKey) &&
      !event.shiftKey &&
      event.key.toLowerCase() === 'z'
    ) {
      event.preventDefault();
      void undo();
    } else if (event.key === 'Delete' && selectedIds.size > 0) {
      event.preventDefault();
      void removeRows([...selectedIds]);
    }
  };

  if (error && !summary) {
    return (
      <EmptyState
        size="sm"
        title={t('empties.playlistUnavailable')}
        description={error}
        action={
          <Button variant="secondary" onClick={onBack}>
            {t('library:playlistView.backToPlaylists')}
          </Button>
        }
        className="flex-1"
      />
    );
  }

  return (
    // The wrapper only forwards shortcuts from the focused table inside it.
    <div
      className="flex min-h-0 flex-1 flex-col gap-2"
      onKeyDown={onKeyDown}
      data-testid="playlist-view"
    >
      <div className="flex flex-wrap items-center gap-1">
        <Button className="gap-1.5" size="sm" variant="text" onClick={onBack}>
          <ArrowLeftIcon size={14} aria-hidden />
          {t('library:playlistView.playlists')}
        </Button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{summary?.name}</p>
          <p className="text-foreground-secondary truncate text-xs">
            {summary ? summaryLine(summary) : t('loading.loading')}
          </p>
        </div>
        <Button
          className="gap-1.5"
          size="sm"
          variant="secondary"
          disabled={busy || !summary?.trackCount}
          onClick={() => void play({})}
        >
          <PlayIcon size={14} aria-hidden />
          {t('library:playlistView.play')}
        </Button>
        <Button
          className="gap-1.5"
          size="sm"
          variant="text"
          disabled={busy || !summary?.trackCount}
          onClick={() => void play({ shuffle: true })}
        >
          <ShuffleIcon size={14} aria-hidden />
          {t('library:playlistView.shuffle')}
        </Button>
        <Tooltip content={t('tooltips.undoCtrlZ')} side="top">
          <Button
            size="icon-sm"
            variant="text"
            aria-label={t('library:playlistView.undo')}
            disabled={busy || undoDepth === 0}
            onClick={() => void undo()}
          >
            <Undo2Icon size={14} aria-hidden />
          </Button>
        </Tooltip>
        <Tooltip content={t('tooltips.exportAsM3u8')} side="top">
          <Button
            size="icon-sm"
            variant="text"
            aria-label={t('library:playlistView.exportPlaylist')}
            onClick={() => setExporting(true)}
          >
            <DownloadIcon size={14} aria-hidden />
          </Button>
        </Tooltip>
        <EditIconButton
          variant="text"
          label={t('library:playlistView.renamePlaylist')}
          onClick={() => setRenaming(true)}
        />
        <Tooltip content={t('tooltips.deletePlaylist')} side="top">
          <Button
            size="icon-sm"
            variant="text"
            intent="danger"
            aria-label={t('library:playlistView.deletePlaylist')}
            onClick={() => setDeleting(true)}
          >
            <TrashIcon size={14} aria-hidden />
          </Button>
        </Tooltip>
      </div>
      {entries.length === 0 && !loading ? (
        <PageEmpty
          title={t('empties.thisPlaylistIsEmpty')}
          description={t('empties.selectTracksInTracksAndChoose')}
          action={
            onBrowseTracks ? (
              <Button size="sm" variant="secondary" onClick={onBrowseTracks}>
                <ListPlusIcon size={16} aria-hidden />
                {t('emptyActions.browseTracks')}
              </Button>
            ) : undefined
          }
          className="flex-1"
        />
      ) : (
        <CatalogTable
          columns={columns}
          view={table.view}
          onViewChange={table.setView}
          layouts={table.layouts}
          rows={entries}
          total={total}
          itemNoun={t('library:playlistViewBatch31.entriesNoun')}
          getRowId={(entry) => entry.entryId}
          getRowLabel={(entry) => entry.title}
          sort={null}
          onSortChange={() => undefined}
          onLoadMore={() => void loadMore()}
          loading={loading || busy}
          selectedIds={selectedIds}
          onSelectedIdsChange={setSelectedIds}
          isRowMuted={(entry) => entry.unavailable}
          onMoveRows={(rowIds, toIndex) => void moveRows(rowIds, toIndex)}
          onActivateRow={(entry) => {
            if (!entry.unavailable) {
              void play({ fromEntryIndex: entries.indexOf(entry) });
            }
          }}
          toolbar={
            selectedIds.size ? (
              <>
                <Button
                  size="sm"
                  variant="text"
                  onClick={() => void queueSelected()}
                >
                  {t('library:playlistView.addToQueue')}
                </Button>
                <Button
                  className="gap-1.5"
                  size="sm"
                  variant="text"
                  intent="danger"
                  disabled={busy}
                  onClick={() => void removeRows([...selectedIds])}
                >
                  <TrashIcon size={14} aria-hidden />
                  {t('library:playlistView.remove')}
                </Button>
              </>
            ) : null
          }
          renderActions={(entry) => (
            <>
              {entry.unavailable ? (
                <Tooltip content={t('tooltips.locateTheFile')} side="top">
                  <Button
                    size="icon-sm"
                    variant="text"
                    aria-label={t('library:playlistViewLabels.locateTitle', {
                      title: entry.title,
                    })}
                    onClick={() => void locateEntry(entry)}
                  >
                    <LinkIcon size={14} aria-hidden />
                  </Button>
                </Tooltip>
              ) : null}
              <Tooltip content={t('tooltips.playFromHere')} side="top">
                <Button
                  size="icon-sm"
                  variant="text"
                  aria-label={t(
                    'library:playlistViewLabels.playTitleFromHere',
                    {
                      title: entry.title,
                    },
                  )}
                  disabled={entry.unavailable}
                  onClick={() =>
                    void play({ fromEntryIndex: entries.indexOf(entry) })
                  }
                >
                  <PlayIcon size={14} aria-hidden />
                </Button>
              </Tooltip>
              <Tooltip content={t('tooltips.removeFromPlaylist')} side="top">
                <Button
                  size="icon-sm"
                  variant="text"
                  intent="danger"
                  aria-label={t(
                    'library:playlistViewLabels.removeTitleFromPlaylist',
                    {
                      title: entry.title,
                    },
                  )}
                  onClick={() => void removeRows([entry.entryId])}
                >
                  <TrashIcon size={14} aria-hidden />
                </Button>
              </Tooltip>
            </>
          )}
        />
      )}
      <PlaylistExportDialog
        playlist={exporting ? summary : null}
        library={library}
        onClose={() => setExporting(false)}
      />
      <PlaylistNameDialog
        isOpen={renaming}
        title={t('library:playlistView.renamePlaylist')}
        confirmLabel={t('library:playlistView.rename')}
        initialName={summary?.name}
        onClose={() => setRenaming(false)}
        onSubmit={async (name) => {
          await library.playlists.rename(id, name);
          toast.success(i18n.t('web:toasts.renamedToNamedQuotes', { name }));
          await load();
        }}
      />
      <ConfirmDialog
        destructive
        isOpen={deleting}
        title={t('library:playlistView.deleteThisPlaylist')}
        description={t('library:playlistViewBatch31.deleteDescription', {
          name: summary?.name ?? '',
          count: summary?.trackCount ?? 0,
        })}
        confirmLabel={t('library:playlistView.delete')}
        onCancel={() => setDeleting(false)}
        onConfirm={() => {
          setDeleting(false);
          void library.playlists
            .delete(id)
            .then(() => {
              toast.success(
                i18n.t('web:toasts.deletedNamedQuotes', {
                  name:
                    summary?.name ??
                    t('library:playlistViewBatch31.fallbackName'),
                }),
              );
              onBack();
            })
            .catch((failure: unknown) =>
              toast.error(
                failure instanceof Error
                  ? failure.message
                  : t('library:playlistViewBatch31.couldNotDelete'),
              ),
            );
        }}
      />
    </div>
  );
}
