import { PauseIcon, PlayIcon } from 'lucide-react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, cn, SegmentedControl, Waveform } from '@tahti-player/ui';

import { formatNumber } from '../../../../lib/locale';
import {
  metricTone,
  type AuditMetricKey,
  type MetricTone,
  type TrackAuditMetrics,
} from '../../../../lib/trackAudit';
import { useAbPlayer } from './useAbPlayer';
import type { TrackAuditAnalysis, TrackAuditPreview } from './useTrackAudit';

const PEAK_SCALE = 255;

function db(value: number | null): string {
  return value !== null && Number.isFinite(value)
    ? formatNumber(Math.round(value * 10) / 10)
    : '−∞';
}

function fraction(at: number, duration: number): number {
  return duration > 0 ? Math.min(1, Math.max(0, at / duration)) : 0;
}

const TONE_TEXT: Record<MetricTone, string> = {
  good: 'text-accent-green-strong',
  warn: 'text-accent-yellow-strong',
  bad: 'text-accent-red-strong',
  neutral: 'text-foreground-secondary',
};

const TONE_DOT: Record<MetricTone, string> = {
  good: 'bg-accent-green',
  warn: 'bg-accent-yellow',
  bad: 'bg-accent-red',
  neutral: 'bg-border',
};

function ToneLabel({ tone }: { tone: MetricTone }) {
  const { t } = useTranslation(['studio']);
  if (tone === 'neutral') {
    return <span />;
  }
  return (
    <span
      className={cn('flex items-center gap-1.5 font-medium', TONE_TEXT[tone])}
      data-tone={tone}
    >
      <span
        aria-hidden
        className={cn('size-2 shrink-0 rounded-full', TONE_DOT[tone])}
      />
      {t(`studio:trackAudit.tone.${tone}`)}
    </span>
  );
}

function Change({
  metric,
  label,
  unit,
  before,
  after,
  format,
}: {
  metric: AuditMetricKey;
  label: string;
  unit: string;
  before: TrackAuditMetrics;
  after: TrackAuditMetrics | undefined;
  format: (metrics: TrackAuditMetrics) => string;
}) {
  const beforeTone = metricTone(metric, before);
  const afterTone = after ? metricTone(metric, after) : null;
  return (
    <>
      <dt>{label}</dt>
      <dd data-testid={`track-audit-metric-${metric}`}>
        <span className={cn('font-medium', TONE_TEXT[beforeTone])}>
          {format(before)}
        </span>
        {after && afterTone ? (
          <>
            {' → '}
            <span className={cn('font-medium', TONE_TEXT[afterTone])}>
              {format(after)}
            </span>
          </>
        ) : null}{' '}
        {unit}
      </dd>
      <dd>
        <ToneLabel tone={afterTone ?? beforeTone} />
      </dd>
    </>
  );
}

/** Original and polished waveforms stacked on one height scale, with an
 * A/B switch on a shared playhead and the before → after numbers. */
export function TrackAuditComparison({
  analysis,
  preview,
  previewing,
}: {
  analysis: TrackAuditAnalysis;
  preview: TrackAuditPreview | null;
  previewing: boolean;
}) {
  const { t } = useTranslation(['studio']);
  const player = useAbPlayer(analysis.buffer, preview);
  const before: TrackAuditMetrics = analysis.metrics;
  const after = preview?.metrics;
  const originalDuration = analysis.buffer.duration;

  return (
    <section
      className="flex flex-col gap-3"
      aria-label={t('studio:trackAudit.compare')}
      data-testid="track-audit-compare"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="icon-sm"
          variant="secondary"
          onClick={player.toggle}
          aria-label={
            player.playing
              ? t('studio:trackAudit.pause')
              : t('studio:trackAudit.play')
          }
          data-testid="track-audit-play"
        >
          {player.playing ? (
            <PauseIcon size={16} aria-hidden />
          ) : (
            <PlayIcon size={16} aria-hidden />
          )}
        </Button>
        <SegmentedControl
          aria-label={t('studio:trackAudit.listenTo')}
          value={player.hasPreview ? player.side : 'a'}
          onChange={player.choose}
          options={[
            { id: 'a', label: t('studio:trackAudit.sideOriginal') },
            ...(player.hasPreview
              ? [
                  {
                    id: 'b' as const,
                    label: t('studio:trackAudit.sidePolished'),
                  },
                ]
              : []),
          ]}
        />
        {previewing ? (
          <span role="status" className="text-foreground-secondary text-xs">
            {t('studio:trackAudit.previewing')}
          </span>
        ) : null}
      </div>
      <div className="flex flex-col gap-1">
        <span className="text-xs font-medium">
          {t('studio:trackAudit.sideOriginal')}
        </span>
        <Waveform
          peaks={analysis.peaks}
          peakScale={PEAK_SCALE}
          durationSec={originalDuration}
          progress={fraction(player.position, originalDuration)}
          onSeek={(f) => player.seek(f * originalDuration)}
          height={48}
          aria-label={t('studio:trackAudit.waveOriginal')}
          data-testid="track-audit-wave-a"
        />
      </div>
      {preview && player.hasPreview ? (
        <div className="flex flex-col gap-1">
          <span className="text-xs font-medium">
            {t('studio:trackAudit.sidePolished')}
          </span>
          <Waveform
            peaks={preview.peaks}
            peakScale={PEAK_SCALE}
            durationSec={player.previewDuration}
            progress={fraction(
              player.position - player.offsetSec,
              player.previewDuration,
            )}
            onSeek={(f) =>
              player.seek(f * player.previewDuration + player.offsetSec)
            }
            height={48}
            aria-label={t('studio:trackAudit.wavePolished')}
            data-testid="track-audit-wave-b"
          />
        </div>
      ) : null}
      <dl
        className="text-foreground-secondary grid grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-1 text-xs"
        data-testid="track-audit-numbers"
      >
        <Change
          metric="loudness"
          label={t('studio:trackAudit.metric.loudness')}
          unit="LUFS"
          before={before}
          after={after}
          format={(m) => db(m.integratedLufs)}
        />
        <Change
          metric="truePeak"
          label={t('studio:trackAudit.metric.truePeak')}
          unit="dBTP"
          before={before}
          after={after}
          format={(m) => db(m.truePeakDbtp)}
        />
        <Change
          metric="leading"
          label={t('studio:trackAudit.metric.leading')}
          unit="s"
          before={before}
          after={after}
          format={(m) => db(m.leadingSilenceSec)}
        />
        <Change
          metric="trailing"
          label={t('studio:trackAudit.metric.trailing')}
          unit="s"
          before={before}
          after={after}
          format={(m) => db(m.trailingSilenceSec)}
        />
        <Change
          metric="range"
          label={t('studio:trackAudit.metric.range')}
          unit="LU"
          before={before}
          after={after}
          format={(m) => db(m.loudnessRangeLu)}
        />
        <Change
          metric="mono"
          label={t('studio:trackAudit.metric.mono')}
          unit="dB"
          before={before}
          after={after}
          format={(m) => db(m.monoDropDb)}
        />
        <Change
          metric="clipped"
          label={t('studio:trackAudit.metric.clipped')}
          unit=""
          before={before}
          after={after}
          format={(m) => formatNumber(m.clippedSamples)}
        />
      </dl>
    </section>
  );
}
