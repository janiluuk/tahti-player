import { PlusIcon } from 'lucide-react';

import { useTranslation } from '@tahti-player/i18n';
import { Button } from '@tahti-player/ui';

import type { ProgrammeLibraryTrack } from '../../../api/studio-extras/schedule';
import { formatDuration } from '../../../lib/playableToTrack';

export function RotationReleaseLibrary({
  tracks,
  busyId,
  onAdd,
}: {
  tracks: ProgrammeLibraryTrack[];
  busyId: string | null;
  onAdd: (releaseTrackId: string) => void;
}) {
  const { t } = useTranslation(['web', 'admin']);
  const available = tracks.filter((track) => !track.soundId);
  if (available.length === 0) {
    return null;
  }
  return (
    <section
      className="flex flex-col gap-2"
      aria-label={t('admin:rotationReleaseLibraryText.fromTheirReleases')}
    >
      <h3 className="text-sm font-bold">
        {t('admin:rotationReleaseLibraryText.fromTheirReleases')}
      </h3>
      <ul className="border-border divide-border divide-y rounded-lg border">
        {available.map((track) => (
          <li
            key={track.releaseTrackId}
            className="flex items-center justify-between gap-3 px-3 py-2 text-sm"
          >
            <span className="min-w-0 truncate">
              <span className="font-medium">{track.trackTitle}</span>
              <span className="text-foreground-secondary">
                {' · '}
                {track.releaseTitle}
                {track.durationSec
                  ? ` · ${formatDuration(track.durationSec)}`
                  : ''}
              </span>
            </span>
            <Button
              size="xs"
              variant="secondary"
              disabled={busyId !== null}
              aria-label={t(
                'admin:rotationReleaseLibraryLabels.addTracktitleToTheRotation',
                { trackTitle: track.trackTitle },
              )}
              onClick={() => onAdd(track.releaseTrackId)}
            >
              <PlusIcon size={14} aria-hidden className="mr-1" />
              {busyId === track.releaseTrackId
                ? t('admin:rotationReleaseLibraryStates.adding')
                : t('admin:rotationReleaseLibraryStates.add')}
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
