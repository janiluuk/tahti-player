import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { toast } from 'sonner';

import { i18n, useTranslation } from '@tahti-player/i18n';
import { Alert } from '@tahti-player/ui';

import type { EditList } from '../../../api/studio-types';
import { ConfirmDialog } from '../../../components/ConfirmDialog';
import { StudioPanel } from '../../../components/StudioPanel';
import { useAudioPreviewGraph } from '../../../lib/audioPreviewGraph';
import { keptDuration, mergeCuts, trimToRange } from './editCuts';
import { RegionList } from './RegionList';
import { formatClock, type TimeView } from './waveform/draw';
import { EditorWaveSurfer } from './waveform/EditorWaveSurfer';
import {
  audibleRange,
  nearestListedCrossing,
  nearestZeroCrossing,
} from './waveform/peaks';
import { useWaveformData, type EditorPeaks } from './waveform/useWaveformData';
import {
  clampView,
  followPlayhead,
  minSpanSec,
  selectionWithEdge,
  viewForRange,
  zoomAt,
} from './waveform/viewMath';
import { WaveformToolbar } from './WaveformToolbar';

type Range = { start: number; end: number };

type Confirm = {
  title: string;
  description: string;
  confirmLabel: string;
  run: () => void;
};

type Props = {
  sourceUrl: string | null;
  serverPeaks: EditorPeaks | null;
  editList: EditList;
  /** `coalesceKey` merges rapid edits of one kind into one undo step. */
  onChange: (next: EditList, coalesceKey?: string) => void;
  /** Reports a duration learned from decoding, for drafts without one. */
  onDuration: (seconds: number) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
};

const MS = 0.001;
const FALLBACK_RATE = 48000;

/** Shortest selection that counts as a cut or fade (about one sample). */
const MIN_REGION_SEC = 0.0001;

const STATUS_NOTE_KEY = {
  decoding: 'studio:waveformEditorBatch30.statusDecoding',
  fine: 'studio:waveformEditorBatch30.statusFine',
  'overview-only': 'studio:waveformEditorBatch30.statusOverviewOnly',
  failed: 'studio:waveformEditorBatch30.statusFailed',
} as const;

/** The waveform, its toolbar, the overview strip and the audio element.
 * Playback moves the playhead through refs every animation frame, so it
 * never re-renders React (or the mastering/stems/export panels). */
