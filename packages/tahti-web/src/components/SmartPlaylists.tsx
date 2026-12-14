import {
  CopyIcon,
  PlayIcon,
  PlusIcon,
  ShuffleIcon,
  SparklesIcon,
  TrashIcon,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { i18n, useTranslation } from '@tahti-player/i18n';
import { Button, EditIconButton, Loader, Tooltip } from '@tahti-player/ui';

import { dateLocaleTag } from '../lib/locale';
import type {
  NativeSmartDefinition,
  NativeSmartPlaylist,
  TahtiNativeLibrary,
} from '../lib/nativeLibrary';
import { preparePlayables, shuffled } from '../lib/nativePlayback';
import { toastWithUndo } from '../lib/undoToast';
import { usePlayerStore } from '../stores/playerStore';
import { ConfirmDialog } from './ConfirmDialog';
import { PageError } from './PageStates';
import { PlaylistNameDialog } from './PlaylistNameDialog';
import { SmartPlaylistDialog } from './SmartPlaylistDialog';
import { describeRules, EMPTY_SMART } from './smartPlaylistRules';
import { useLibraryChangeTick } from './useLibraryChangeTick';

type Props = {
  library: TahtiNativeLibrary;
  /** Called after a snapshot created an ordinary playlist. */
  onPlaylistCreated: () => void;
};

function definitionOf(list: NativeSmartPlaylist): NativeSmartDefinition {
  return {
    name: list.name,
    matchAll: list.matchAll,
    rules: list.rules,
    sort: list.sort,
    descending: list.descending,
    limit: list.limit,
  };
}

async function playSmart(
  library: TahtiNativeLibrary,
  id: string,
  shuffle: boolean,
) {
  const ids = await library.analysis.smart.trackIds(id);
  if (ids.length === 0) {
    toast.error(i18n.t('web:toasts.noSmartPlaylistMatches'));
    return;
  }
  const playables = await preparePlayables(
    library,
    shuffle ? shuffled(ids) : ids,
  );
  const [head, ...rest] = playables;
  if (!head) {
    toast.error(i18n.t('web:toasts.noMatchingTracksPlayable'));
    return;
  }
  usePlayerStore.getState().play(head, { enqueueRest: rest });
}

/** Smart playlists: saved rule sets; counts follow library changes as they happen. */
export function SmartPlaylists({ library, onPlaylistCreated }: Props) {
  const { t } = useTranslation(['web', 'library']);
  const [lists, setLists] = useState<NativeSmartPlaylist[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [editing, setEditing] = useState<{
    id: string | null;
    definition: NativeSmartDefinition;
  } | null>(null);
  const [deleting, setDeleting] = useState<NativeSmartPlaylist | null>(null);
  const [snapshotOf, setSnapshotOf] = useState<NativeSmartPlaylist | null>(
    null,
  );
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const next = await library.analysis.smart.list();
      setLoadError(null);
      setLists(next);
      const entries = await Promise.all(
        next.map(async (list) => {
          try {
            const page = await library.analysis.smart.evaluate(
              list.id,
              null,
              0,
            );
            return [list.id, page.total] as const;
          } catch {
            return [list.id, -1] as const;
          }
        }),
      );
      setCounts(Object.fromEntries(entries));
    } catch (failure) {
      setLists([]);
      setLoadError(
        failure instanceof Error
          ? failure.message
          : i18n.t('web:batch51.couldNotLoadSmartPlaylists'),
      );
    }
  }, [library]);

  const changeTick = useLibraryChangeTick(library);

  useEffect(() => {
    void load();
  }, [load, changeTick]);

  const run = async (
    id: string,
    action: () => Promise<void>,
    fallback: string,
  ) => {
    setBusyId(id);
    try {
      await action();
    } catch (failure) {
      toast.error(failure instanceof Error ? failure.message : fallback);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section
      className="flex flex-col gap-1"
      aria-label={t('library:smartPlaylists.smartPlaylists')}
    >
      <div className="flex items-center gap-1">
        <h3 className="flex-1 text-xs font-semibold">
          {t('library:smartPlaylists.smartPlaylists')}
        </h3>
        <Button
          className="gap-1.5"
          size="sm"
          variant="text"
          onClick={() => setEditing({ id: null, definition: EMPTY_SMART })}
        >
          <PlusIcon size={14} aria-hidden />
          {t('library:smartPlaylists.newSmartPlaylist')}
        </Button>
      </div>
      {lists === null ? null : loadError && lists.length === 0 ? (
        <PageError
          title={t('loadErrors.couldNotLoadYourSmartPlaylists')}
          description={loadError}
          onRetry={() => void load()}
        />
      ) : lists.length === 0 ? (
        <p className="text-foreground-secondary text-xs">
          {t('library:smartPlaylistsBatch35.emptyHint')}
        </p>
      ) : (
        <ul className="flex flex-col gap-1">
          {lists.map((list) => (
            <li
              key={list.id}
              className="border-border flex items-center gap-1 rounded-md border py-1 pr-1 pl-2"
            >
              <SparklesIcon size={14} className="opacity-60" aria-hidden />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-semibold">
                  {list.name}
                </span>
                <span className="text-foreground-secondary truncate text-xs">
                  {counts[list.id] === undefined
                    ? '…'
                    : counts[list.id]! < 0
                      ? t('library:smartPlaylistsBatch35.rulesNeedAttention')
                      : t('library:smartPlaylistsBatch35.tracksNow', {
                          count: counts[list.id],
                          countLabel:
                            counts[list.id]!.toLocaleString(dateLocaleTag()),
                        })}{' '}
                  · {describeRules(list)}
                </span>
              </span>
              {busyId === list.id ? (
                <Loader
                  size="inline"
                  shape="circle"
                  className="mx-2"
                  label={t('library:smartPlaylists.working')}
                />
              ) : (
                <>
                  <Tooltip
                    content={t('library:smartPlaylists.play')}
                    side="top"
                  >
                    <Button
                      size="icon-sm"
                      variant="text"
                      aria-label={t('library:smartPlaylistsLabels.playName', {
                        name: list.name,
                      })}
                      onClick={() =>
                        void run(
                          list.id,
                          () => playSmart(library, list.id, false),
                          i18n.t('web:batch51.couldNotPlay'),
                        )
                      }
                    >
                      <PlayIcon size={14} aria-hidden />
                    </Button>
                  </Tooltip>
                  <Tooltip
                    content={t('library:smartPlaylists.shuffle')}
                    side="top"
                  >
                    <Button
                      size="icon-sm"
                      variant="text"
                      aria-label={t(
                        'library:smartPlaylistsLabels.shuffleName',
                        {
                          name: list.name,
                        },
                      )}
                      onClick={() =>
                        void run(
                          list.id,
                          () => playSmart(library, list.id, true),
                          i18n.t('web:batch51.couldNotPlay'),
                        )
                      }
                    >
                      <ShuffleIcon size={14} aria-hidden />
                    </Button>
                  </Tooltip>
                  <Tooltip
                    content={t('library:smartPlaylists.saveAFixedCopyAs')}
                    side="top"
                  >
                    <Button
                      size="icon-sm"
                      variant="text"
                      aria-label={t(
                        'library:smartPlaylistsLabels.saveAFixedCopyOf',
                        {
                          name: list.name,
                        },
                      )}
                      onClick={() => setSnapshotOf(list)}
                    >
                      <CopyIcon size={14} aria-hidden />
                    </Button>
                  </Tooltip>
                  <EditIconButton
                    variant="text"
                    label={t('library:smartPlaylistsLabels.editName', {
                      name: list.name,
                    })}
                    onClick={() =>
                      setEditing({
                        id: list.id,
                        definition: definitionOf(list),
                      })
                    }
                  />
                  <Tooltip
                    content={t('library:smartPlaylists.delete')}
                    side="top"
                  >
                    <Button
                      size="icon-sm"
                      variant="text"
                      intent="danger"
                      aria-label={t('library:smartPlaylistsLabels.deleteName', {
                        name: list.name,
                      })}
                      onClick={() => setDeleting(list)}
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
      <SmartPlaylistDialog
        library={library}
        editing={editing}
        onClose={() => setEditing(null)}
        onSaved={() => void load()}
      />
      <PlaylistNameDialog
        isOpen={snapshotOf !== null}
        title={t('library:smartPlaylists.saveAFixedCopyDoes')}
        confirmLabel={t('library:smartPlaylists.saveCopy')}
        initialName={
          snapshotOf
            ? t('library:smartPlaylistsBatch35.snapshotName', {
                name: snapshotOf.name,
              })
            : ''
        }
        onClose={() => setSnapshotOf(null)}
        onSubmit={async (name) => {
          if (!snapshotOf) {
            return;
          }
          const playlist = await library.analysis.smart.snapshot(
            snapshotOf.id,
            name,
          );
          toastWithUndo(
            t('library:playlistsBrowserBatch30.createdNamed', {
              name: playlist.name,
            }),
            {
              undo: async () => {
                await library.analysis.smart.remove(playlist.id);
                return { ok: true };
              },
              undoneMessage: t('toasts.deletedNamedQuotes', {
                name: playlist.name,
              }),
              onUndone: () => {
                onPlaylistCreated();
                void load();
              },
            },
          );
          onPlaylistCreated();
        }}
      />
      <ConfirmDialog
        destructive
        isOpen={deleting !== null}
        title={t('library:smartPlaylists.deleteThisSmartPlaylist')}
        description={t('library:smartPlaylistsBatch35.deleteDescription', {
          name: deleting?.name ?? '',
        })}
        confirmLabel={t('library:smartPlaylists.delete')}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          const target = deleting;
          setDeleting(null);
          if (target) {
            void run(
              target.id,
              async () => {
                await library.analysis.smart.remove(target.id);
                toast.success(
                  i18n.t('web:toasts.deletedNamedQuotes', {
                    name: target.name,
                  }),
                );
                await load();
              },
              i18n.t('web:batch51.couldNotDelete'),
            );
          }
        }}
      />
    </section>
  );
}
