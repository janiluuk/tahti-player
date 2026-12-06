import { PlusIcon } from 'lucide-react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';

import { i18n, useTranslation } from '@tahti-player/i18n';
import { Button, Dialog, Input } from '@tahti-player/ui';

import {
  lookupStationByUrl,
  resolveStreamUrl,
  testRadioStream,
  type RadioStation as PublicRadioStation,
  type RadioStreamTestResult,
} from '../../../api/radio-sources';
import { flagEmoji } from '../../../lib/countries';
import { toastWithUndo } from '../../../lib/undoToast';
import { webT } from '../../../lib/webT';
import {
  useListenerWidgetsStore,
  type SavedBrowserStation,
} from '../../../stores/listenerWidgetsStore';

type Resolution = {
  streamUrl: string;
  title?: string;
  found: PublicRadioStation | null;
  test: RadioStreamTestResult;
};

/** Add a station by pasting a stream/playlist URL: resolves, tests and looks
 * it up in Radio Browser before saving. Mount it only while open so its
 * draft state resets on close. */
export function AddStationUrlDialog({
  onClose,
  onAdd,
}: {
  onClose: () => void;
  onAdd: (station: SavedBrowserStation) => void;
}) {
  const { t } = useTranslation('web');
  const [draft, setDraft] = useState('');
  const [description, setDescription] = useState('');
  const [programmingUrl, setProgrammingUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [resolution, setResolution] = useState<Resolution | null>(null);
  // Bumped on every edit/resolve so a slow earlier resolve can't land after.
  const request = useRef(0);

  const resolve = async () => {
    const input = draft.trim();
    if (!input) {
      return;
    }
    const mine = ++request.current;
    setBusy(true);
    setResolution(null);
    try {
      const { streamUrl, title } = await resolveStreamUrl(input);
      const [found, test] = await Promise.all([
        lookupStationByUrl(streamUrl),
        testRadioStream(streamUrl),
      ]);
      if (mine === request.current) {
        setResolution({ streamUrl, title, found, test });
      }
    } catch {
      if (mine === request.current) {
        toast.error(i18n.t('web:toasts.couldNotResolveStreamUrl'));
      }
    } finally {
      if (mine === request.current) {
        setBusy(false);
      }
    }
  };

  const save = () => {
    if (!resolution) {
      return;
    }
    const { streamUrl, title, found } = resolution;
    const name = found?.name ?? title ?? streamUrl;
    const id = found?.id ?? streamUrl;
    const alreadySaved = useListenerWidgetsStore
      .getState()
      .savedBrowserStations.some(
        (station) => station.id === id || station.streamUrl === streamUrl,
      );
    onAdd({
      id,
      name,
      streamUrl,
      favicon: found?.favicon,
      country: found?.country,
      homepage: found?.homepage,
      countryCode: found?.countryCode,
      description: description.trim() || undefined,
      programmingUrl: programmingUrl.trim() || undefined,
    });
    if (alreadySaved) {
      toast.success(i18n.t('web:toasts.updatedStationNamed', { name }));
    } else {
      toastWithUndo(webT()('strings50n.addedToStations', { name }), {
        undo: async () => {
          useListenerWidgetsStore.getState().removeSavedBrowserStation(id);
          return { ok: true as const };
        },
        undoneMessage: webT()('strings50n.removedFromStations', { name }),
      });
    }
    onClose();
  };

  return (
    <Dialog.Root isOpen onClose={onClose} className="max-w-lg">
      <Dialog.Title>{t('addStationUrl.addAStationByUrl')}</Dialog.Title>
      <Dialog.Description>
        {t('addStationUrl.pasteAnM3uM3u8Playlist')}
      </Dialog.Description>
      <div className="mt-4 flex flex-col gap-3">
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            void resolve();
          }}
        >
          <Input
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            aria-label={t('addStationUrl.streamUrl')}
            className="min-w-0 flex-1 basis-48"
            size="sm"
            value={draft}
            onChange={(e) => {
              request.current++;
              setBusy(false);
              setDraft(e.target.value);
              setResolution(null);
            }}
            placeholder="https://example.com/stream.m3u8"
          />
          <Button
            size="sm"
            variant="secondary"
            disabled={!draft.trim() || busy}
            type="submit"
          >
            {busy
              ? t('addStationUrlDialogStates.testing')
              : t('addStationUrlDialogStates.resolveTest')}
          </Button>
        </form>
        {resolution && (
          <div className="border-border flex flex-col gap-1 rounded-lg border px-3 py-2 text-sm">
            <span className="font-medium">
              {resolution.found?.name ??
                resolution.title ??
                resolution.streamUrl}
            </span>
            {resolution.found?.country && (
              <span className="text-foreground-secondary text-xs">
                {flagEmoji(resolution.found.countryCode)}{' '}
                {resolution.found.country}
              </span>
            )}
            <span
              className={`text-xs ${resolution.test.ok ? 'text-accent-green-strong' : 'text-foreground-secondary'}`}
            >
              {resolution.test.ok ? '✓ ' : ''}
              {resolution.test.message}
            </span>
            {!resolution.found && (
              <span className="text-foreground-secondary text-xs">
                {t('addStationUrl.notInThePublicStation')}
              </span>
            )}
          </div>
        )}
        <Input
          size="sm"
          label={t('addStationUrl.descriptionOptional')}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={t('addStationUrl.whatMakesThisStationWorth')}
        />
        <Input
          inputMode="url"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          size="sm"
          label={t('addStationUrl.programmeScheduleLinkOptional')}
          value={programmingUrl}
          onChange={(e) => setProgrammingUrl(e.target.value)}
          placeholder="https://station.example/schedule"
        />
      </div>
      <Dialog.Actions>
        <Dialog.Close>{t('addStationUrl.cancel')}</Dialog.Close>
        <Button type="button" disabled={!resolution} onClick={save}>
          <PlusIcon size={14} aria-hidden className="mr-1.5" />
          {t('addStationUrl.addToMyStations')}
        </Button>
      </Dialog.Actions>
    </Dialog.Root>
  );
}
