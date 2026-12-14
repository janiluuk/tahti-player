import { ListPlusIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import { Button, Dialog, InlineLoader, Input, Loader } from '@tahti-player/ui';

import { formatTotalDuration, pluralTracks } from '../lib/libraryFormat';
import { formatNumber } from '../lib/locale';
import type {
  NativePlaylistSummary,
  TahtiNativeLibrary,
} from '../lib/nativeLibrary';
import { PageEmpty, PageError } from './PageStates';

type Props = {
  isOpen: boolean;
  onClose: () => void;
  library: TahtiNativeLibrary;
  /** Called when the user picks a playlist, so large sets are only fetched on demand. */
  resolveTrackIds: () => Promise<string[]>;
  /** Shown in the description, e.g. "12 selected tracks". */
  summary: string;
  onAdded?: (playlist: NativePlaylistSummary, added: number) => void;
};

/** Picks (or creates) a local playlist and appends tracks to it, repeats allowed. */
export function AddToPlaylistDialog({
  isOpen,
  onClose,
  library,
  resolveTrackIds,
  summary,
  onAdded,
}: Props) {
  const { t } = useTranslation(['web', 'library']);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const [playlists, setPlaylists] = useState<NativePlaylistSummary[] | null>(
    null,
  );
  const [name, setName] = useState('');
  const [busy, setBusy] = useState<string | 'new' | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    let stale = false;
    setPlaylists(null);
    setLoadError(null);
    library.playlists
      .list()
      .then((list) => {
        if (!stale) {
          setPlaylists(list);
        }
      })
      .catch((error: unknown) => {
        if (!stale) {
          setPlaylists([]);
          setLoadError(
            error instanceof Error
              ? error.message
              : t('library:playlistsBrowserBatch30.couldNotLoad'),
          );
        }
      });
    return () => {
      stale = true;
    };
  }, [isOpen, library, attempt]);

  const addTo = async (
    key: string,
    target: () => Promise<NativePlaylistSummary>,
  ) => {
    setBusy(key);
    try {
      const ids = await resolveTrackIds();
      const playlist = await target();
      const added = await library.playlists.addTracks(playlist.id, ids);
      toast.success(
        t('library:addToPlaylistDialogBatch35.added', {
          count: added,
          value: formatNumber(added),
          name: playlist.name,
        }),
        added < ids.length
          ? {
              description: t('library:addToPlaylistDialogBatch35.notAdded', {
                count: ids.length - added,
              }),
            }
          : undefined,
      );
      onAdded?.(playlist, added);
      setName('');
      onClose();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : t('library:addToPlaylistDialogLeftovers.couldNotAdd'),
      );
    } finally {
      setBusy(null);
    }
  };

  return (
    <Dialog.Root isOpen={isOpen} onClose={() => (busy ? undefined : onClose())}>
      <Dialog.Title>
        {t('library:addToPlaylistDialog.addToPlaylist')}
      </Dialog.Title>
      <Dialog.Description>
        {t('library:addToPlaylistDialogBatch35.description', { summary })}
      </Dialog.Description>
      <div className="flex max-h-[45vh] flex-col gap-1 overflow-y-auto py-2">
        {playlists === null ? (
          <InlineLoader label={t('library:addToPlaylistDialog.loading')} />
        ) : loadError ? (
          <PageError
            title={t('loadErrors.couldNotLoadYourPlaylists')}
            description={loadError}
            onRetry={() => setAttempt((n) => n + 1)}
          />
        ) : playlists.length === 0 ? (
          <PageEmpty
            title={t('empties.noPlaylistsCreate')}
            action={
              <Button
                size="sm"
                variant="secondary"
                onClick={() => nameInputRef.current?.focus()}
              >
                <ListPlusIcon size={16} aria-hidden />
                {t('emptyActions.newPlaylist')}
              </Button>
            }
          />
        ) : (
          playlists.map((playlist) => (
            <Button
              key={playlist.id}
              variant="text"
              className="border-border h-auto w-full justify-start gap-1.5 rounded-md border px-2 py-1.5 text-left"
              disabled={busy !== null}
              onClick={() =>
                void addTo(playlist.id, () => Promise.resolve(playlist))
              }
            >
              {busy === playlist.id ? (
                <Loader size="inline" shape="circle" />
              ) : (
                <ListPlusIcon size={14} aria-hidden />
              )}
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-sm font-semibold">
                  {playlist.name}
                </span>
                <span className="text-foreground-secondary text-xs font-normal">
                  {pluralTracks(playlist.trackCount)} ·{' '}
                  {formatTotalDuration(playlist.durationSec)}
                </span>
              </span>
            </Button>
          ))
        )}
      </div>
      <form
        className="border-border flex items-end gap-2 border-t pt-3"
        onSubmit={(event) => {
          event.preventDefault();
          void addTo('new', () => library.playlists.create(name.trim()));
        }}
      >
        <Input
          ref={nameInputRef}
          label={t('library:addToPlaylistDialog.newPlaylist')}
          placeholder={t('library:addToPlaylistDialog.playlistName')}
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="flex-1"
        />
        <Button
          variant="secondary"
          disabled={!name.trim() || busy !== null}
          type="submit"
          className="gap-1.5"
        >
          {busy === 'new' ? <Loader size="inline" shape="circle" /> : null}
          {t('library:addToPlaylistDialogText.createAndAdd')}
        </Button>
      </form>
      <Dialog.Actions>
        <Dialog.Close>{t('library:addToPlaylistDialog.cancel')}</Dialog.Close>
      </Dialog.Actions>
    </Dialog.Root>
  );
}
