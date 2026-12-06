import { PlusIcon, Trash2Icon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import { Button, Input, SaveButton, Select, Tooltip } from '@tahti-player/ui';

import { patchReleaseTrackCredits } from '../../../api/studio';
import {
  TRACK_CREDIT_ROLES,
  type StudioReleaseTrack,
  type TrackCredit,
} from '../../../api/studio-types';
import { PageEmpty } from '../../../components/PageStates';
import { studioT } from '../../../lib/webT';

function TrackCreditsRow({
  releaseId,
  track,
  onSaved,
}: {
  releaseId: string;
  track: StudioReleaseTrack;
  onSaved: (credits: TrackCredit[] | null) => void;
}) {
  const { t } = useTranslation(['web', 'studio']);
  const [credits, setCredits] = useState<TrackCredit[]>(track.credits ?? []);
  const [saving, setSaving] = useState(false);
  const addCredit = () =>
    setCredits((current) => [...current, { role: 'vocals', name: '' }]);

  const update = (index: number, patch: Partial<TrackCredit>) => {
    setCredits((current) =>
      current.map((credit, i) =>
        i === index ? { ...credit, ...patch } : credit,
      ),
    );
  };

  const save = async () => {
    setSaving(true);
    const result = await patchReleaseTrackCredits(releaseId, track.id, credits);
    setSaving(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setCredits(result.credits ?? []);
    onSaved(result.credits);
    toast.success(t('studio:toasts.creditsSavedNamed', { title: track.title }));
  };

  const roleOptions = Array.from(
    new Set([...TRACK_CREDIT_ROLES, ...credits.map((credit) => credit.role)]),
  ).map((role) => ({ id: role, label: role }));

  return (
    <li className="border-border flex flex-col gap-2 rounded-md border-(length:--border-width) p-4">
      <p className="font-medium">
        {track.position}. {track.title}
      </p>
      {credits.length === 0 && (
        <PageEmpty
          title={t('studio:studioReleaseDetail.creditsEmpty')}
          action={
            <Button
              size="sm"
              variant="secondary"
              disabled={saving}
              onClick={addCredit}
            >
              <PlusIcon size={16} aria-hidden />
              {t('emptyActions.addCredit')}
            </Button>
          }
        />
      )}
      <ul className="flex flex-col gap-2">
        {credits.map((credit, index) => (
          <li
            key={index}
            className="grid gap-2 sm:grid-cols-[9rem_1fr_8rem_auto]"
          >
            <Select
              className="text-xs"
              options={roleOptions}
              value={credit.role}
              disabled={saving}
              label={t('studio:releaseTrackCreditsPanelBatch30.roleFor', {
                n: index + 1,
                title: track.title,
              })}
              onValueChange={(role) => update(index, { role })}
            />
            <Input
              autoComplete="off"
              value={credit.name}
              placeholder={t('studio:releaseTrackCreditsPanel.name')}
              disabled={saving}
              aria-label={t('studio:releaseTrackCreditsPanelBatch30.nameFor', {
                n: index + 1,
                title: track.title,
              })}
              onChange={(event) => update(index, { name: event.target.value })}
            />
            <Input
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={credit.artistUsername ? `@${credit.artistUsername}` : ''}
              placeholder="@username"
              disabled={saving}
              maxLength={33}
              aria-label={t(
                'studio:releaseTrackCreditsPanelBatch30.usernameFor',
                {
                  n: index + 1,
                  title: track.title,
                },
              )}
              onChange={(event) => {
                const raw = event.target.value
                  .trim()
                  .replace(/^@/, '')
                  .toLowerCase();
                update(index, {
                  artistUsername: raw.length > 0 ? raw : undefined,
                });
              }}
            />
            <Tooltip
              content={studioT()('a11yNamed.removeCredit', { name: index + 1 })}
              side="top"
            >
              <Button
                size="icon-sm"
                variant="text"
                disabled={saving}
                aria-label={studioT()('studio:a11yNamed.removeCreditOn', {
                  n: index + 1,
                  name: track.title,
                })}
                onClick={() =>
                  setCredits((current) => current.filter((_, i) => i !== index))
                }
              >
                <Trash2Icon
                  className="text-accent-red-strong"
                  size={14}
                  aria-hidden
                />
              </Button>
            </Tooltip>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-2">
        {credits.length > 0 && (
          <Button
            size="sm"
            variant="secondary"
            disabled={saving || credits.length >= 20}
            onClick={addCredit}
          >
            <PlusIcon size={14} aria-hidden className="mr-1.5" />
            {t('emptyActions.addCredit')}
          </Button>
        )}
        <SaveButton
          saving={saving}
          label={t('studio:releaseTrackCreditsPanel.saveCredits')}
          aria-label={t(
            'studio:releaseTrackCreditsPanelLabels.saveCreditsForTitle',
            {
              title: track.title,
            },
          )}
          onClick={() => void save()}
        />
      </div>
    </li>
  );
}

export function ReleaseTrackCreditsPanel({
  releaseId,
  tracks,
  onTrackCreditsSaved,
}: {
  releaseId: string;
  tracks: StudioReleaseTrack[];
  onTrackCreditsSaved: (trackId: string, credits: TrackCredit[] | null) => void;
}) {
  return (
    <ul className="flex flex-col gap-3">
      {tracks.map((track) => (
        <TrackCreditsRow
          key={track.id}
          releaseId={releaseId}
          track={track}
          onSaved={(credits) => onTrackCreditsSaved(track.id, credits)}
        />
      ))}
    </ul>
  );
}
