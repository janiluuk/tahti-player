import { PlayIcon, Share2Icon, Trash2Icon, XIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { i18n, useTranslation, type TFunction } from '@tahti-player/i18n';
import { Button, FilePicker, Input, Select, Tooltip } from '@tahti-player/ui';

import {
  createStashShare,
  deleteStashFile,
  fetchStashDownload,
  fetchStashFiles,
  revokeStashShare,
  uploadStashFile,
  type StashFile,
} from '../api/sources';
import {
  fetchStudioCollections,
  fetchStudioSounds,
  patchStudioCollection,
  patchStudioSound,
} from '../api/studio';
import type { StudioCollection, StudioSound } from '../api/studio-types';
import { toastWithUndo } from '../lib/undoToast';
import { apiResult, useSnapshotFetch } from '../lib/useSnapshotFetch';
import { useAuthStore } from '../stores/authStore';
import { usePlayerStore } from '../stores/playerStore';
import { ConfirmDialog } from './ConfirmDialog';
import { formatFileSize, LibraryMetaPills } from './library/LibraryMetaPills';
import {
  PageEmpty,
  PageError,
  PageErrorBanner,
  PageLoading,
} from './PageStates';
import { StudioPanel } from './StudioPanel';

const NO_FILES: StashFile[] = [];

const EXPIRY_OPTIONS = [1, 3, 7, 30, 0] as const;
const MILLISECONDS_PER_DAY = 86_400_000;

const formatExpiry = (expiresAt: string | null, t: TFunction<'web'>) => {
  if (!expiresAt) {
    return t('stashFilesPanelBatch30.permanent');
  }
  const remainingDays = Math.max(
    0,
    Math.ceil(
      (new Date(expiresAt).getTime() - Date.now()) / MILLISECONDS_PER_DAY,
    ),
  );
  if (remainingDays === 0) {
    return t('stashFilesPanelBatch30.expired');
  }
  return t('stashFilesPanelBatch30.daysLeft', { count: remainingDays });
};

export const StashFilesPanel = ({
  filesOnly = false,
}: {
  /** Listener Library Stash: upload/share files only, no catalog move. */
  filesOnly?: boolean;
} = {}) => {
  const { t } = useTranslation(['web', 'studio']);
  const play = usePlayerStore((state) => state.play);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [sharingFileId, setSharingFileId] = useState<string | null>(null);
  const [granteeUsername, setGranteeUsername] = useState('');
  const [permission, setPermission] = useState<'READ' | 'DOWNLOAD'>('DOWNLOAD');
  const [expiryDays, setExpiryDays] = useState(7);
  const [soundItems, setSoundItems] = useState<StudioSound[]>([]);
  const [collections, setCollections] = useState<StudioCollection[]>([]);
  const [pendingDelete, setPendingDelete] = useState<StashFile | null>(null);
  const [moveListsError, setMoveListsError] = useState<string | null>(null);
  const [moveListsAttempt, setMoveListsAttempt] = useState(0);

  const viewerId = useAuthStore((state) => state.user?.id ?? '');
  const {
    data: savedFiles,
    loading: filesLoading,
    error: filesError,
    retry: reload,
    mutate: mutateFiles,
  } = useSnapshotFetch<StashFile[]>(`stash-files:${viewerId}`, async () =>
    apiResult(await fetchStashFiles()),
  );
  const files = savedFiles ?? NO_FILES;

  useEffect(() => {
    if (filesOnly) {
      return;
    }
    let cancelled = false;
    void Promise.all([fetchStudioSounds(), fetchStudioCollections()]).then(
      ([soundResult, collectionResult]) => {
        if (cancelled) {
          return;
        }
        setSoundItems(soundResult.data);
        setCollections(collectionResult.data);
        const failed = [soundResult.meta, collectionResult.meta].find(
          (meta) => meta.source === 'api' && meta.reason,
        );
        setMoveListsError(failed?.reason ?? null);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [filesOnly, moveListsAttempt]);

  const moveTrackToStash = async (item: StudioSound) => {
    setBusy(true);
    const result = await patchStudioSound(item.id, { isPublic: false });
    setBusy(false);
    if (!result.ok) {
      setMessage(result.error);
      return;
    }
    setSoundItems((current) =>
      current.filter((candidate) => candidate.id !== item.id),
    );
    setMessage(t('stashFilesPanelBatch30.movedToStash', { name: item.title }));
  };

  const moveCollectionToStash = async (collection: StudioCollection) => {
    setBusy(true);
    const result = await patchStudioCollection(collection.slug, {
      visibility: 'PRIVATE',
      isPublic: false,
    });
    setBusy(false);
    if (!result.ok) {
      setMessage(result.error);
      return;
    }
    setCollections((current) =>
      current.filter((candidate) => candidate.slug !== collection.slug),
    );
    setMessage(
      t('stashFilesPanelBatch30.movedToStash', { name: collection.name }),
    );
  };

  const createShare = async (file: StashFile) => {
    setBusy(true);
    setMessage(null);
    const username = granteeUsername.trim().replace(/^@/, '');
    const result = await createStashShare(file.id, {
      permission,
      ...(username ? { granteeUsername: username } : {}),
      ...(expiryDays > 0 ? { expiresInDays: expiryDays } : {}),
    });
    setBusy(false);
    if (!result.ok) {
      setMessage(result.error);
      toast.error(result.error);
      return;
    }
    setSharingFileId(null);
    setGranteeUsername('');
    const okMessage = username
      ? t('stashFilesPanelBatch30.sharedWith', {
          filename: file.filename,
          username,
        })
      : t('stashFilesPanelBatch30.createdAccess', { filename: file.filename });
    setMessage(okMessage);
    const created = result.data;
    toastWithUndo(okMessage, {
      undo: () => revokeStashShare(created.id),
      undoneMessage: t('stashFilesPanelBatch30.shareAccessRemoved'),
      onUndone: () => {
        reload();
      },
    });
    reload();
  };

  const revokeShare = async (_fileId: string, shareId: string) => {
    setBusy(true);
    setMessage(null);
    const result = await revokeStashShare(shareId);
    setBusy(false);
    if (!result.ok) {
      setMessage(result.error);
      toast.error(result.error);
      return;
    }
    setMessage(t('toasts.shareAccessRevoked'));
    toast.success(i18n.t('web:toasts.shareAccessRevoked'));
    reload();
  };

  const uploadFile = (file: File) => {
    setBusy(true);
    setMessage(null);
    void uploadStashFile(file).then((result) => {
      setBusy(false);
      if (!result.ok) {
        setMessage(result.error);
        toast.error(result.error);
        return;
      }
      const uploaded = t('stashFilesPanelBatch30.uploaded', {
        filename: file.name,
      });
      setMessage(uploaded);
      toastWithUndo(uploaded, {
        undo: () => deleteStashFile(result.id),
        undoneMessage: t('toasts.removedNamed', { title: file.name }),
        onUndone: () => {
          reload();
        },
      });
      reload();
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <FilePicker
        disabled={busy}
        labels={{
          title: busy
            ? t('studio:stashFilesPanelStates.uploading')
            : t('studio:stashFilesPanelStates.uploadAPrivateFile'),
          description: t('studio:stashFilesPanelMore.filesStayPrivateUntilYou'),
          browse: busy
            ? t('studio:stashFilesPanelStates.working')
            : t('studio:stashFilesPanelStates.chooseFile'),
        }}
        onFiles={(picked) => {
          const file = picked[0];
          if (file) {
            uploadFile(file);
          }
        }}
      />

      {message ? (
        <p className="text-foreground-secondary text-sm" role="status">
          {message}
        </p>
      ) : null}

      {!filesOnly ? (
        <StudioPanel
          title={t('studio:stashFilesPanel.addFromYourLibrary')}
          description={t('studio:stashFilesPanel.moveTracksAndCollectionsInto')}
        >
          {moveListsError &&
          soundItems.length === 0 &&
          collections.length === 0 ? (
            <PageError
              title={t('loadErrors.couldNotLoadYourLibrary')}
              description={moveListsError}
              onRetry={() => setMoveListsAttempt((current) => current + 1)}
            />
          ) : soundItems.length === 0 && collections.length === 0 ? (
            <PageEmpty
              title={t('empties.nothingToMove')}
              description={t('empties.everythingInYourLibraryIsAlready')}
            />
          ) : (
            <div className="flex flex-col gap-2">
              {soundItems
                .filter(
                  (item) =>
                    item.visibility !== 'PRIVATE' && item.isPublic !== false,
                )
                .map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 text-sm"
                  >
                    <span className="min-w-0 truncate">{item.title}</span>
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={busy}
                      onClick={() => void moveTrackToStash(item)}
                    >
                      {t('studio:stashFilesPanel.moveTrack')}
                    </Button>
                  </div>
                ))}
              {collections
                .filter(
                  (collection) =>
                    collection.visibility !== 'PRIVATE' &&
                    collection.isPublic !== false,
                )
                .map((collection) => (
                  <div
                    key={collection.slug}
                    className="flex items-center justify-between gap-2 text-sm"
                  >
                    <span className="min-w-0 truncate">{collection.name}</span>
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={busy}
                      onClick={() => void moveCollectionToStash(collection)}
                    >
                      {t('studio:stashFilesPanel.moveCollection')}
                    </Button>
                  </div>
                ))}
            </div>
          )}
        </StudioPanel>
      ) : null}

      <StudioPanel>
        {filesError && files.length > 0 ? (
          <PageErrorBanner
            title={t('pageStates.refreshFailed')}
            description={filesError}
            onRetry={reload}
          />
        ) : null}
        {filesLoading ? (
          <PageLoading label={t('stash.loading')} />
        ) : filesError && files.length === 0 ? (
          <PageError
            title={t('stash.loadError')}
            description={filesError}
            onRetry={reload}
          />
        ) : files.length === 0 ? (
          <PageEmpty title={t('stash.empty')} />
        ) : (
          <ul className="divide-border divide-y">
            {files.map((file) => (
              <li key={file.id} className="py-3 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <div className="min-w-0 flex-1">
                    <div className="font-medium">{file.filename}</div>
                    <LibraryMetaPills
                      className="mt-1"
                      pills={[
                        {
                          id: 'type',
                          label:
                            file.contentType ??
                            t('stashFilesPanelBatch30.file'),
                          color: 'blue',
                        },
                        ...(formatFileSize(file.sizeBytes)
                          ? [
                              {
                                id: 'size',
                                label: formatFileSize(file.sizeBytes)!,
                              },
                            ]
                          : []),
                        {
                          id: 'shares',
                          label: t('stashFilesPanelBatch30.shareCount', {
                            count: file.shareCount,
                          }),
                          color: file.shareCount > 0 ? 'green' : 'secondary',
                        },
                      ]}
                    />
                  </div>
                  <div className="flex gap-1">
                    <Tooltip
                      content={i18n.t('web:actions.shareWith')}
                      side="top"
                    >
                      <Button
                        size="icon-sm"
                        variant={
                          sharingFileId === file.id ? 'secondary' : 'text'
                        }
                        aria-label={i18n.t('web:actions.shareItem', {
                          title: file.filename,
                        })}
                        aria-pressed={sharingFileId === file.id}
                        onClick={() =>
                          setSharingFileId((current) =>
                            current === file.id ? null : file.id,
                          )
                        }
                      >
                        <Share2Icon size={16} />
                      </Button>
                    </Tooltip>
                    <Tooltip content={i18n.t('web:actions.play')} side="top">
                      <Button
                        size="icon-sm"
                        variant="text"
                        aria-label={t(
                          'studio:stashFilesPanelLabels.playFilename',
                          {
                            filename: file.filename,
                          },
                        )}
                        onClick={() => {
                          void fetchStashDownload(file.id).then((result) => {
                            if (!result.data?.url) {
                              setMessage(
                                t('stashFilesPanelBatch30.downloadUnavailable'),
                              );
                              return;
                            }
                            play({
                              id: `stash:${file.id}`,
                              kind: 'sound',
                              title: file.filename,
                              artist: 'Stash',
                              streamUrl: result.data.url,
                              protocol: 'https',
                              sourceProvider: 'stash',
                            });
                          });
                        }}
                      >
                        <PlayIcon size={16} className="fill-current" />
                      </Button>
                    </Tooltip>
                    <Tooltip
                      content={t('studio:stashFilesPanel.delete')}
                      side="top"
                    >
                      <Button
                        size="icon-sm"
                        variant="text"
                        aria-label={t(
                          'studio:stashFilesPanelLabels.deleteFilename',
                          {
                            filename: file.filename,
                          },
                        )}
                        onClick={() => setPendingDelete(file)}
                      >
                        <Trash2Icon
                          className="text-accent-red-strong"
                          size={16}
                        />
                      </Button>
                    </Tooltip>
                  </div>
                </div>

                {sharingFileId === file.id ? (
                  <form
                    className="border-border bg-background-secondary mt-3 grid gap-2 rounded-lg border p-3 sm:grid-cols-2"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void createShare(file);
                    }}
                  >
                    <div className="sm:col-span-2">
                      <Input
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        label={t('actions.shareWith')}
                        value={granteeUsername}
                        onChange={(event) =>
                          setGranteeUsername(event.target.value)
                        }
                        placeholder={t(
                          'stashFilesPanelBatch30.shareWithPlaceholder',
                        )}
                      />
                    </div>
                    <Select
                      label={t('studio:stashFilesPanel.permission')}
                      value={permission}
                      onValueChange={(value) =>
                        setPermission(value as 'READ' | 'DOWNLOAD')
                      }
                      options={[
                        {
                          id: 'READ',
                          label: t('studio:stashFilesPanelMore.readOnly'),
                        },
                        { id: 'DOWNLOAD', label: t('actions.download') },
                      ]}
                    />
                    <Select
                      label={t('studio:stashFilesPanel.expires')}
                      value={String(expiryDays)}
                      onValueChange={(value) => setExpiryDays(Number(value))}
                      options={EXPIRY_OPTIONS.map((days) => ({
                        id: String(days),
                        label:
                          days === 0
                            ? t('stashFilesPanelBatch30.never')
                            : t('stashFilesPanelBatch30.days', { count: days }),
                      }))}
                    />
                    <div className="flex justify-end sm:col-span-2">
                      <Button size="sm" disabled={busy} type="submit">
                        <Share2Icon size={14} aria-hidden className="mr-1.5" />
                        {t('studio:stashFilesPanel.grantAccess')}
                      </Button>
                    </div>
                  </form>
                ) : null}

                {file.shares.length > 0 ? (
                  <ul className="mt-3 flex flex-col gap-1.5">
                    {file.shares.map((share) => (
                      <li
                        key={share.id}
                        className="border-border flex items-center gap-2 rounded-md border px-3 py-2 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="font-medium">
                            {share.granteeUsername
                              ? `@${share.granteeUsername}`
                              : t('stashFilesPanelBatch30.linkAccess')}
                          </div>
                          <div className="text-foreground-secondary">
                            {share.permission === 'DOWNLOAD'
                              ? t('actions.download')
                              : t('studio:stashFilesPanelMore.readOnly')}{' '}
                            · {formatExpiry(share.expiresAt, t)}
                          </div>
                        </div>
                        <Tooltip
                          content={t('studio:stashFilesPanel.revokeAccess')}
                          side="top"
                        >
                          <Button
                            size="icon-sm"
                            variant="text"
                            aria-label={
                              share.granteeUsername
                                ? t(
                                    'stashFilesPanelBatch30.revokeAccessForUser',
                                    {
                                      username: share.granteeUsername,
                                    },
                                  )
                                : t('stashFilesPanelBatch30.revokeLinkAccess')
                            }
                            disabled={busy}
                            onClick={() => void revokeShare(file.id, share.id)}
                          >
                            <XIcon size={14} aria-hidden />
                          </Button>
                        </Tooltip>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </StudioPanel>
      <ConfirmDialog
        isOpen={pendingDelete !== null}
        destructive
        title={
          pendingDelete
            ? t('stash.deleteTitleNamed', {
                filename: pendingDelete.filename,
              })
            : t('stash.deleteTitle')
        }
        description={t('stash.deleteDescription')}
        confirmLabel={t('actions.delete')}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          const file = pendingDelete;
          setPendingDelete(null);
          if (!file) {
            return;
          }
          void deleteStashFile(file.id).then((result) => {
            if (!result.ok) {
              setMessage(result.error);
              return;
            }
            mutateFiles((current) =>
              (current ?? []).filter((candidate) => candidate.id !== file.id),
            );
            setMessage(
              t('stashFilesPanelBatch30.deleted', { filename: file.filename }),
            );
          });
        }}
      />
    </div>
  );
};
