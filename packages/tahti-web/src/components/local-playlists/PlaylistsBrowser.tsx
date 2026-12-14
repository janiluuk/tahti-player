import {
  CopyIcon,
  DownloadIcon,
  PlayIcon,
  PlusIcon,
  ShuffleIcon,
  TrashIcon,
  UploadIcon,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { i18n, useTranslation } from '@tahti-player/i18n';
import {
  Button,
  EditIconButton,
  EmptyState,
  InlineLoader,
  Loader,
  Tooltip,
} from '@tahti-player/ui';

import type {
  NativeImportPreview,
  NativePlaylistSummary,
  TahtiNativeLibrary,
} from '../../lib/nativeLibrary';
import { toastWithUndo } from '../../lib/undoToast';
import { ConfirmDialog } from '../ConfirmDialog';
import { PageEmpty } from '../PageStates';
import { PlaylistExportDialog } from '../PlaylistExportDialog';
import { PlaylistImportDialog } from '../PlaylistImportDialog';
import { PlaylistNameDialog } from '../PlaylistNameDialog';
import { SmartPlaylists } from '../SmartPlaylists';
import { playPlaylist, summaryLine } from './shared';

type BrowserProps = {
  library: TahtiNativeLibrary;
  onOpen: (id: string) => void;
};

export function PlaylistsBrowser({ library, onOpen }: BrowserProps) {
  const { t } = useTranslation(['web', 'library']);
  const [playlists, setPlaylists] = useState<NativePlaylistSummary[] | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [renaming, setRenaming] = useState<NativePlaylistSummary | null>(null);
  const [deleting, setDeleting] = useState<NativePlaylistSummary | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [exporting, setExporting] = useState<NativePlaylistSummary | null>(
    null,
  );
  const [importPreview, setImportPreview] =
    useState<NativeImportPreview | null>(null);
  const [choosing, setChoosing] = useState(false);

  const startImport = async () => {
    setChoosing(true);
    try {
      setImportPreview(await library.playlists.importPreview());
    } catch (failure) {
      toast.error(
        failure instanceof Error
          ? failure.message
          : t('library:playlistsBrowserBatch30.couldNotReadFile'),
      );
    } finally {
      setChoosing(false);
    }
  };

  const load = useCallback(async () => {
    try {
      setPlaylists(await library.playlists.list());
      setError(null);
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : t('library:playlistsBrowserBatch30.couldNotLoad'),
      );
    }
  }, [library, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const run = async (
    id: string,
    action: () => Promise<void>,
    failure: string,
  ) => {
    setBusyId(id);
    try {
      await action();
      await load();
    } catch (caught) {
      toast.error(caught instanceof Error ? caught.message : failure);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <div className="flex items-center gap-2">
        <p className="text-foreground-secondary flex-1 text-xs">
          {t('library:localPlaylists.localPlaylistsLiveOnThis')}
        </p>
        <Button
          className="gap-1.5"
          size="sm"
          variant="text"
          disabled={choosing}
          onClick={() => void startImport()}
        >
          {choosing ? (
            <Loader size="inline" shape="circle" />
          ) : (
            <UploadIcon size={14} aria-hidden />
          )}
          {t('library:playlistsBrowserBatch30.import')}
        </Button>
        <Button
          className="gap-1.5"
          size="sm"
          variant="secondary"
          onClick={() => setCreating(true)}
        >
          <PlusIcon size={14} aria-hidden />
          {t('library:localPlaylists.newPlaylist')}
        </Button>
      </div>
      {error ? (
        <EmptyState
          size="sm"
          title={t('empties.playlistsUnavailable')}
          description={error}
          action={
            <Button variant="secondary" onClick={() => void load()}>
              {t('library:localPlaylists.retry')}
            </Button>
          }
          className="flex-1"
        />
      ) : playlists === null ? (
        <InlineLoader
          label={t('library:localPlaylists.loading')}
          className="flex-1 justify-center"
        />
      ) : playlists.length === 0 ? (
        <PageEmpty
          title={t('empties.noPlaylistsYet')}
          description={t('empties.createOneHereOrSelectTracks')}
          action={
            <Button variant="secondary" onClick={() => setCreating(true)}>
              {t('library:localPlaylists.newPlaylist')}
            </Button>
          }
          className="flex-1"
        />
      ) : (
        <ul
          className="tahti-hide-scrollbar flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto"
          aria-label={t('library:localPlaylists.playlists')}
        >
          {playlists.map((playlist) => (
            <li
              key={playlist.id}
              className="border-border flex items-center gap-1 rounded-md border pr-1"
            >
              <Button
                variant="text"
                className="h-auto min-w-0 flex-1 justify-start px-2 py-1.5 text-left"
                onClick={() => onOpen(playlist.id)}
              >
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-sm font-semibold">
                    {playlist.name}
                  </span>
                  <span className="text-foreground-secondary truncate text-xs font-normal">
                    {summaryLine(playlist)}
                  </span>
                </span>
              </Button>
              {busyId === playlist.id ? (
                <Loader
                  size="inline"
                  shape="circle"
                  className="mx-2"
                  label={t('library:localPlaylists.working')}
                />
              ) : (
                <>
                  <Tooltip content={t('tooltips.play')} side="top">
                    <Button
                      size="icon-sm"
                      variant="text"
                      aria-label={t('library:playlistsBrowserLabels.playName', {
                        name: playlist.name,
                      })}
                      disabled={playlist.trackCount === 0}
                      onClick={() =>
                        void run(
                          playlist.id,
                          () => playPlaylist(library, playlist.id),
                          t('library:playlistsBrowserBatch30.couldNotPlay'),
                        )
                      }
                    >
                      <PlayIcon size={14} aria-hidden />
                    </Button>
                  </Tooltip>
                  <Tooltip content={t('tooltips.shuffle')} side="top">
                    <Button
                      size="icon-sm"
                      variant="text"
                      aria-label={t(
                        'library:playlistsBrowserLabels.shuffleName',
                        {
                          name: playlist.name,
                        },
                      )}
                      disabled={playlist.trackCount === 0}
                      onClick={() =>
                        void run(
                          playlist.id,
                          () =>
                            playPlaylist(library, playlist.id, {
                              shuffle: true,
                            }),
                          t('library:playlistsBrowserBatch30.couldNotPlay'),
                        )
                      }
                    >
                      <ShuffleIcon size={14} aria-hidden />
                    </Button>
                  </Tooltip>
                  <Tooltip content={t('tooltips.duplicate')} side="top">
                    <Button
                      size="icon-sm"
                      variant="text"
                      aria-label={t(
                        'library:playlistsBrowserLabels.duplicateName',
                        {
                          name: playlist.name,
                        },
                      )}
                      onClick={() =>
                        void run(
                          playlist.id,
                          async () => {
                            const copy = await library.playlists.duplicate(
                              playlist.id,
                            );
                            toastWithUndo(
                              t(
                                'library:playlistsBrowserBatch30.createdNamed',
                                {
                                  name: copy.name,
                                },
                              ),
                              {
                                undo: async () => {
                                  await library.playlists.delete(copy.id);
                                  return { ok: true as const };
                                },
                                undoneMessage: t('toasts.removedNamedQuotes', {
                                  name: copy.name,
                                }),
                                onUndone: () => {
                                  void load();
                                },
                              },
                            );
                          },
                          t(
                            'library:playlistsBrowserBatch30.couldNotDuplicate',
                          ),
                        )
                      }
                    >
                      <CopyIcon size={14} aria-hidden />
                    </Button>
                  </Tooltip>
                  <Tooltip content={t('tooltips.exportAsM3u8')} side="top">
                    <Button
                      size="icon-sm"
                      variant="text"
                      aria-label={t(
                        'library:playlistsBrowserLabels.exportName',
                        {
                          name: playlist.name,
                        },
                      )}
                      onClick={() => setExporting(playlist)}
                    >
                      <DownloadIcon size={14} aria-hidden />
                    </Button>
                  </Tooltip>
                  <EditIconButton
                    variant="text"
                    label={t('library:playlistsBrowserLabels.renameName', {
                      name: playlist.name,
                    })}
                    onClick={() => setRenaming(playlist)}
                  />
                  <Tooltip content={t('tooltips.delete')} side="top">
                    <Button
                      size="icon-sm"
                      variant="text"
                      intent="danger"
                      aria-label={t(
                        'library:playlistsBrowserLabels.deleteName',
                        {
                          name: playlist.name,
                        },
                      )}
                      onClick={() => setDeleting(playlist)}
                    >
                      <TrashIcon size={14} aria-hidden />
                    </Button>
                  </Tooltip>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      <PlaylistExportDialog
        playlist={exporting}
        library={library}
        onClose={() => setExporting(null)}
      />
      <PlaylistImportDialog
        initial={importPreview}
        library={library}
        onClose={() => setImportPreview(null)}
        onImported={(playlist) => {
          void load();
          onOpen(playlist.id);
        }}
      />
      <SmartPlaylists library={library} onPlaylistCreated={() => void load()} />
      <PlaylistNameDialog
        isOpen={creating}
        title={t('library:localPlaylists.newPlaylist')}
        confirmLabel={t('library:localPlaylists.create')}
        onClose={() => setCreating(false)}
        onSubmit={async (name) => {
          const created = await library.playlists.create(name);
          toastWithUndo(
            t('library:playlistsBrowserBatch30.createdNamed', {
              name: created.name,
            }),
            {
              undo: async () => {
                await library.playlists.delete(created.id);
                return { ok: true as const };
              },
              undoneMessage: t('toasts.removedNamedQuotes', {
                name: created.name,
              }),
              onUndone: () => {
                void load();
              },
            },
          );
          await load();
        }}
      />
      <PlaylistNameDialog
        isOpen={renaming !== null}
        title={t('library:localPlaylists.renamePlaylist')}
        confirmLabel={t('library:localPlaylists.rename')}
        initialName={renaming?.name}
        onClose={() => setRenaming(null)}
        onSubmit={async (name) => {
          if (!renaming) {
            return;
          }
          await library.playlists.rename(renaming.id, name);
          toast.success(i18n.t('web:toasts.renamedToNamedQuotes', { name }));
          await load();
        }}
      />
      <ConfirmDialog
        destructive
        isOpen={deleting !== null}
        title={t('library:localPlaylists.deleteThisPlaylist')}
        description={t('library:playlistsBrowserBatch30.deleteDescription', {
          name: deleting?.name ?? '',
          count: deleting?.trackCount ?? 0,
        })}
        confirmLabel={t('library:localPlaylists.delete')}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          const target = deleting;
          setDeleting(null);
          if (target) {
            void run(
              target.id,
              async () => {
                await library.playlists.delete(target.id);
                toast.success(
                  i18n.t('web:toasts.deletedNamedQuotes', {
                    name: target.name,
                  }),
                );
              },
              t('library:playlistsBrowserBatch30.couldNotDelete'),
            );
          }
        }}
      />
    </div>
  );
}