export function WaveformEditor({
  sourceUrl,
  serverPeaks,
  editList,
  onChange,
  onDuration,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}: Props) {
  const { t } = useTranslation(['web', 'studio']);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const clockRef = useRef<HTMLSpanElement>(null);
  const [playing, setPlaying] = useState(false);
  const [pausedAt, setPausedAt] = useState(0);
  const [selection, setSelection] = useState<Range | null>(null);
  const [view, setView] = useState<TimeView>({ start: 0, end: 0 });
  const [previewing, setPreviewing] = useState(false);
  const [snapToZero, setSnapToZero] = useState(true);
  const [skipCuts, setSkipCuts] = useState(true);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [audioEl, setAudioEl] = useState<HTMLAudioElement | null>(null);
  const bindAudio = useCallback((element: HTMLAudioElement | null) => {
    audioRef.current = element;
    setAudioEl(element);
  }, []);
  const [simpleWaveform, setSimpleWaveform] = useState(false);
  const onWaveSurferFallback = useCallback(() => {
    setSimpleWaveform(true);
  }, []);

  const { effectsBlocked } = useAudioPreviewGraph(audioRef, editList);
  const duration = editList.sourceDuration;
  const { data, status, localUrl, zeroCrossings } = useWaveformData(
    sourceUrl,
    serverPeaks,
    duration,
    onDuration,
  );
  const sampleRate = data?.sampleRate ?? FALLBACK_RATE;
  const minSpan = minSpanSec(sampleRate);
  const markers = useMemo(
    () => (editList.markers ?? []).map((marker) => marker.at),
    [editList.markers],
  );
  const kept = useMemo(
    () => keptDuration(editList.sourceDuration, editList.cuts),
    [editList.sourceDuration, editList.cuts],
  );

  const live = useRef({ selection, previewing, skipCuts, view, editList });
  live.current = { selection, previewing, skipCuts, view, editList };

  useEffect(() => {
    setView((current) =>
      current.end <= 0 || current.end > duration
        ? { start: 0, end: duration }
        : clampView(current, duration, minSpan),
    );
  }, [duration, minSpan]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !sourceUrl) {
      return;
    }
    // crossOrigin is required for the live plugin-preview graph (see
    // useAudioPreviewGraph): connecting a MediaElementAudioSourceNode to a
    // cross-origin source silently zeroes all audio output. If the source
    // doesn't serve CORS headers the browser refuses to load it at all, so
    // fall back to a plain load — playback works, live preview just won't
    // be audible for that source.
    audio.crossOrigin = 'anonymous';
    audio.src = sourceUrl;
    const onPlay = () => setPlaying(true);
    const onPause = () => {
      setPlaying(false);
      setPausedAt(audio.currentTime);
    };
    const onSeeked = () => {
      if (audio.paused) {
        setPausedAt(audio.currentTime);
      }
    };
    const onError = () => {
      if (audio.crossOrigin) {
        audio.crossOrigin = null;
        audio.src = sourceUrl;
        audio.load();
      }
    };
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('seeked', onSeeked);
    audio.addEventListener('error', onError);
    return () => {
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('seeked', onSeeked);
      audio.removeEventListener('error', onError);
      audio.pause();
    };
  }, [sourceUrl]);

  // Once the decoder has downloaded the file, play from that copy: seeks
  // and replays then stop re-requesting byte ranges over the network. The
  // switch waits for a pause so playback never stutters.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !localUrl) {
      return;
    }
    const swap = () => {
      const at = audio.currentTime;
      const restore = () => {
        audio.currentTime = at;
      };
      audio.addEventListener('loadedmetadata', restore, { once: true });
      audio.src = localUrl;
    };
    if (audio.paused) {
      swap();
      return;
    }
    audio.addEventListener('pause', swap, { once: true });
    return () => audio.removeEventListener('pause', swap);
  }, [localUrl]);

  // While playing, one animation-frame loop moves the playhead, the
  // overview marker and the clock, skips cuts, stops a selection preview at
  // its end, and pages the view to follow playback.
  useEffect(() => {
    const audio = audioRef.current;
    if (!playing || !audio) {
      return;
    }
    let frame = 0;
    const tick = () => {
      const state = live.current;
      let t = audio.currentTime;
      const range = state.selection;
      if (state.previewing && range && t >= range.end) {
        audio.pause();
        audio.currentTime = range.end;
        t = range.end;
        setPreviewing(false);
      } else if (state.skipCuts && !state.previewing) {
        const cut = state.editList.cuts.find((c) => t >= c.start && t < c.end);
        if (cut) {
          audio.currentTime = cut.end;
          t = cut.end;
        }
      }
      if (clockRef.current) {
        clockRef.current.textContent = formatClock(t, MS);
      }
      const followed = followPlayhead(state.view, duration, t, minSpan);
      if (followed !== state.view) {
        setView(followed);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, duration, minSpan]);

  const currentTime = () => audioRef.current?.currentTime ?? pausedAt;

  const seek = (sec: number) => {
    const audio = audioRef.current;
    const t = Math.max(0, Math.min(duration, sec));
    if (audio) {
      audio.currentTime = t;
    }
    setPausedAt(t);
    setView((current) => followPlayhead(current, duration, t, minSpan));
  };

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) {
      return;
    }
    setPreviewing(false);
    if (audio.paused) {
      void audio.play().catch(() => undefined);
    } else {
      audio.pause();
    }
  };

  const previewSelection = () => {
    const audio = audioRef.current;
    if (!audio || !selection) {
      return;
    }
    setPreviewing(true);
    audio.currentTime = selection.start;
    void audio.play().catch(() => undefined);
  };

  const snap = (sec: number) => {
    if (!snapToZero || !data) {
      return sec;
    }
    // Up to 10 ms away, but never more than 1% of what is on screen, so a
    // deep zoom doesn't jump the edge visibly.
    const radius = Math.max(
      1,
      Math.min(
        data.sampleRate * 0.01,
        ((view.end - view.start) * data.sampleRate) / 100,
      ),
    );
    const sample = nearestZeroCrossing(data, sec * data.sampleRate, radius);
    if (sample !== null) {
      return sample / data.sampleRate;
    }
    if (data.exact) {
      return sec;
    }
    return (
      nearestListedCrossing(zeroCrossings, sec, radius / data.sampleRate) ?? sec
    );
  };

  const cutSelection = () => {
    if (!selection || selection.end - selection.start < MIN_REGION_SEC) {
      return;
    }
    onChange({ ...editList, cuts: mergeCuts([...editList.cuts, selection]) });
    setSelection(null);
    toast.info(i18n.t('studio:toasts.cutMarked'));
  };

  const trimToSelection = () => {
    if (!selection) {
      return;
    }
    onChange({
      ...editList,
      cuts: trimToRange(
        editList.cuts,
        editList.sourceDuration,
        selection.start,
        selection.end,
      ),
    });
    toast.info(i18n.t('studio:toasts.trimmedToSelection'));
  };

  const trimSilence = () => {
    if (!data || duration <= 0) {
      toast.info(i18n.t('studio:toasts.noWaveformLoaded'));
      return;
    }
    const range = audibleRange(data);
    if (!range) {
      toast.info(i18n.t('studio:toasts.wholeFileBelowSilence'));
      return;
    }
    const start = range.start / data.sampleRate;
    const end = range.end / data.sampleRate;
    const found = [
      ...(start > 0.05 ? [{ start: 0, end: start }] : []),
      ...(duration - end > 0.05 ? [{ start: end, end: duration }] : []),
    ];
    if (found.length === 0) {
      toast.info(i18n.t('studio:toasts.noLeadingTrailingSilence'));
      return;
    }
    onChange({ ...editList, cuts: mergeCuts([...editList.cuts, ...found]) });
    toast.success(i18n.t('studio:toasts.trimmedSilence'));
  };

  const addFade = (type: 'in' | 'out') => {
    if (!selection || selection.end - selection.start < MIN_REGION_SEC) {
      return;
    }
    if (
      editList.cuts.some(
        (c) => selection.start >= c.start && selection.start < c.end,
      )
    ) {
      toast.error(i18n.t('studio:toasts.fadeCannotStartInCut'));
      return;
    }
    onChange({
      ...editList,
      fades: [
        ...editList.fades,
        {
          type,
          at: selection.start,
          duration: selection.end - selection.start,
          curve: 'tri' as const,
        },
      ].sort((a, b) => a.at - b.at),
    });
    toast.info(i18n.t('studio:toasts.fadeAdded', { type }));
  };

  const addMarker = () => {
    const t = currentTime();
    const existing = editList.markers ?? [];
    if (existing.some((m) => Math.abs(m.at - t) < MS)) {
      return;
    }
    onChange({
      ...editList,
      markers: [...existing, { at: t }].sort((a, b) => a.at - b.at),
    });
  };

  const zoomBy = (factor: number) => {
    const t = currentTime();
    const anchor =
      t >= view.start && t <= view.end ? t : (view.start + view.end) / 2;
    setView(zoomAt(view, duration, anchor, factor, minSpan));
  };

  const showRange = (range: Range) => {
    setSelection(range);
    setView(viewForRange(range, duration, minSpan));
  };

  const ask = (next: Confirm) => setConfirm(next);

  const markSelectionEdge = (edge: 'start' | 'end') => {
    const next = selectionWithEdge(selection, edge, currentTime(), duration);
    if (next) {
      setSelection(next);
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    const span = view.end - view.start;
    const actions: Record<string, () => void> = {
      ' ': togglePlay,
      p: previewSelection,
      ArrowLeft: () => seek(currentTime() - span / (event.shiftKey ? 10 : 100)),
      ArrowRight: () =>
        seek(currentTime() + span / (event.shiftKey ? 10 : 100)),
      Home: () => seek(0),
      End: () => seek(duration),
      '+': () => zoomBy(0.5),
      '=': () => zoomBy(0.5),
      '-': () => zoomBy(2),
      '0': () => setView({ start: 0, end: duration }),
      z: () => selection && setView(viewForRange(selection, duration, minSpan)),
      Delete: cutSelection,
      Backspace: cutSelection,
      t: trimToSelection,
      i: () => addFade('in'),
      o: () => addFade('out'),
      m: addMarker,
      Escape: () => setSelection(null),
      '[': () => markSelectionEdge('start'),
      ']': () => markSelectionEdge('end'),
    };
    const action = actions[event.key] ?? actions[event.key.toLowerCase()];
    if (action) {
      event.preventDefault();
      action();
    }
  };

  const isZoomed = view.start > 0 || view.end < duration;
  const noteKey =
    status in STATUS_NOTE_KEY
      ? STATUS_NOTE_KEY[status as keyof typeof STATUS_NOTE_KEY]
      : undefined;
  const note = noteKey ? t(noteKey) : undefined;

  return (
    <>
      <StudioPanel className="!p-0">
        <WaveformToolbar
          playing={playing}
          hasSelection={selection !== null}
          hasCuts={editList.cuts.length > 0}
          isZoomed={isZoomed}
          canUndo={canUndo}
          canRedo={canRedo}
          snapToZero={snapToZero}
          skipCuts={skipCuts}
          onTogglePlay={togglePlay}
          onPreviewSelection={previewSelection}
          onUndo={onUndo}
          onRedo={onRedo}
          onCut={cutSelection}
          onTrim={trimToSelection}
          onTrimSilence={trimSilence}
          onFadeIn={() => addFade('in')}
          onFadeOut={() => addFade('out')}
          onClearCuts={() =>
            ask({
              title: t('studio:waveformEditorMore.clearAllCuts'),
              description: t(
                'studio:waveformEditorLabels.removesAllLengthCutS',
                {
                  length: editList.cuts.length,
                },
              ),
              confirmLabel: t('studio:waveformEditorMore.clearCuts'),
              run: () => {
                onChange({ ...editList, cuts: [] });
                toast.success(i18n.t('studio:toasts.cutsCleared'));
              },
            })
          }
          onClearSelection={() => setSelection(null)}
          onSelectionStart={() => markSelectionEdge('start')}
          onSelectionEnd={() => markSelectionEdge('end')}
          onAddMarker={addMarker}
          onZoomIn={() => zoomBy(0.5)}
          onZoomOut={() => zoomBy(2)}
          onZoomToSelection={() =>
            selection && setView(viewForRange(selection, duration, minSpan))
          }
          onZoomFit={() => setView({ start: 0, end: duration })}
          onSnapChange={setSnapToZero}
          onSkipCutsChange={setSkipCuts}
        />

        <div className="p-5 sm:p-6">
          <EditorWaveSurfer
            peaks={data}
            durationSec={duration}
            media={audioEl}
            playhead={pausedAt}
            selection={selection}
            onSeek={seek}
            onSelect={setSelection}
            view={view}
            onViewChange={setView}
            snap={snap}
            cuts={editList.cuts}
            fades={editList.fades}
            markers={markers}
            onKeyDown={onKeyDown}
            onFallback={onWaveSurferFallback}
          />

          {simpleWaveform ? (
            <p
              className="text-foreground-secondary mt-2 text-xs"
              data-testid="waveform-simple-note"
            >
              {t('studio:waveformEditor.wavesurferFailed')}
            </p>
          ) : null}
          <div className="text-foreground-secondary mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs">
            <span>
              <span ref={clockRef}>{formatClock(pausedAt, MS)}</span> /{' '}
              {formatClock(duration, MS)}
            </span>
            <span>
              {t('studio:waveformEditorBatch30.kept', {
                time: formatClock(kept, MS),
              })}
            </span>
            <span>
              {t('studio:waveformEditorBatch30.cuts', {
                count: editList.cuts.length,
              })}
            </span>
            <span>
              {t('studio:waveformEditorBatch30.view', {
                time: formatClock(view.end - view.start, MS),
              })}
              {data ? ` · ${data.sampleRate / 1000} kHz` : ''}
              {data?.exact ? ` · ${data.channels.length} ch` : ''}
            </span>
            {selection && (
              <span>
                {t('studio:waveformEditorBatch30.selectionRange', {
                  start: formatClock(selection.start, MS),
                  end: formatClock(selection.end, MS),
                  length: formatClock(selection.end - selection.start, MS),
                })}
              </span>
            )}
          </div>
          <p
            className="sr-only"
            role="status"
            data-testid="selection-announcement"
          >
            {selection
              ? t('studio:waveformEditorBatch30.selectionAnnouncement', {
                  start: formatClock(selection.start, MS),
                  end: formatClock(selection.end, MS),
                })
              : t('studio:waveformEditorBatch30.noSelection')}
          </p>
          {effectsBlocked ? (
            <Alert
              tone="warning"
              className="mt-2"
              data-testid="effects-preview-blocked"
            >
              {t('studio:waveformEditor.effectsArenTHeardIn')}
            </Alert>
          ) : null}
          <details
            className="text-foreground-secondary mt-1 text-xs"
            data-testid="waveform-preview-notes"
          >
            <summary className="hover:text-foreground w-fit cursor-pointer">
              {t('studio:waveformEditorBatch30.aboutThisPreview')}
            </summary>
            <div className="mt-1 flex max-w-prose flex-col gap-1">
              {note ? <p>{note}</p> : null}
              <p>{t('studio:waveformEditorBatch30.zoomHelp')}</p>
            </div>
          </details>

          <RegionList
            cuts={editList.cuts}
            fades={editList.fades}
            markers={markers}
            onShowRange={showRange}
            onSeek={seek}
            onRemoveCut={(index) =>
              ask({
                title: t('studio:waveformEditorMore.removeThisCut'),
                description: t(
                  'studio:waveformEditorBatch30.removeCutDescription',
                ),
                confirmLabel: t('studio:waveformEditorMore.removeCut'),
                run: () =>
                  onChange({
                    ...editList,
                    cuts: editList.cuts.filter((_, i) => i !== index),
                  }),
              })
            }
            onRemoveFade={(index) =>
              ask({
                title: t('studio:waveformEditorMore.removeThisFade'),
                description: t('studio:waveformEditorMore.youCanUndoThis'),
                confirmLabel: t('studio:waveformEditorMore.removeFade'),
                run: () =>
                  onChange({
                    ...editList,
                    fades: editList.fades.filter((_, i) => i !== index),
                  }),
              })
            }
            onRemoveMarker={(index) =>
              ask({
                title: t('studio:waveformEditorMore.removeThisMarker'),
                description: t('studio:waveformEditorMore.youCanUndoThis'),
                confirmLabel: t('studio:waveformEditorMore.removeMarker'),
                run: () =>
                  onChange({
                    ...editList,
                    markers: (editList.markers ?? []).filter(
                      (_, i) => i !== index,
                    ),
                  }),
              })
            }
            onClearMarkers={() =>
              ask({
                title: t('studio:waveformEditorMore.clearAllMarkers'),
                description: t('studio:waveformEditorMore.youCanUndoThis'),
                confirmLabel: t('studio:waveformEditorMore.clearMarkers'),
                run: () => onChange({ ...editList, markers: [] }),
              })
            }
          />
        </div>
      </StudioPanel>
      <audio ref={bindAudio} preload="metadata" className="hidden" />
      <ConfirmDialog
        isOpen={confirm !== null}
        title={confirm?.title ?? ''}
        description={confirm?.description ?? ''}
        confirmLabel={confirm?.confirmLabel}
        destructive
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          confirm?.run();
          setConfirm(null);
        }}
      />
    </>
  );
}
