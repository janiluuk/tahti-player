import type { EditList } from '../api/studio-types';
import { addPluginToChain } from '../plugins/audio-fx/chain';
import {
  clippedPercent,
  clippingLevel,
  MIN_SILENCE_SEC,
  STREAMING_TARGET_LUFS,
  STREAMING_TARGET_TP,
} from './trackAuditGrades';

export {
  clippedPercent,
  clippingLevel,
  metricTone,
  STREAMING_TARGET_LUFS,
  STREAMING_TARGET_TP,
  type AuditMetricKey,
  type ClippingLevel,
  type MetricTone,
} from './trackAuditGrades';

const SILENCE_DBFS = -60;
const CLIP_LEVEL = 0.999;
const DC_LIMIT = 0.005;
const FADE_EDGE_DBFS = -30;

export type TrackAuditMetrics = {
  durationSec: number;
  sampleRate: number;
  channels: number;
  integratedLufs: number | null;
  loudnessRangeLu: number | null;
  monoCorrelation: number | null;
  monoDropDb: number | null;
  truePeakDbtp: number;
  samplePeakDbfs: number;
  clippedSamples: number;
  /** Separate runs of two or more full-scale samples. */
  clipEvents: number;
  dcOffset: number;
  leadingSilenceSec: number;
  trailingSilenceSec: number;
  startLevelDbfs: number;
  endLevelDbfs: number;
};

export type TrackAuditIssue =
  | { kind: 'too-quiet'; gainDb: number }
  | { kind: 'too-loud'; gainDb: number }
  | { kind: 'peaks-hot'; truePeakDbtp: number }
  | {
      kind: 'clipping';
      clippedSamples: number;
      clipEvents: number;
      percent: number;
      heavy: boolean;
    }
  | { kind: 'dc-offset'; dcOffset: number }
  | { kind: 'leading-silence'; seconds: number }
  | { kind: 'trailing-silence'; seconds: number }
  | { kind: 'abrupt-start'; levelDbfs: number }
  | { kind: 'abrupt-end'; levelDbfs: number }
  | { kind: 'low-sample-rate'; sampleRate: number }
  | { kind: 'over-compressed'; rangeLu: number }
  | { kind: 'wide-dynamics'; rangeLu: number }
  | { kind: 'mono-cancels'; dropDb: number };

export type TrackAuditFix =
  'normalize' | 'trim' | 'fade-in' | 'fade-out' | 'dc-filter' | 'limiter';

type Biquad = { b0: number; b1: number; b2: number; a1: number; a2: number };

function dbFromAmplitude(value: number): number {
  return value > 0 ? 20 * Math.log10(value) : -Infinity;
}

/** BS.1770 K-weighting at any sample rate: a high shelf (+4 dB above
 * ~1.7 kHz) then a high pass at ~38 Hz. */
function kWeighting(sampleRate: number): [Biquad, Biquad] {
  const shelfF0 = 1681.974450955533;
  const shelfG = 3.999843853973347;
  const shelfQ = 0.7071752369554196;
  const k1 = Math.tan((Math.PI * shelfF0) / sampleRate);
  const vh = 10 ** (shelfG / 20);
  const vb = vh ** 0.4996667741545416;
  const a0s = 1 + k1 / shelfQ + k1 * k1;
  const shelf: Biquad = {
    b0: (vh + (vb * k1) / shelfQ + k1 * k1) / a0s,
    b1: (2 * (k1 * k1 - vh)) / a0s,
    b2: (vh - (vb * k1) / shelfQ + k1 * k1) / a0s,
    a1: (2 * (k1 * k1 - 1)) / a0s,
    a2: (1 - k1 / shelfQ + k1 * k1) / a0s,
  };
  const hpF0 = 38.13547087602444;
  const hpQ = 0.5003270373238773;
  const k2 = Math.tan((Math.PI * hpF0) / sampleRate);
  const a0h = 1 + k2 / hpQ + k2 * k2;
  const highPass: Biquad = {
    b0: 1,
    b1: -2,
    b2: 1,
    a1: (2 * (k2 * k2 - 1)) / a0h,
    a2: (1 - k2 / hpQ + k2 * k2) / a0h,
  };
  return [shelf, highPass];
}

