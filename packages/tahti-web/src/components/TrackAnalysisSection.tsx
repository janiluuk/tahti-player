import { ActivityIcon, HandIcon, Undo2Icon } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { i18n, useTranslation, type TFunction } from '@tahti-player/i18n';
import {
  Button,
  Input,
  Loader,
  Waveform as PeaksWaveform,
  Tooltip,
} from '@tahti-player/ui';

import {
  addTap,
  bpmInputError,
  doubleBpm,
  halveBpm,
  tempoFromTaps,
} from '../lib/bpm';
import { barLines, hotCueColor, jumpToPosition } from '../lib/hotCues';
import {
  formatKey,
  keyInputError,
  keyName,
  parseKey,
  type KeyNotation,
} from '../lib/musicalKey';
import type {
  NativeAnalysisDetail,
  NativeHotCue,
  NativeLibraryTrack,
  NativeMemoryCue,
  TahtiNativeLibrary,
} from '../lib/nativeLibrary';
import { useDjPrefsStore } from '../stores/djPrefsStore';
import { FirstBeatEditor } from './FirstBeatEditor';
import { HotCuePads } from './HotCuePads';
import { runAnalysis } from './LocalLibraryAnalysis';
import { MemoryCueList } from './MemoryCueList';

type WaveformProps = {
  peaks: number[];
  /** Track length in seconds; needed to place cues and bar lines. */
  duration?: number;
  cues?: NativeHotCue[];
  /** Bar line positions in seconds; the first one is the grid's first beat. */
  bars?: number[];
  /** Plays the track from that point, in seconds. */
  onSeek?: (seconds: number) => void;
};

const WAVEFORM_HEIGHT = 40;

/** Waveform of the stored peaks, with bar lines and hot cue markers drawn
 * over it; a click plays the track from that point. */
export function Waveform({
  peaks,
  duration = 0,
  cues = [],
  bars = [],
  onSeek,
}: WaveformProps) {
  const { t } = useTranslation(['web', 'library']);
  if (peaks.length === 0) {
    return null;
  }
  const placed = duration > 0;
  const x = (seconds: number) => (seconds / duration) * peaks.length;
  return (
    <div className="relative" data-testid="waveform">
      <PeaksWaveform
        peaks={peaks}
        durationSec={placed ? duration : peaks.length}
        height={WAVEFORM_HEIGHT}
        bold={false}
        reflection={false}
        className="min-h-10"
        onSeek={
          onSeek && placed
            ? (fraction) => onSeek(fraction * duration)
            : undefined
        }
        aria-label={t('library:trackAnalysis.waveform')}
      />
      {placed && (bars.length > 0 || cues.length > 0) ? (
        <svg
          viewBox={`0 0 ${peaks.length} ${WAVEFORM_HEIGHT}`}
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden
        >
          {bars.map((at, index) => (
            <rect
              key={`bar-${index}`}
              data-testid={index === 0 ? 'first-beat-marker' : 'bar-line'}
              x={x(at)}
              y={0}
              width={index === 0 ? 0.8 : 0.4}
              height={WAVEFORM_HEIGHT}
              className={
                index === 0 ? 'text-primary' : 'text-foreground-secondary'
              }
              fill="currentColor"
              opacity={index === 0 ? 0.9 : 0.35}
            />
          ))}
          {cues.map((cue) => (
            <rect
              key={`cue-${cue.slot}`}
              data-testid="hot-cue-marker"
              x={x(cue.position)}
              y={0}
              width={1.5}
              height={WAVEFORM_HEIGHT}
              fill={hotCueColor(cue)}
            />
          ))}
        </svg>
      ) : null}
    </div>
  );
}

const rounded = (value: number) => Math.round(value * 10) / 10;

