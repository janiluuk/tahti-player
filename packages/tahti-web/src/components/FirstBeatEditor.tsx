import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { useTranslation, type TFunction } from '@tahti-player/i18n';
import { Button, Input, Loader } from '@tahti-player/ui';

import type {
  NativeAnalysisDetail,
  NativeLibraryTrack,
  TahtiNativeLibrary,
} from '../lib/nativeLibrary';
import { usePlayerStore } from '../stores/playerStore';

type Props = {
  library: TahtiNativeLibrary;
  track: NativeLibraryTrack;
  detail: NativeAnalysisDetail;
  /** Reloads the analysis detail after a change. */
  onChanged: () => Promise<void>;
};

/** Why `text` is not a usable first beat, or null (blank clears it). */
export function firstBeatError(
  text: string,
  duration: number,
  t: TFunction<['web', 'library']>,
): string | null {
  if (text.trim() === '') {
    return null;
  }
  const value = Number(text);
  if (!Number.isFinite(value) || value < 0) {
    return t('library:beatgrid.notASecond');
  }
  if (duration > 0 && value >= duration) {
    return t('library:beatgrid.pastTheEnd');
  }
  return null;
}

/** Shows where the beatgrid starts and lets you set it (seconds, or the playhead). */
export function FirstBeatEditor({ library, track, detail, onChanged }: Props) {
  const { t } = useTranslation(['web', 'library']);
  const saved =
    detail.userFirstBeat == null ? '' : String(detail.userFirstBeat);
  const [text, setText] = useState(saved);
  const [busy, setBusy] = useState(false);
  const playhead = usePlayerStore((state) =>
    state.currentId === `local:${track.id}` ? state.currentTime : null,
  );
  useEffect(() => setText(saved), [saved]);
  const error = firstBeatError(text, track.duration ?? 0, t);

  const save = async () => {
    if (error) {
      return;
    }
    setBusy(true);
    try {
      const previous = await library.analysis.setFirstBeat(
        track.id,
        text.trim() === '' ? null : Number(text),
      );
      await onChanged();
      toast.success(t('library:beatgrid.saved'), {
        action: {
          label: t('library:beatgrid.undo'),
          onClick: () => {
            void library.analysis
              .setFirstBeat(track.id, previous)
              .then(onChanged)
              .catch((failure: unknown) =>
                toast.error(
                  failure instanceof Error
                    ? failure.message
                    : t('library:beatgrid.couldNotUndo'),
                ),
              );
          },
        },
      });
    } catch (failure) {
      toast.error(
        failure instanceof Error
          ? failure.message
          : t('library:beatgrid.couldNotSave'),
      );
    } finally {
      setBusy(false);
    }
  };

  const estimate = detail.firstBeatEstimate;
  return (
    <form
      className="mt-2 flex flex-wrap items-end gap-2"
      data-testid="beatgrid"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <div className="w-40">
        <Input
          type="number"
          inputMode="decimal"
          step={0.001}
          min={0}
          label={t('library:beatgrid.yourFirstBeat')}
          placeholder={estimate == null ? '' : estimate.toFixed(3)}
          value={text}
          error={error ?? undefined}
          onChange={(event) => setText(event.target.value)}
        />
      </div>
      <Button
        size="sm"
        variant="text"
        disabled={playhead === null}
        onClick={() => playhead !== null && setText(playhead.toFixed(3))}
      >
        {t('library:beatgrid.usePlayhead')}
      </Button>
      <Button
        size="sm"
        variant="secondary"
        type="submit"
        className="gap-1.5"
        disabled={busy || !!error || text.trim() === saved}
      >
        {busy ? <Loader size="inline" shape="circle" /> : null}
        {t('library:beatgrid.save')}
      </Button>
    </form>
  );
}