function filterInto(input: Float32Array, f: Biquad, out: Float32Array): void {
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < input.length; i++) {
    const x = input[i]!;
    const y = f.b0 * x + f.b1 * x1 + f.b2 * x2 - f.a1 * y1 - f.a2 * y2;
    out[i] = y;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
  }
}

function kWeightedCumulative(
  channels: Float32Array[],
  sampleRate: number,
): Float64Array[] {
  const length = channels[0]?.length ?? 0;
  const [shelf, highPass] = kWeighting(sampleRate);
  return channels.map((channel) => {
    const a = new Float32Array(length);
    const b = new Float32Array(length);
    filterInto(channel, shelf, a);
    filterInto(a, highPass, b);
    const cumulative = new Float64Array(length + 1);
    for (let i = 0; i < length; i++) {
      cumulative[i + 1] = cumulative[i]! + b[i]! * b[i]!;
    }
    return cumulative;
  });
}

function blockPowers(
  squares: Float64Array[],
  length: number,
  block: number,
  step: number,
): number[] {
  const powers: number[] = [];
  for (let start = 0; start + block <= length; start += step) {
    let power = 0;
    for (const cumulative of squares) {
      power += (cumulative[start + block]! - cumulative[start]!) / block;
    }
    powers.push(power);
  }
  return powers;
}

const toLufs = (power: number) => -0.691 + 10 * Math.log10(power || 1e-20);
const mean = (values: number[]) =>
  values.reduce((sum, v) => sum + v, 0) / values.length;

function gatedIntegrated(powers: number[]): number | null {
  const absolute = powers.filter((p) => toLufs(p) > -70);
  if (absolute.length === 0) {
    return null;
  }
  const relativeGate = toLufs(mean(absolute)) - 10;
  const relative = absolute.filter((p) => toLufs(p) > relativeGate);
  return toLufs(mean(relative.length ? relative : absolute));
}

/** Loudness range (LU) per EBU Tech 3342: 3 s short-term blocks, absolute
 * gate −70 LUFS, relative gate 20 LU below their mean, then the spread
 * between the 10th and 95th percentile. */
function gatedRange(powers: number[]): number | null {
  const absolute = powers.filter((p) => toLufs(p) > -70);
  if (absolute.length < 2) {
    return null;
  }
  const relativeGate = toLufs(mean(absolute)) - 20;
  const levels = absolute
    .filter((p) => toLufs(p) > relativeGate)
    .map(toLufs)
    .sort((a, b) => a - b);
  if (levels.length < 2) {
    return 0;
  }
  const at = (q: number) =>
    levels[Math.min(levels.length - 1, Math.round(q * (levels.length - 1)))]!;
  return at(0.95) - at(0.1);
}

export function loudnessStats(
  channels: Float32Array[],
  sampleRate: number,
): { integrated: number | null; range: number | null } {
  const length = channels[0]?.length ?? 0;
  const block = Math.round(sampleRate * 0.4);
  if (length < block) {
    return { integrated: null, range: null };
  }
  const squares = kWeightedCumulative(channels, sampleRate);
  const step = Math.round(sampleRate * 0.1);
  const shortTerm = Math.round(sampleRate * 3);
  return {
    integrated: gatedIntegrated(blockPowers(squares, length, block, step)),
    range:
      length >= shortTerm
        ? gatedRange(
            blockPowers(
              squares,
              length,
              shortTerm,
              Math.round(sampleRate * 0.1),
            ),
          )
        : null,
  };
}

/** Integrated loudness (LUFS) per BS.1770-4: K-weighted mean square over
 * 400 ms blocks with 75 % overlap, absolute gate at −70 LUFS and relative
 * gate 10 LU below. Null when every block is below the absolute gate. */
export function integratedLoudness(
  channels: Float32Array[],
  sampleRate: number,
): number | null {
  return loudnessStats(channels, sampleRate).integrated;
}

/** How a stereo mix holds up summed to mono (phone speakers, club PA):
 * the L/R correlation and how much quieter the mono sum is. */