/** Label/value rows for the analysis, with each value's origin spelled out. */
export function analysisRows(
  detail: NativeAnalysisDetail,
  notation: KeyNotation = 'musical',
  t: TFunction<['web', 'library']> = i18n.getFixedT(null, 'web'),
): Array<{ label: string; value: string }> {
  const showKey = (raw: string) => {
    const shown = formatKey(raw, notation) ?? raw;
    const key = parseKey(raw);
    return notation !== 'musical' && key ? `${shown} · ${keyName(key)}` : shown;
  };
  const conf = (value: number | null) =>
    value === null
      ? ''
      : t('library:trackAnalysisSectionMore.percentSure', {
          percent: Math.round(value * 100),
        });
  const rows: Array<{ label: string; value: string }> = [];
  const bpm =
    detail.userBpm !== null
      ? t('library:trackAnalysisSectionMore.yourCorrection', {
          value: rounded(detail.userBpm),
        })
      : detail.tagBpm !== null
        ? t('library:trackAnalysisSectionMore.fromFileTag', {
            value: rounded(detail.tagBpm),
          })
        : detail.bpmEstimate !== null
          ? t('library:trackAnalysisSectionMore.estimate', {
              value: rounded(detail.bpmEstimate),
              confidence: conf(detail.bpmConfidence),
            })
          : '—';
  const key =
    detail.userKey !== null
      ? t('library:trackAnalysisSectionMore.yourCorrection', {
          value: showKey(detail.userKey),
        })
      : detail.tagKey !== null
        ? t('library:trackAnalysisSectionMore.fromFileTag', {
            value: showKey(detail.tagKey),
          })
        : detail.keyEstimate !== null
          ? t('library:trackAnalysisSectionMore.estimate', {
              value: showKey(detail.keyEstimate),
              confidence: conf(detail.keyConfidence),
            })
          : '—';
  rows.push(
    { label: t('library:trackAnalysisSectionMore.bpm'), value: bpm },
    { label: t('library:trackAnalysisSectionMore.key'), value: key },
  );
  if (detail.energy != null) {
    rows.push({
      label: t('library:beatgrid.energy'),
      value: t('library:beatgrid.energyValue', { value: detail.energy }),
    });
  }
  if (detail.firstBeat != null) {
    rows.push({
      label: t('library:beatgrid.firstBeat'),
      value:
        detail.userFirstBeat != null
          ? t('library:trackAnalysisSectionMore.yourCorrection', {
              value: t('library:beatgrid.seconds', {
                value: detail.userFirstBeat.toFixed(3),
              }),
            })
          : t('library:beatgrid.estimated', {
              value: t('library:beatgrid.seconds', {
                value: detail.firstBeat.toFixed(3),
              }),
            }),
    });
  }
  const replayGain = (gain?: number | null, peak?: number | null) =>
    gain == null
      ? null
      : `${gain > 0 ? '+' : ''}${gain.toFixed(2)} dB${
          peak == null
            ? ''
            : t('library:trackAnalysisSectionMore.peakSuffix', {
                peak: peak.toFixed(3),
              })
        }`;
  const trackGain = replayGain(
    detail.replaygainTrackGain,
    detail.replaygainTrackPeak,
  );
  const albumGain = replayGain(
    detail.replaygainAlbumGain,
    detail.replaygainAlbumPeak,
  );
  if (trackGain) {
    rows.push({
      label: t('library:trackAnalysisSectionMore.replayGainTrack'),
      value: trackGain,
    });
  }
  if (albumGain) {
    rows.push({
      label: t('library:trackAnalysisSectionMore.replayGainAlbum'),
      value: albumGain,
    });
  }
  if (detail.analyzed) {
    rows.push(
      {
        label: t('library:trackAnalysisSectionMore.loudness'),
        value:
          detail.loudnessLufs === null
            ? '—'
            : `${detail.loudnessLufs.toFixed(1)} LUFS`,
      },
      {
        label: t('library:trackAnalysisSectionMore.truePeak'),
        value:
          detail.truePeakDbtp === null
            ? '—'
            : `${detail.truePeakDbtp.toFixed(1)} dBTP`,
      },
    );
  }
  return rows;
}

type Props = {
  library: TahtiNativeLibrary;
  track: NativeLibraryTrack;
  onChanged?: () => void;
  /** Starts the track, for a hot cue jump when it is not playing yet. */
  onPlay?: (track: NativeLibraryTrack) => void;
};

