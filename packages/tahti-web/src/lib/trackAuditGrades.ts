import type { TrackAuditMetrics } from './trackAudit';

export const STREAMING_TARGET_LUFS = -14;
export const STREAMING_TARGET_TP = -1;
export const MIN_SILENCE_SEC = 0.5;

const HEAVY_CLIP_RATIO = 1e-4;
const HEAVY_CLIP_EVENTS_PER_MIN = 30;
const HEAVY_CLIP_MIN_EVENTS = 10;

export type ClippingLevel = 'none' | 'minor' | 'heavy';

/** Share of all samples (every channel) that sit in a clipped run. */
export function clippedPercent(
  metrics: Pick<
    TrackAuditMetrics,
    'clippedSamples' | 'durationSec' | 'sampleRate' | 'channels'
  >,
): number {
  const total = metrics.durationSec * metrics.sampleRate * metrics.channels;
  return total > 0 ? (metrics.clippedSamples / total) * 100 : 0;
}

/** Heavy when clipped runs cover at least 0.01 % of the samples or happen
 * 30+ times a minute (at least 10 in all); a few overs are minor. */
export function clippingLevel(
  metrics: Pick<
    TrackAuditMetrics,
    'clippedSamples' | 'clipEvents' | 'durationSec' | 'sampleRate' | 'channels'
  >,
): ClippingLevel {
  if (metrics.clippedSamples <= 0) {
    return 'none';
  }
  const ratio = clippedPercent(metrics) / 100;
  const minutes = metrics.durationSec / 60;
  const perMinute = minutes > 0 ? metrics.clipEvents / minutes : 0;
  const heavy =
    ratio >= HEAVY_CLIP_RATIO ||
    (metrics.clipEvents >= HEAVY_CLIP_MIN_EVENTS &&
      perMinute >= HEAVY_CLIP_EVENTS_PER_MIN);
  return heavy ? 'heavy' : 'minor';
}

export type MetricTone = 'good' | 'warn' | 'bad' | 'neutral';

export type AuditMetricKey =
  | 'loudness'
  | 'truePeak'
  | 'leading'
  | 'trailing'
  | 'range'
  | 'mono'
  | 'clipped';

/** How a measured value sits against its target: good, worth a look, or a
 * problem. Neutral when it cannot be judged (no value, too short). */
export function metricTone(
  key: AuditMetricKey,
  metrics: TrackAuditMetrics,
): MetricTone {
  switch (key) {
    case 'loudness': {
      if (metrics.integratedLufs === null) {
        return 'neutral';
      }
      const gain = STREAMING_TARGET_LUFS - metrics.integratedLufs;
      if (gain > -3 && gain < 2) {
        return 'good';
      }
      if (gain > -5 && gain < 5) {
        return 'warn';
      }
      return 'bad';
    }
    case 'truePeak':
      if (metrics.truePeakDbtp <= STREAMING_TARGET_TP) {
        return 'good';
      }
      return metrics.truePeakDbtp <= 0 ? 'warn' : 'bad';
    case 'leading':
    case 'trailing': {
      const seconds =
        key === 'leading'
          ? metrics.leadingSilenceSec
          : metrics.trailingSilenceSec;
      if (seconds >= metrics.durationSec) {
        return 'neutral';
      }
      if (seconds < MIN_SILENCE_SEC) {
        return 'good';
      }
      return seconds < 2 ? 'warn' : 'bad';
    }
    case 'range': {
      const range = metrics.loudnessRangeLu;
      if (range === null || metrics.durationSec < 30) {
        return 'neutral';
      }
      if (range >= 3 && range <= 20) {
        return 'good';
      }
      return range >= 2 && range <= 25 ? 'warn' : 'bad';
    }
    case 'mono': {
      const drop = metrics.monoDropDb;
      if (drop === null) {
        return 'neutral';
      }
      if (drop < 3) {
        return 'good';
      }
      return drop < 6 ? 'warn' : 'bad';
    }
    case 'clipped': {
      const level = clippingLevel(metrics);
      return level === 'none' ? 'good' : level === 'minor' ? 'warn' : 'bad';
    }
  }
}