export function monoCompatibility(
  channels: Float32Array[],
  sampleRate: number,
  stereoLufs: number | null,
): { correlation: number; monoDropDb: number } | null {
  if (channels.length < 2 || stereoLufs === null) {
    return null;
  }
  const [left, right] = channels as [Float32Array, Float32Array];
  let lr = 0;
  let ll = 0;
  let rr = 0;
  const mono = new Float32Array(left.length);
  for (let i = 0; i < left.length; i++) {
    const l = left[i]!;
    const r = right[i]!;
    lr += l * r;
    ll += l * l;
    rr += r * r;
    mono[i] = (l + r) / 2;
  }
  const correlation = ll > 0 && rr > 0 ? lr / Math.sqrt(ll * rr) : 1;
  const monoLufs = integratedLoudness([mono, mono], sampleRate);
  return {
    correlation,
    monoDropDb: monoLufs === null ? 99 : stereoLufs - monoLufs,
  };
}

/** True peak estimate: 4× oversampling with a short windowed-sinc
 * interpolator between samples, as BS.1770 recommends. */
export function truePeak(channels: Float32Array[]): number {
  const taps = 8;
  const phases = [0.25, 0.5, 0.75].map((frac) => {
    const kernel: number[] = [];
    for (let k = -taps + 1; k <= taps; k++) {
      const x = k - frac;
      const sinc = Math.sin(Math.PI * x) / (Math.PI * x);
      const window = 0.5 + 0.5 * Math.cos((Math.PI * x) / taps);
      kernel.push(sinc * window);
    }
    return kernel;
  });
  let peak = 0;
  for (const channel of channels) {
    for (let i = 0; i < channel.length; i++) {
      const v = Math.abs(channel[i]!);
      if (v > peak) {
        peak = v;
      }
    }
    for (let i = taps; i < channel.length - taps; i++) {
      if (Math.abs(channel[i]!) < peak * 0.7) {
        continue;
      }
      for (const kernel of phases) {
        let sum = 0;
        for (let k = 0; k < kernel.length; k++) {
          sum += kernel[k]! * channel[i - taps + 1 + k]!;
        }
        const v = Math.abs(sum);
        if (v > peak) {
          peak = v;
        }
      }
    }
  }
  return peak;
}

function edgeSilence(
  channels: Float32Array[],
  sampleRate: number,
  fromEnd: boolean,
): number {
  const limit = 10 ** (SILENCE_DBFS / 20);
  const length = channels[0]?.length ?? 0;
  for (let n = 0; n < length; n++) {
    const i = fromEnd ? length - 1 - n : n;
    if (channels.some((channel) => Math.abs(channel[i]!) > limit)) {
      return n / sampleRate;
    }
  }
  return length / sampleRate;
}

function edgeLevel(
  channels: Float32Array[],
  sampleRate: number,
  offsetSec: number,
  fromEnd: boolean,
): number {
  const length = channels[0]?.length ?? 0;
  const window = Math.round(sampleRate * 0.05);
  const offset = Math.round(offsetSec * sampleRate);
  const start = fromEnd
    ? Math.max(0, length - offset - window)
    : Math.min(length, offset);
  let peak = 0;
  for (const channel of channels) {
    for (let i = start; i < Math.min(length, start + window); i++) {
      peak = Math.max(peak, Math.abs(channel[i]!));
    }
  }
  return dbFromAmplitude(peak);
}

export function measureTrack(
  channels: Float32Array[],
  sampleRate: number,
): TrackAuditMetrics {
  const length = channels[0]?.length ?? 0;
  let samplePeak = 0;
  let clipped = 0;
  let clipEvents = 0;
  let sum = 0;
  for (const channel of channels) {
    let run = 0;
    for (let i = 0; i < length; i++) {
      const v = channel[i]!;
      sum += v;
      const a = Math.abs(v);
      if (a > samplePeak) {
        samplePeak = a;
      }
      if (a >= CLIP_LEVEL) {
        run++;
        if (run === 2) {
          clipped += 2;
          clipEvents++;
        } else if (run > 2) {
          clipped++;
        }
      } else {
        run = 0;
      }
    }
  }
  const loudness = loudnessStats(channels, sampleRate);
  const mono = monoCompatibility(channels, sampleRate, loudness.integrated);
  const leading = edgeSilence(channels, sampleRate, false);
  const trailing = edgeSilence(channels, sampleRate, true);
  return {
    durationSec: length / sampleRate,
    sampleRate,
    channels: channels.length,
    integratedLufs: loudness.integrated,
    loudnessRangeLu: loudness.range,
    monoCorrelation: mono?.correlation ?? null,
    monoDropDb: mono?.monoDropDb ?? null,
    truePeakDbtp: dbFromAmplitude(truePeak(channels)),
    samplePeakDbfs: dbFromAmplitude(samplePeak),
    clippedSamples: clipped,
    clipEvents,
    dcOffset: length ? sum / (length * channels.length) : 0,
    leadingSilenceSec: leading,
    trailingSilenceSec: trailing,
    startLevelDbfs: edgeLevel(channels, sampleRate, leading, false),
    endLevelDbfs: edgeLevel(channels, sampleRate, trailing, true),
  };
}

