import { XIcon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import { Button, Tooltip } from '@tahti-player/ui';

import {
  formatCuePosition,
  HOT_CUE_SLOTS,
  hotCueColor,
  hotCueLetter,
  jumpToPosition,
} from '../lib/hotCues';
import type {
  NativeHotCue,
  NativeLibraryTrack,
  TahtiNativeLibrary,
} from '../lib/nativeLibrary';
import { usePlayerStore } from '../stores/playerStore';

type Props = {
  library: TahtiNativeLibrary;
  track: NativeLibraryTrack;
  cues: NativeHotCue[];
  /** Reloads the cues after a change. */
  onChanged: () => Promise<void>;
  onPlay?: (track: NativeLibraryTrack) => void;
};

/** Eight hot cue pads (A-H): jump to a set cue, set an empty one at the playhead, clear with undo. */
export function HotCuePads({ library, track, cues, onChanged, onPlay }: Props) {
  const { t } = useTranslation(['web', 'library']);
  const [busy, setBusy] = useState(false);
  const playhead = usePlayerStore((state) =>
    state.currentId === `local:${track.id}` ? state.currentTime : null,
  );

  const change = async (run: () => Promise<NativeHotCue[]>, done: string) => {
    setBusy(true);
    try {
      const previous = await run();
      await onChanged();
      toast.success(done, {
        action: {
          label: t('library:hotCues.undo'),
          onClick: () => {
            void library.analysis.hotCues
              .restore(track.id, previous)
              .then(onChanged)
              .catch((failure: unknown) =>
                toast.error(
                  failure instanceof Error
                    ? failure.message
                    : t('library:hotCues.couldNotUndo'),
                ),
              );
          },
        },
      });
    } catch (failure) {
      toast.error(
        failure instanceof Error
          ? failure.message
          : t('library:hotCues.couldNotSave'),
      );
    } finally {
      setBusy(false);
    }
  };

  const set = (slot: number) => {
    if (playhead === null) {
      return;
    }
    const letter = hotCueLetter(slot);
    void change(
      () =>
        library.analysis.hotCues.set(track.id, {
          slot,
          position: playhead,
          label: '',
          color: '',
          source: 'user',
        }),
      t('library:hotCues.set', { letter }),
    );
  };

  const clear = (slot: number) => {
    const letter = hotCueLetter(slot);
    void change(
      () => library.analysis.hotCues.remove(track.id, slot),
      t('library:hotCues.cleared', { letter }),
    );
  };

  const jump = (cue: NativeHotCue) => {
    jumpToPosition(track.id, cue.position, () => onPlay?.(track));
  };

  return (
    <div data-testid="hot-cues" className="mt-2">
      <h4 className="text-foreground-secondary mb-1 text-xs font-semibold">
        {t('library:hotCues.title')}
      </h4>
      <ul className="grid grid-cols-2 gap-1 sm:grid-cols-4">
        {Array.from({ length: HOT_CUE_SLOTS }, (_, slot) => {
          const cue = cues.find((item) => item.slot === slot);
          const letter = hotCueLetter(slot);
          if (!cue) {
            const button = (
              <Button
                size="xs"
                variant="text"
                className="w-full justify-start gap-1.5"
                disabled={busy || playhead === null}
                aria-label={t('library:hotCues.setAtPlayhead', { letter })}
                onClick={() => set(slot)}
              >
                <span className="text-foreground-secondary font-semibold">
                  {letter}
                </span>
                {t('library:hotCues.setShort')}
              </Button>
            );
            return (
              <li key={slot}>
                {playhead === null ? (
                  <Tooltip content={t('library:hotCues.playToSet')} side="top">
                    <span className="block">{button}</span>
                  </Tooltip>
                ) : (
                  button
                )}
              </li>
            );
          }
          const position = formatCuePosition(cue.position);
          return (
            <li key={slot} className="flex items-center gap-0.5">
              <Button
                size="xs"
                variant="tertiary"
                className="min-w-0 flex-1 gap-1.5 tabular-nums"
                disabled={!track.available}
                aria-label={t('library:hotCues.jumpTo', { letter, position })}
                title={cue.label || undefined}
                onClick={() => jump(cue)}
              >
                <span
                  aria-hidden
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: hotCueColor(cue) }}
                />
                <span className="font-semibold">{letter}</span>
                <span className="truncate">{cue.label || position}</span>
              </Button>
              <Button
                size="icon-sm"
                variant="text"
                disabled={busy}
                aria-label={t('library:hotCues.clear', { letter })}
                onClick={() => clear(slot)}
              >
                <XIcon size={14} aria-hidden />
              </Button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