/** Waveform, analysis results, BPM/key correction, beatgrid, hot cues, memory cues and loops for one track. */
export function TrackAnalysisSection({
  library,
  track,
  onChanged,
  onPlay,
}: Props) {
  const { t } = useTranslation(['web', 'library']);
  const [detail, setDetail] = useState<NativeAnalysisDetail | null>(null);
  const [cues, setCues] = useState<NativeHotCue[]>([]);
  const [memoryCues, setMemoryCues] = useState<NativeMemoryCue[]>([]);
  const [bpmText, setBpmText] = useState('');
  const [keyText, setKeyText] = useState('');
  const [busy, setBusy] = useState<'analyze' | 'save' | null>(null);
  const [taps, setTaps] = useState<number[]>([]);
  const notation = useDjPrefsStore((state) => state.keyNotation);
  const bpmError = bpmInputError(bpmText);
  const keyError = keyInputError(keyText);
  const tapped = tempoFromTaps(taps);
  const baseBpm =
    bpmText.trim() !== '' && !bpmError
      ? Number(bpmText)
      : (detail?.bpm ?? null);
  const half = baseBpm ? halveBpm(baseBpm) : null;
  const double = baseBpm ? doubleBpm(baseBpm) : null;

  const tap = () => {
    const next = addTap(taps, performance.now());
    setTaps(next);
    const bpm = tempoFromTaps(next);
    if (bpm !== null) {
      setBpmText(String(bpm));
    }
  };

  const load = useCallback(async () => {
    try {
      const next = await library.analysis.detail(track.id);
      setDetail(next);
      setBpmText(next.userBpm === null ? '' : String(next.userBpm));
      setKeyText(next.userKey ?? '');
      setTaps([]);
    } catch {
      setDetail(null);
    }
  }, [library, track.id]);

  const loadCues = useCallback(async () => {
    try {
      setCues(await library.analysis.hotCues.list(track.id));
    } catch {
      setCues([]);
    }
  }, [library, track.id]);

  const loadMemoryCues = useCallback(async () => {
    try {
      setMemoryCues(await library.analysis.memoryCues.list(track.id));
    } catch {
      setMemoryCues([]);
    }
  }, [library, track.id]);

  const reloadDetail = useCallback(async () => {
    try {
      setDetail(await library.analysis.detail(track.id));
    } catch {
      setDetail(null);
    }
  }, [library, track.id]);

  useEffect(() => {
    setDetail(null);
    setCues([]);
    setMemoryCues([]);
    void load();
    void loadCues();
    void loadMemoryCues();
  }, [load, loadCues, loadMemoryCues]);

  const analyze = async () => {
    setBusy('analyze');
    try {
      await runAnalysis(library, [track.id], true);
      await load();
      onChanged?.();
    } finally {
      setBusy(null);
    }
  };

  const save = async () => {
    if (!detail) {
      return;
    }
    if (bpmError || keyError) {
      return;
    }
    const bpm = bpmText.trim() === '' ? 0 : Number(bpmText);
    setBusy('save');
    try {
      const undo = await library.analysis.setCorrections(
        [track.id],
        bpm,
        keyText.trim(),
      );
      await load();
      onChanged?.();
      toast.success(i18n.t('web:toasts.correctionSaved'), {
        action: {
          label: t('library:trackAnalysisSectionFields.undo'),
          onClick: () => {
            void library.analysis
              .restoreCorrections(undo)
              .then(() => load())
              .then(() => onChanged?.())
              .catch((failure: unknown) =>
                toast.error(
                  failure instanceof Error
                    ? failure.message
                    : t('library:trackAnalysisSectionMore.couldNotUndo'),
                ),
              );
          },
        },
      });
    } catch (failure) {
      toast.error(
        failure instanceof Error
          ? failure.message
          : t('library:trackAnalysisSectionMore.couldNotSave'),
      );
    } finally {
      setBusy(null);
    }
  };

  if (!track.available) {
    return null;
  }
  const dirty =
    detail !== null &&
    (bpmText.trim() !==
      (detail.userBpm === null ? '' : String(detail.userBpm)) ||
      keyText.trim() !== (detail.userKey ?? ''));
  return (
    <section data-testid="track-analysis">
      <h3 className="mb-1 text-sm font-semibold">
        {t('library:trackAnalysis.analysis')}
      </h3>
      {detail?.analyzed ? (
        <Waveform
          peaks={detail.peaks}
          duration={track.duration ?? 0}
          cues={cues}
          bars={
            detail.firstBeat != null && detail.bpm
              ? barLines(detail.firstBeat, detail.bpm, track.duration ?? 0)
              : []
          }
          onSeek={(seconds) =>
            jumpToPosition(track.id, seconds, () => onPlay?.(track))
          }
        />
      ) : null}
      <HotCuePads
        library={library}
        track={track}
        cues={cues}
        onChanged={loadCues}
        onPlay={onPlay}
      />
      <MemoryCueList
        library={library}
        track={track}
        cues={memoryCues}
        onChanged={loadMemoryCues}
        onPlay={onPlay}
      />
      {detail ? (
        <dl className="mt-1 grid grid-cols-[8rem_1fr] gap-x-3 gap-y-1 text-sm">
          {analysisRows(detail, notation, t).map((row) => (
            <div key={row.label} className="contents">
              <dt className="text-foreground-secondary">{row.label}</dt>
              <dd className="min-w-0 break-words">{row.value}</dd>
            </div>
          ))}
          <div className="contents">
            <dt className="text-foreground-secondary">
              {t('library:trackAnalysis.status')}
            </dt>
            <dd>
              {!detail.analyzed
                ? t('library:trackAnalysisSectionBatch32.notAnalyzedYet')
                : detail.stale
                  ? t('library:trackAnalysisSectionBatch32.outOfDate')
                  : t('library:trackAnalysisSectionBatch32.analyzedAt', {
                      date: detail.analyzedAt ?? '',
                    })}
            </dd>
          </div>
        </dl>
      ) : null}
      <p className="text-foreground-secondary mt-1 text-xs">
        {t('library:trackAnalysis.bpmAndKeyAreEstimates')}
      </p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Input
            type="number"
            inputMode="decimal"
            enterKeyHint="done"
            label={t('library:trackAnalysis.yourBpm')}
            placeholder={
              detail?.bpmEstimate ? String(rounded(detail.bpmEstimate)) : ''
            }
            value={bpmText}
            error={bpmError ?? undefined}
            onChange={(event) => setBpmText(event.target.value)}
          />
          <Input
            autoCorrect="off"
            spellCheck={false}
            label={t('library:trackAnalysis.yourKey')}
            placeholder={detail?.keyEstimate ?? 'Am, F#, 8A'}
            value={keyText}
            error={keyError ?? undefined}
            onChange={(event) => setKeyText(event.target.value)}
          />
        </div>
        <div
          className="mt-2 flex flex-wrap items-center gap-1"
          data-testid="bpm-tools"
        >
          <Tooltip
            content={t('library:trackAnalysis.tapAlongWithTheBeat')}
            side="top"
          >
            <Button
              size="sm"
              variant="text"
              className="gap-1.5"
              onClick={tap}
              aria-label={t('library:trackAnalysis.tapTempo')}
            >
              <HandIcon size={14} aria-hidden />
              {t('library:trackAnalysisSectionBatch32.tap')}
            </Button>
          </Tooltip>
          <span
            className="text-foreground-secondary text-xs tabular-nums"
            aria-live="polite"
          >
            {taps.length === 0
              ? t('library:trackAnalysisSectionMore.tapAlongHint')
              : tapped === null
                ? t('library:trackAnalysisSectionMore.keepTapping')
                : t('library:trackAnalysisSectionMore.bpmFromTaps', {
                    bpm: tapped,
                    count: taps.length,
                  })}
          </span>
          <Button
            size="sm"
            variant="text"
            disabled={half === null}
            onClick={() => half !== null && setBpmText(String(half))}
            aria-label={
              half === null
                ? t('library:trackAnalysisSectionMore.halfTempo')
                : t('library:trackAnalysisSectionMore.halfTempoBpm', {
                    bpm: half,
                  })
            }
          >
            ½×
          </Button>
          <Button
            size="sm"
            variant="text"
            disabled={double === null}
            onClick={() => double !== null && setBpmText(String(double))}
            aria-label={
              double === null
                ? t('library:trackAnalysisSectionMore.doubleTempo')
                : t('library:trackAnalysisSectionMore.doubleTempoBpm', {
                    bpm: double,
                  })
            }
          >
            2×
          </Button>
        </div>
        <div className="mt-2 flex flex-wrap gap-1">
          <Button
            size="sm"
            variant="secondary"
            disabled={!dirty || busy !== null || !!bpmError || !!keyError}
            type="submit"
            className="gap-1.5"
          >
            {busy === 'save' ? <Loader size="inline" shape="circle" /> : null}
            {t('library:trackAnalysisText.saveCorrection')}
          </Button>
          <Button
            size="sm"
            variant="text"
            disabled={busy !== null}
            onClick={() => void analyze()}
            className="gap-1.5"
          >
            {busy === 'analyze' ? (
              <Loader size="inline" shape="circle" />
            ) : detail?.analyzed ? (
              <Undo2Icon size={14} aria-hidden />
            ) : (
              <ActivityIcon size={14} aria-hidden />
            )}
            {detail?.analyzed
              ? t('library:trackAnalysisSectionStates.reAnalyze')
              : t('library:trackAnalysisSectionStates.analyze')}
          </Button>
        </div>
      </form>
      {detail ? (
        <FirstBeatEditor
          library={library}
          track={track}
          detail={detail}
          onChanged={reloadDetail}
        />
      ) : null}
    </section>
  );
}