const round1 = (value: number) => Math.round(value * 10) / 10;

/** What to tell the artist, most important first. */
export function auditIssues(metrics: TrackAuditMetrics): TrackAuditIssue[] {
  const issues: TrackAuditIssue[] = [];
  const lufs = metrics.integratedLufs;
  if (lufs !== null) {
    const gain = STREAMING_TARGET_LUFS - lufs;
    if (gain >= 2) {
      issues.push({ kind: 'too-quiet', gainDb: round1(gain) });
    } else if (gain <= -3) {
      issues.push({ kind: 'too-loud', gainDb: round1(gain) });
    }
  }
  const clipping = clippingLevel(metrics);
  if (clipping !== 'none') {
    issues.push({
      kind: 'clipping',
      clippedSamples: metrics.clippedSamples,
      clipEvents: metrics.clipEvents,
      percent: clippedPercent(metrics),
      heavy: clipping === 'heavy',
    });
  }
  if (metrics.truePeakDbtp > STREAMING_TARGET_TP) {
    issues.push({
      kind: 'peaks-hot',
      truePeakDbtp: round1(metrics.truePeakDbtp),
    });
  }
  if (Math.abs(metrics.dcOffset) > DC_LIMIT) {
    issues.push({ kind: 'dc-offset', dcOffset: metrics.dcOffset });
  }
  const hasSound = metrics.leadingSilenceSec < metrics.durationSec;
  if (hasSound && metrics.leadingSilenceSec >= MIN_SILENCE_SEC) {
    issues.push({
      kind: 'leading-silence',
      seconds: round1(metrics.leadingSilenceSec),
    });
  } else if (hasSound && metrics.startLevelDbfs > FADE_EDGE_DBFS) {
    issues.push({
      kind: 'abrupt-start',
      levelDbfs: round1(metrics.startLevelDbfs),
    });
  }
  if (hasSound && metrics.trailingSilenceSec >= MIN_SILENCE_SEC) {
    issues.push({
      kind: 'trailing-silence',
      seconds: round1(metrics.trailingSilenceSec),
    });
  } else if (hasSound && metrics.endLevelDbfs > FADE_EDGE_DBFS) {
    issues.push({
      kind: 'abrupt-end',
      levelDbfs: round1(metrics.endLevelDbfs),
    });
  }
  if (metrics.monoDropDb !== null && metrics.monoDropDb >= 3) {
    issues.push({
      kind: 'mono-cancels',
      dropDb: round1(Math.min(metrics.monoDropDb, 60)),
    });
  }
  if (metrics.loudnessRangeLu !== null && metrics.durationSec >= 30) {
    if (metrics.loudnessRangeLu < 3) {
      issues.push({
        kind: 'over-compressed',
        rangeLu: round1(metrics.loudnessRangeLu),
      });
    } else if (metrics.loudnessRangeLu > 20) {
      issues.push({
        kind: 'wide-dynamics',
        rangeLu: round1(metrics.loudnessRangeLu),
      });
    }
  }
  if (metrics.sampleRate < 44100) {
    issues.push({ kind: 'low-sample-rate', sampleRate: metrics.sampleRate });
  }
  return issues;
}

