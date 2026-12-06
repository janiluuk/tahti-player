import { PlusIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import { Button, ButtonLink, Dialog } from '@tahti-player/ui';

import {
  addStudioReleaseTrack,
  fetchStudioReleases,
  removeStudioReleaseTrack,
} from '../api/studio';
import type { StudioRelease } from '../api/studio-types';
import { toastWithUndo } from '../lib/undoToast';
import { webT } from '../lib/webT';
import { PageEmpty, PageError, PageLoading } from './PageStates';

type Track = { id: string; title: string };

export function AddToReleasePanel({
  isOpen,
  tracks,
  onClose,
}: {
  isOpen: boolean;
  tracks: Track[];
  onClose: () => void;
}) {
  const { t } = useTranslation(['web', 'studio']);
  const [releases, setReleases] = useState<StudioRelease[] | null>(null);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    let cancelled = false;
    setReleases(null);
    setLoadError(null);
    void fetchStudioReleases()
      .then((res) => {
        if (cancelled) {
          return;
        }
        const reason =
          res.meta.source === 'api' ? (res.meta.reason ?? null) : null;
        if (reason) {
          setLoadError(reason);
          return;
        }
        setReleases(
          res.data.releases.filter((release) => release.state !== 'ARCHIVED'),
        );
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(
            err instanceof Error
              ? err.message
              : t('studio:addToReleasePanelLeftovers.couldNotLoadReleases'),
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, attempt]);

  const addTo = (release: StudioRelease) => {
    if (addingId) {
      return;
    }
    setAddingId(release.id);
    void Promise.all(
      tracks.map((track) =>
        addStudioReleaseTrack(release.id, {
          title: track.title,
          soundId: track.id,
        }),
      ),
    ).then((results) => {
      setAddingId(null);
      const failed = results.filter((result) => !result.ok);
      if (failed.length === results.length) {
        toast.error(
          failed[0] && !failed[0].ok
            ? failed[0].error
            : t('studio:addToReleasePanelBatch35.couldNotAdd'),
        );
        return;
      }
      if (failed.length > 0) {
        toast.error(
          t('studio:addToReleasePanelBatch35.addedPartial', {
            added: results.length - failed.length,
            total: results.length,
            name: release.title,
          }),
        );
        return;
      }
      const added = results.flatMap((result) =>
        result.ok ? [result.data] : [],
      );
      toastWithUndo(
        added.length === 1
          ? webT()('templateText.addedToDot', { name: release.title })
          : t('studio:addToReleasePanelBatch35.addedMany', {
              count: added.length,
              name: release.title,
            }),
        {
          undo: async () => {
            const undone = await Promise.all(
              added.map((track) =>
                removeStudioReleaseTrack(release.id, track.id),
              ),
            );
            const failed = undone.find((item) => !item.ok);
            if (failed && !failed.ok) {
              return failed;
            }
            return { ok: true };
          },
          undoneMessage:
            added.length === 1
              ? t('studio:addToReleasePanelStates.removedFromTheRelease')
              : t('studio:addToReleasePanelStates.removedThoseTracksFromThe'),
        },
      );
      onClose();
    });
  };

  return (
    <Dialog.Root isOpen={isOpen} onClose={onClose}>
      <Dialog.Title>
        {t('studio:addToReleasePanelText.addToARelease')}
      </Dialog.Title>
      <Dialog.Description>
        {tracks.length === 1
          ? tracks[0]?.title
          : t('studio:addToReleasePanelBatch35.selectedTracks', {
              count: tracks.length,
            })}
      </Dialog.Description>
      <div className="mt-3 flex max-h-72 flex-col gap-1 overflow-y-auto">
        {loadError ? (
          <PageError
            title={t('loadErrors.couldNotLoadReleases')}
            description={loadError}
            onRetry={() => setAttempt((n) => n + 1)}
          />
        ) : releases === null ? (
          <PageLoading label={t('loading.loadingReleases')} />
        ) : releases.length === 0 ? (
          <PageEmpty
            title={t('empties.noReleasesYet')}
            description={t('empties.createAReleaseThenAddThese')}
            action={
              <ButtonLink
                to="/studio/releases"
                search={{ create: true }}
                size="sm"
                variant="secondary"
                onClick={onClose}
              >
                <PlusIcon size={16} aria-hidden />
                {t('emptyActions.createRelease')}
              </ButtonLink>
            }
          />
        ) : (
          releases.map((release) => (
            <Button
              key={release.id}
              variant="text"
              size="flexible"
              className="justify-start px-2"
              disabled={addingId !== null}
              onClick={() => addTo(release)}
            >
              <span className="truncate">{release.title}</span>
              <span className="text-foreground-secondary ml-auto text-xs">
                {release.type}
              </span>
            </Button>
          ))
        )}
      </div>
    </Dialog.Root>
  );
}
