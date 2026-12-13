import { PauseIcon, PlayIcon } from 'lucide-react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, SegmentedControl, Waveform } from '@tahti-player/ui';

import { formatNumber } from '../../../../lib/locale';
import type { TrackAuditMetrics } from '../../../../lib/trackAudit';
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

function Change({
  label,
  unit,
  before,
  after,
}: {
  label: string;
  unit: string;
  before: number | null;
  after: number | null | undefined;
}) {
  return (
    <>
      <dt>{label}</dt>
      <dd>
        {db(before)}
        {after !== undefined ? ` → ${db(after)}` : ''} {unit}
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
        className="text-foreground-secondary grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs"
        data-testid="track-audit-numbers"
      >
        <Change
          label={t('studio:trackAudit.metric.loudness')}
          unit="LUFS"
          before={before.integratedLufs}
          after={after?.integratedLufs}
        />
        <Change
          label={t('studio:trackAudit.metric.truePeak')}
          unit="dBTP"
          before={before.truePeakDbtp}
          after={after?.truePeakDbtp}
        />
        <Change
          label={t('studio:trackAudit.metric.leading')}
          unit="s"
          before={before.leadingSilenceSec}
          after={after?.leadingSilenceSec}
        />
        <Change
          label={t('studio:trackAudit.metric.trailing')}
          unit="s"
          before={before.trailingSilenceSec}
          after={after?.trailingSilenceSec}
        />
        <Change
          label={t('studio:trackAudit.metric.range')}
          unit="LU"
          before={before.loudnessRangeLu}
          after={after?.loudnessRangeLu}
        />
        <Change
          label={t('studio:trackAudit.metric.mono')}
          unit="dB"
          before={before.monoDropDb}
          after={after?.monoDropDb}
        />
        <dt>{t('studio:trackAudit.metric.clipped')}</dt>
        <dd>
          {before.clippedSamples}
          {after ? ` → ${after.clippedSamples}` : ''}
        </dd>
      </dl>
    </section>
  );
}