export function fixFor(issue: TrackAuditIssue): TrackAuditFix | null {
  switch (issue.kind) {
    case 'too-quiet':
    case 'too-loud':
      return 'normalize';
    case 'peaks-hot':
    case 'clipping':
      return 'limiter';
    case 'dc-offset':
      return 'dc-filter';
    case 'leading-silence':
    case 'trailing-silence':
      return 'trim';
    case 'abrupt-start':
      return 'fade-in';
    case 'abrupt-end':
      return 'fade-out';
    default:
      return null;
  }
}

const FADE_SEC = 0.5;

/** One edit list that applies every chosen fix, so the artist gets a
 * single new version. Silence cuts follow the measured edges. */
export function applyAuditFixes(
  base: EditList,
  fixes: ReadonlySet<TrackAuditFix>,
  metrics: TrackAuditMetrics,
): EditList {
  let next: EditList = {
    ...base,
    cuts: [...base.cuts],
    fades: [...base.fades],
  };
  const duration = base.sourceDuration;
  if (fixes.has('trim')) {
    const lead = Math.max(0, metrics.leadingSilenceSec - 0.1);
    const tail = Math.max(0, metrics.trailingSilenceSec - 0.1);
    if (metrics.leadingSilenceSec >= MIN_SILENCE_SEC && lead > 0) {
      next.cuts.push({ start: 0, end: round1(lead) });
    }
    if (metrics.trailingSilenceSec >= MIN_SILENCE_SEC && tail > 0) {
      next.cuts.push({ start: round1(duration - tail), end: duration });
    }
  }
  if (fixes.has('fade-in') && !next.fades.some((f) => f.type === 'in')) {
    next.fades.push({ type: 'in', at: 0, duration: FADE_SEC, curve: 'exp' });
  }
  if (fixes.has('fade-out') && !next.fades.some((f) => f.type === 'out')) {
    next.fades.push({
      type: 'out',
      at: Math.max(0, duration - FADE_SEC),
      duration: FADE_SEC,
      curve: 'exp',
    });
  }
  if (fixes.has('dc-filter')) {
    next = addPluginToChain(next, 'filter');
    next.filter = { ...next.filter, enabled: true, mode: 'highpass', freq: 20 };
  }
  if (fixes.has('limiter')) {
    next = addPluginToChain(next, 'limiter');
    next.limiter = { ...next.limiter, enabled: true, ceilingDb: -1 };
  }
  if (fixes.has('normalize')) {
    next.loudnorm = {
      ...next.loudnorm,
      enabled: true,
      targetLufs: STREAMING_TARGET_LUFS,
      targetTp: -1.5,
    };
  }
  return next;
}

function limitInPlace(
  channels: Float32Array[],
  sampleRate: number,
  ceilingDb: number,
): void {
  const ceiling = 10 ** (ceilingDb / 20);
  const release = Math.exp(-1 / (0.05 * sampleRate));
  const length = channels[0]?.length ?? 0;
  let gain = 1;
  for (let i = 0; i < length; i++) {
    let peak = 0;
    for (const channel of channels) {
      peak = Math.max(peak, Math.abs(channel[i]!));
    }
    const needed = peak * gain > ceiling ? ceiling / peak : 1;
    gain = needed < gain ? needed : 1 - (1 - gain) * release;
    if (peak * gain > ceiling) {
      gain = ceiling / peak;
    }
    for (const channel of channels) {
      channel[i]! *= gain;
    }
  }
}

/** Browser preview of the chosen fixes on the decoded audio, for the A/B
 * view. The released version is rendered on the server; this follows the
 * same order (cuts, filter, gain, limiter, fades) closely enough to hear
 * and measure the difference. */
