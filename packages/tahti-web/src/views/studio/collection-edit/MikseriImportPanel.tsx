import { PlusIcon } from 'lucide-react';
import { useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, Input, Toggle } from '@tahti-player/ui';

import { addMikseriTrack } from '../../../api/sources';
import { StudioPanel } from '../../../components/StudioPanel';
import { mikseriTrackEmbedUrl } from '../../../content/listenerWidgets';
import { toastWithUndo } from '../../../lib/undoToast';

export function MikseriImportPanel({
  collectionId,
  onAdded,
  onUndoAdd,
}: {
  collectionId: string;
  onAdded: () => void;
  onUndoAdd: (
    soundId: string,
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
}) {
  const { t } = useTranslation(['web', 'studio']);
  const [trackUrl, setTrackUrl] = useState('');
  const [title, setTitle] = useState('');
  const [artistName, setArtistName] = useState('');
  const [genre, setGenre] = useState('');
  const [rightsConfirmed, setRightsConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!mikseriTrackEmbedUrl(trackUrl)) {
      setError(t('studio:mikseriImportPanelBatch32.invalidTrack'));
      return;
    }
    if (!rightsConfirmed) {
      setError(t('studio:mikseriImportPanelBatch32.confirmRights'));
      return;
    }
    setBusy(true);
    setError(null);
    const result = await addMikseriTrack({
      collectionId,
      trackUrl: trackUrl.trim(),
      title: title.trim(),
      artistName: artistName.trim(),
      genre: genre.trim() || undefined,
      rightsConfirmed: true,
    });
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    const addedTitle = title.trim();
    toastWithUndo(
      t('studio:mikseriImportPanelBatch32.added', { title: addedTitle }),
      {
        undo: () => onUndoAdd(result.data.soundId),
        undoneMessage: t('studio:mikseriImportPanelBatch32.removed', {
          title: addedTitle,
        }),
      },
    );
    setTrackUrl('');
    setTitle('');
    setGenre('');
    setRightsConfirmed(false);
    onAdded();
  };

  return (
    <StudioPanel
      title={t('studio:mikseriImport.addYourMusicFromMikseri')}
      description={t('studio:mikseriImport.tahtiStoresTheOfficialEmbed')}
    >
      <form
        className="grid gap-3 md:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <Input
          label={t('studio:mikseriImport.mikseriTrack')}
          value={trackUrl}
          onChange={(event) => setTrackUrl(event.target.value)}
          placeholder={t('studio:mikseriImport.trackPageEmbedUrlOr')}
          required
        />
        <Input
          label={t('studio:mikseriImport.trackTitle')}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          required
        />
        <Input
          label={t('studio:mikseriImport.artistName')}
          value={artistName}
          onChange={(event) => setArtistName(event.target.value)}
          required
        />
        <Input
          label={t('studio:mikseriImport.genre')}
          value={genre}
          onChange={(event) => setGenre(event.target.value)}
          description={t(
            'studio:mikseriImport.optionalUsedByCollectionFilters',
          )}
        />
        <div className="flex items-center justify-between gap-3 md:col-span-2">
          <span className="text-sm">
            {t('studio:mikseriImport.iOwnThisTrackOr')}
          </span>
          <Toggle
            label={t('studio:mikseriImport.rightsConfirmed')}
            checked={rightsConfirmed}
            onChange={setRightsConfirmed}
          />
        </div>
        {error ? (
          <p className="text-destructive text-sm md:col-span-2" role="alert">
            {error}
          </p>
        ) : null}
        <Button
          type="submit"
          size="sm"
          className="justify-self-start"
          disabled={
            busy || !trackUrl.trim() || !title.trim() || !artistName.trim()
          }
        >
          <PlusIcon size={15} aria-hidden />
          {busy
            ? t('studio:mikseriImportPanelStates.adding')
            : t('studio:mikseriImportPanelStates.addEmbed')}
        </Button>
      </form>
    </StudioPanel>
  );
}
