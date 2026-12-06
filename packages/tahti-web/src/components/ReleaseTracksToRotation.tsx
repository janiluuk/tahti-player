import { DiscIcon, PlusIcon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import { Button } from '@tahti-player/ui';

import {
  addReleaseTrackToProgramme,
  patchProgramme,
  type ProgrammeView,
} from '../api/studio-extras';
import type { StudioRelease } from '../api/studio-types';
import { toastWithUndo } from '../lib/undoToast';
import { webT } from '../lib/webT';

function withoutFromRotation(programme: ProgrammeView, soundId: string) {
  return patchProgramme({
    items: programme.items.map((item) => ({
      soundId: item.id,
      isFallback: item.isFallback && item.id !== soundId,
      ...(item.isFallback && item.id !== soundId && item.fallbackOrder != null
        ? { fallbackOrder: item.fallbackOrder }
        : {}),
    })),
  });
}

export function ReleaseTracksToRotation({
  releases,
  disabled,
  onAdded,
}: {
  releases: StudioRelease[];
  disabled?: boolean;
  onAdded: (programme: ProgrammeView) => void;
}) {
  const { t } = useTranslation(['web', 'studio']);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [addedIds, setAddedIds] = useState<ReadonlySet<string>>(new Set());

  const groups = releases
    .map((release) => ({
      release,
      tracks: (release.tracks ?? []).filter(
        (track) => !track.status || track.status === 'READY',
      ),
    }))
    .filter((group) => group.tracks.length > 0);

  if (groups.length === 0) {
    return null;
  }

  const add = async (
    release: StudioRelease,
    track: NonNullable<StudioRelease['tracks']>[number],
  ) => {
    setAddingId(track.id);
    const result = await addReleaseTrackToProgramme({
      releaseTrackId: track.id,
      title: `${release.title} — ${track.title}`,
      durationSec: track.durationSec,
    });
    setAddingId(null);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setAddedIds((current) => new Set(current).add(track.id));
    onAdded(result.data);
    const message = webT()('strings50n.addedToRotation', {
      title: track.title,
    });
    const soundId = result.data.library?.find(
      (entry) => entry.releaseTrackId === track.id,
    )?.soundId;
    if (!soundId) {
      toast.success(message);
      return;
    }
    toastWithUndo(message, {
      undo: () => withoutFromRotation(result.data, soundId),
      undoneMessage: webT()('strings50n.removedFromRotation', {
        title: track.title,
      }),
      onUndone: (undone) => {
        setAddedIds((current) => {
          const next = new Set(current);
          next.delete(track.id);
          return next;
        });
        onAdded(undone.data);
      },
    });
  };

  return (
    <section
      aria-label={t('studio:releaseTracksToRotation.addFromYourReleases')}
      className="border-border flex flex-col gap-3 border-t px-4 py-4 sm:px-5"
    >
      <div>
        <h3 className="text-sm font-semibold">
          {t('studio:releaseTracksToRotation.addFromYourReleases')}
        </h3>
        <p className="text-foreground-secondary text-xs">
          {t('studio:releaseTracksToRotation.putAReleasedTrackInto')}
        </p>
      </div>
      {groups.map(({ release, tracks }) => (
        <div key={release.id} className="flex flex-col gap-1">
          <p className="text-foreground-secondary flex items-center gap-1.5 text-xs font-medium uppercase">
            <DiscIcon size={13} aria-hidden />
            {release.title}
          </p>
          <ul className="flex flex-col gap-1">
            {tracks.map((track) => {
              const added = addedIds.has(track.id);
              return (
                <li
                  key={track.id}
                  className="flex items-center justify-between gap-2 text-sm"
                >
                  <span className="min-w-0 truncate">{track.title}</span>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={disabled || added || addingId !== null}
                    aria-label={t(
                      'studio:releaseTracksToRotationLabels.addTitleFromTitle2To',
                      { title: track.title, title2: release.title },
                    )}
                    onClick={() => void add(release, track)}
                  >
                    <PlusIcon size={14} aria-hidden className="mr-1.5" />
                    {added
                      ? webT()('strings50n.added')
                      : addingId === track.id
                        ? t('studio:releaseTracksToRotationStates.adding')
                        : t('studio:releaseTracksToRotationStates.add')}
                  </Button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}