export function previewAuditFixes(
  channels: Float32Array[],
  sampleRate: number,
  fixes: ReadonlySet<TrackAuditFix>,
  metrics: TrackAuditMetrics,
): Float32Array[] {
  const length = channels[0]?.length ?? 0;
  let start = 0;
  let end = length;
  if (fixes.has('trim')) {
    if (metrics.leadingSilenceSec >= MIN_SILENCE_SEC) {
      start = Math.round(
        Math.max(0, metrics.leadingSilenceSec - 0.1) * sampleRate,
      );
    }
    if (metrics.trailingSilenceSec >= MIN_SILENCE_SEC) {
      end =
        length -
        Math.round(Math.max(0, metrics.trailingSilenceSec - 0.1) * sampleRate);
    }
  }
  const out = channels.map((channel) =>
    channel.slice(start, Math.max(start, end)),
  );
  if (fixes.has('dc-filter')) {
    const rc = 1 / (2 * Math.PI * 20);
    const a = rc / (rc + 1 / sampleRate);
    for (const channel of out) {
      let x1 = channel[0] ?? 0;
      let y1 = 0;
      for (let i = 0; i < channel.length; i++) {
        const x = channel[i]!;
        const y = a * (y1 + x - x1);
        channel[i] = y;
        x1 = x;
        y1 = y;
      }
    }
  }
  if (fixes.has('normalize') && metrics.integratedLufs !== null) {
    const gain = 10 ** ((STREAMING_TARGET_LUFS - metrics.integratedLufs) / 20);
    for (const channel of out) {
      for (let i = 0; i < channel.length; i++) {
        channel[i]! *= gain;
      }
    }
  }
  if (fixes.has('limiter') || fixes.has('normalize')) {
    limitInPlace(out, sampleRate, fixes.has('limiter') ? -1 : -1.5);
  }
  const fadeLength = Math.min(
    Math.round(FADE_SEC * sampleRate),
    out[0]?.length ?? 0,
  );
  for (const channel of out) {
    for (let i = 0; i < fadeLength; i++) {
      const g = (i / fadeLength) ** 2;
      if (fixes.has('fade-in')) {
        channel[i]! *= g;
      }
      if (fixes.has('fade-out')) {
        channel[channel.length - 1 - i]! *= g;
      }
    }
  }
  return out;
}

/** Waveform buckets on a fixed 0–255 scale (255 = full scale), matching
 * the server's stored peaks so two versions can share one height. */
export function peaksOf(channels: Float32Array[], buckets = 480): number[] {
  const length = channels[0]?.length ?? 0;
  if (length === 0) {
    return [];
  }
  const size = Math.max(1, Math.floor(length / buckets));
  const peaks: number[] = [];
  for (let start = 0; start < length; start += size) {
    let peak = 0;
    for (const channel of channels) {
      for (let i = start; i < Math.min(length, start + size); i++) {
        peak = Math.max(peak, Math.abs(channel[i]!));
      }
    }
    peaks.push(Math.round(Math.min(1, peak) * 255));
  }
  return peaks;
}

/** Seconds the trim fix removes from the start, so the A/B playhead can
 * hold the same musical position in both versions. */
export function trimOffsetSec(
  fixes: ReadonlySet<TrackAuditFix>,
  metrics: TrackAuditMetrics,
): number {
  return fixes.has('trim') && metrics.leadingSilenceSec >= MIN_SILENCE_SEC
    ? Math.max(0, metrics.leadingSilenceSec - 0.1)
    : 0;
}

export type AuditEngineRequest =
  | { type: 'load'; channels: Float32Array[]; sampleRate: number }
  | { type: 'preview'; fixes: TrackAuditFix[] };

export type AuditEngineResponse =
  | { type: 'measured'; metrics: TrackAuditMetrics; peaks: number[] }
  | {
      type: 'preview';
      metrics: TrackAuditMetrics;
      peaks: number[];
      channels: Float32Array[];
      offsetSec: number;
    };

/** One analysis session: keeps the decoded audio so previews of
 * different fix choices don't decode or copy it again. */
export function createAuditSession() {
  let source: { channels: Float32Array[]; sampleRate: number } | null = null;
  let measured: TrackAuditMetrics | null = null;
  return (request: AuditEngineRequest): AuditEngineResponse | null => {
    if (request.type === 'load') {
      source = { channels: request.channels, sampleRate: request.sampleRate };
      measured = measureTrack(source.channels, source.sampleRate);
      return {
        type: 'measured',
        metrics: measured,
        peaks: peaksOf(source.channels),
      };
    }
    if (!source || !measured) {
      return null;
    }
    const fixes = new Set(request.fixes);
    const channels = previewAuditFixes(
      source.channels,
      source.sampleRate,
      fixes,
      measured,
    );
    return {
      type: 'preview',
      metrics: measureTrack(channels, source.sampleRate),
      peaks: peaksOf(channels),
      channels,
      offsetSec: trimOffsetSec(fixes, measured),
    };
  };
}
