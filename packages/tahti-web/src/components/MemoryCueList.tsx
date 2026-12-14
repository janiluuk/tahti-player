import { RepeatIcon, XIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import { Button, Tooltip } from '@tahti-player/ui';

import { formatCuePosition, jumpToPosition, loopRegion } from '../lib/hotCues';
import type {
  NativeLibraryTrack,
  NativeMemoryCue,
  TahtiNativeLibrary,
} from '../lib/nativeLibrary';
import { usePlayerStore } from '../stores/playerStore';

const DEFAULT_CUE_COLOR = '#e5484d';
const DEFAULT_LOOP_COLOR = '#46a758';

type Props = {
  library: TahtiNativeLibrary;
  track: NativeLibraryTrack;
  cues: NativeMemoryCue[];
  /** Reloads the cues after a change. */
  onChanged: () => Promise<void>;
  onPlay?: (track: NativeLibraryTrack) => void;
};

/** A track's memory cues and saved loops: jump to one, play a loop, add a cue at the playhead, remove with undo. */
export function MemoryCueList({
  library,
  track,
  cues,
  onChanged,
  onPlay,
}: Props) {
  const { t } = useTranslation(['web', 'library']);
  const [busy, setBusy] = useState(false);
  const [looping, setLooping] = useState<number | null>(null);
  const stopLoop = useRef<(() => void) | null>(null);
  const playhead = usePlayerStore((state) =>
    state.currentId === `local:${track.id}` ? state.currentTime : null,
  );

  useEffect(
    () => () => {
      stopLoop.current?.();
      stopLoop.current = null;
    },
    [track.id],
  );

  const nameOf = (cue: NativeMemoryCue) =>
    cue.label ||
    (cue.loopEnd === null
      ? t('library:memoryCues.cue')
      : t('library:memoryCues.loop'));
  const rangeOf = (cue: NativeMemoryCue) =>
    t('library:memoryCues.loopRange', {
      start: formatCuePosition(cue.position),
      end: formatCuePosition(cue.loopEnd ?? cue.position),
    });

  const change = async (
    run: () => Promise<NativeMemoryCue[]>,
    done: string,
  ) => {
    setBusy(true);
    try {
      const previous = await run();
      await onChanged();
      toast.success(done, {
        action: {
          label: t('library:memoryCues.undo'),
          onClick: () => {
            void library.analysis.memoryCues
              .restore(track.id, previous)
              .then(onChanged)
              .catch((failure: unknown) =>
                toast.error(
                  failure instanceof Error
                    ? failure.message
                    : t('library:memoryCues.couldNotUndo'),
                ),
              );
          },
        },
      });
    } catch (failure) {
      toast.error(
        failure instanceof Error
          ? failure.message
          : t('library:memoryCues.couldNotSave'),
      );
    } finally {
      setBusy(false);
    }
  };

  const add = () => {
    if (playhead === null) {
      return;
    }
    void change(
      () =>
        library.analysis.memoryCues.add(track.id, {
          id: 0,
          position: playhead,
          loopEnd: null,
          label: '',
          color: '',
          source: 'user',
        }),
      t('library:memoryCues.added'),
    );
  };

  const endLoop = () => {
    stopLoop.current?.();
    stopLoop.current = null;
    setLooping(null);
  };

  const remove = (cue: NativeMemoryCue) => {
    if (looping === cue.id) {
      endLoop();
    }
    void change(
      () => library.analysis.memoryCues.remove(track.id, cue.id),
      t('library:memoryCues.removed', { name: nameOf(cue) }),
    );
  };

  const toggleLoop = (cue: NativeMemoryCue) => {
    if (looping === cue.id) {
      endLoop();
      return;
    }
    stopLoop.current?.();
    setLooping(cue.id);
    stopLoop.current = loopRegion(
      track.id,
      cue.position,
      cue.loopEnd ?? cue.position,
      () => onPlay?.(track),
      () => {
        stopLoop.current = null;
        setLooping(null);
      },
    );
  };

  const jump = (cue: NativeMemoryCue) => {
    endLoop();
    jumpToPosition(track.id, cue.position, () => onPlay?.(track));
  };

  const activeLoop = cues.find((cue) => cue.id === looping);

  const addButton = (
    <Button
      size="xs"
      variant="text"
      disabled={busy || playhead === null}
      aria-label={t('library:memoryCues.addAtPlayhead')}
      onClick={add}
    >
      {t('library:memoryCues.add')}
    </Button>
  );

  return (
    <div data-testid="memory-cues" className="mt-2">
      <div className="mb-1 flex items-center justify-between gap-2">
        <h4 className="text-foreground-secondary text-xs font-semibold">
          {t('library:memoryCues.title')}
        </h4>
        {playhead === null ? (
          <Tooltip content={t('library:memoryCues.playToAdd')} side="top">
            <span>{addButton}</span>
          </Tooltip>
        ) : (
          addButton
        )}
      </div>
      {cues.length === 0 ? (
        <p className="text-foreground-secondary text-xs">
          {t('library:memoryCues.empty')}
        </p>
      ) : (
        <ul className="flex flex-col gap-0.5">
          {cues.map((cue) => {
            const name = nameOf(cue);
            const isLoop = cue.loopEnd !== null;
            const position = formatCuePosition(cue.position);
            const range = rangeOf(cue);
            const active = looping === cue.id;
            return (
              <li key={cue.id} className="flex items-center gap-0.5">
                <Button
                  size="xs"
                  variant="tertiary"
                  className="min-w-0 flex-1 justify-start gap-1.5 tabular-nums"
                  disabled={!track.available}
                  aria-label={t('library:memoryCues.jumpTo', {
                    name,
                    position,
                  })}
                  onClick={() => jump(cue)}
                >
                  <span
                    aria-hidden
                    className="size-2.5 shrink-0 rounded-full"
                    style={{
                      backgroundColor:
                        cue.color ||
                        (isLoop ? DEFAULT_LOOP_COLOR : DEFAULT_CUE_COLOR),
                    }}
                  />
                  <span className="truncate">{name}</span>
                  <span className="text-foreground-secondary ml-auto shrink-0">
                    {isLoop ? range : position}
                  </span>
                </Button>
                {isLoop ? (
                  <Button
                    size="icon-sm"
                    variant={active ? 'default' : 'text'}
                    disabled={!track.available}
                    aria-pressed={active}
                    aria-label={
                      active
                        ? t('library:memoryCues.exitLoop', { name })
                        : t('library:memoryCues.playLoop', { name, range })
                    }
                    onClick={() => toggleLoop(cue)}
                  >
                    <RepeatIcon size={14} aria-hidden />
                  </Button>
                ) : null}
                <Button
                  size="icon-sm"
                  variant="text"
                  disabled={busy}
                  aria-label={t('library:memoryCues.remove', { name })}
                  onClick={() => remove(cue)}
                >
                  <XIcon size={14} aria-hidden />
                </Button>
              </li>
            );
          })}
        </ul>
      )}
      {activeLoop ? (
        <p role="status" className="text-foreground-secondary mt-1 text-xs">
          {t('library:memoryCues.looping', { range: rangeOf(activeLoop) })}
        </p>
      ) : null}
    </div>
  );
}
