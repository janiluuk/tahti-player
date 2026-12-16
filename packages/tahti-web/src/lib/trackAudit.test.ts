import { describe, expect, it } from 'vitest';

import { createDefaultEditList } from '../api/studio-types';
import {
  applyAuditFixes,
  auditIssues,
  clippingLevel,
  fixFor,
  integratedLoudness,
  loudnessStats,
  measureTrack,
  metricTone,
  peaksOf,
  previewAuditFixes,
  truePeak,
} from './trackAudit';

const RATE = 48000;

function sine(
  seconds: number,
  amplitude: number,
  freq = 1000,
  rate = RATE,
): Float32Array {
  const out = new Float32Array(Math.round(seconds * rate));
  for (let i = 0; i < out.length; i++) {
    out[i] = amplitude * Math.sin((2 * Math.PI * freq * i) / rate);
  }
  return out;
}

function withSilence(
  signal: Float32Array,
  leadSec: number,
  tailSec: number,
): Float32Array {
  const lead = Math.round(leadSec * RATE);
  const tail = Math.round(tailSec * RATE);
  const out = new Float32Array(lead + signal.length + tail);
  out.set(signal, lead);
  return out;
}

describe('integratedLoudness', () => {
  it('reads a full-scale 1 kHz stereo sine near −0.7 LUFS + 3 dB', () => {
    const tone = sine(5, 1);
    const lufs = integratedLoudness([tone, tone], RATE)!;
    expect(lufs).toBeGreaterThan(-0.5);
    expect(lufs).toBeLessThan(0.8);
  });

  it('drops 20 dB for a tone at a tenth of the amplitude', () => {
    const loud = integratedLoudness([sine(5, 1)], RATE)!;
    const quiet = integratedLoudness([sine(5, 0.1)], RATE)!;
    expect(loud - quiet).toBeCloseTo(20, 0);
  });

  it('is null for silence', () => {
    expect(integratedLoudness([new Float32Array(RATE * 2)], RATE)).toBeNull();
  });
});

describe('truePeak', () => {
  it('finds a peak between samples above the sample peak', () => {
    const tone = sine(1, 0.9, RATE / 4 - 10);
    let samplePeak = 0;
    for (const v of tone) {
      samplePeak = Math.max(samplePeak, Math.abs(v));
    }
    expect(truePeak([tone])).toBeGreaterThanOrEqual(samplePeak);
  });
});

describe('measureTrack and auditIssues', () => {
  it('flags a quiet track with silence at both ends', () => {
    const track = withSilence(sine(6, 0.05), 2, 3);
    const metrics = measureTrack([track], RATE);
    expect(metrics.leadingSilenceSec).toBeCloseTo(2, 1);
    expect(metrics.trailingSilenceSec).toBeCloseTo(3, 1);
    const kinds = auditIssues(metrics).map((issue) => issue.kind);
    expect(kinds).toEqual(['too-quiet', 'leading-silence', 'trailing-silence']);
  });

  it('flags clipping and hot peaks on a squared-off signal', () => {
    const tone = sine(4, 1.5).map((v) => Math.max(-1, Math.min(1, v)));
    const metrics = measureTrack([tone], RATE);
    expect(metrics.clippedSamples).toBeGreaterThan(0);
    const kinds = auditIssues(metrics).map((issue) => issue.kind);
    expect(kinds).toContain('clipping');
    expect(kinds).toContain('peaks-hot');
  });

  it('counts separate clipped runs as clip events', () => {
    const track = new Float32Array(RATE).fill(0.1);
    track.set([1, 1, 1], 100);
    track.set([-1, -1], 5000);
    track[9000] = 1;
    const metrics = measureTrack([track], RATE);
    expect(metrics.clipEvents).toBe(2);
    expect(metrics.clippedSamples).toBe(5);
  });

  it('grades a few overs as minor and steady clipping as heavy', () => {
    const minute = {
      durationSec: 180,
      sampleRate: 44100,
      channels: 2,
    };
    expect(clippingLevel({ ...minute, clippedSamples: 0, clipEvents: 0 })).toBe(
      'none',
    );
    expect(
      clippingLevel({ ...minute, clippedSamples: 12, clipEvents: 4 }),
    ).toBe('minor');
    expect(
      clippingLevel({ ...minute, clippedSamples: 400, clipEvents: 120 }),
    ).toBe('heavy');
    expect(
      clippingLevel({ ...minute, clippedSamples: 5000, clipEvents: 3 }),
    ).toBe('heavy');
    const squared = sine(4, 1.5).map((v) => Math.max(-1, Math.min(1, v)));
    const issue = auditIssues(measureTrack([squared], RATE)).find(
      (i) => i.kind === 'clipping',
    );
    expect(issue).toMatchObject({ kind: 'clipping', heavy: true });
  });

  it('grades each metric against its target', () => {
    const clean = measureTrack([sine(40, 0.25)], RATE);
    const at = (patch: Partial<typeof clean>) => ({ ...clean, ...patch });
    expect(metricTone('loudness', at({ integratedLufs: -14 }))).toBe('good');
    expect(metricTone('loudness', at({ integratedLufs: -17 }))).toBe('warn');
    expect(metricTone('loudness', at({ integratedLufs: -24 }))).toBe('bad');
    expect(metricTone('loudness', at({ integratedLufs: null }))).toBe(
      'neutral',
    );
    expect(metricTone('truePeak', at({ truePeakDbtp: -1.5 }))).toBe('good');
    expect(metricTone('truePeak', at({ truePeakDbtp: -0.5 }))).toBe('warn');
    expect(metricTone('truePeak', at({ truePeakDbtp: 0.8 }))).toBe('bad');
    expect(metricTone('leading', at({ leadingSilenceSec: 0.2 }))).toBe('good');
    expect(metricTone('leading', at({ leadingSilenceSec: 1 }))).toBe('warn');
    expect(metricTone('leading', at({ leadingSilenceSec: 4 }))).toBe('bad');
    expect(metricTone('range', at({ loudnessRangeLu: 8 }))).toBe('good');
    expect(metricTone('range', at({ loudnessRangeLu: 2.5 }))).toBe('warn');
    expect(metricTone('range', at({ loudnessRangeLu: 1 }))).toBe('bad');
    expect(
      metricTone('range', at({ loudnessRangeLu: 1, durationSec: 10 })),
    ).toBe('neutral');
    expect(metricTone('mono', at({ monoDropDb: 1 }))).toBe('good');
    expect(metricTone('mono', at({ monoDropDb: 8 }))).toBe('bad');
    expect(
      metricTone('clipped', at({ clippedSamples: 0, clipEvents: 0 })),
    ).toBe('good');
  });

  it('flags DC offset and abrupt edges', () => {
    const tone = sine(4, 0.3).map((v) => v + 0.05);
    const kinds = auditIssues(measureTrack([tone], RATE)).map((i) => i.kind);
    expect(kinds).toContain('dc-offset');
    expect(kinds).toContain('abrupt-start');
    expect(kinds).toContain('abrupt-end');
  });

  it('says nothing about a track already at the streaming level', () => {
    const fadeIn = sine(4, 0.25);
    for (let i = 0; i < RATE; i++) {
      fadeIn[i]! *= i / RATE;
      fadeIn[fadeIn.length - 1 - i]! *= i / RATE;
    }
    const metrics = measureTrack([fadeIn, fadeIn], RATE);
    expect(auditIssues(metrics)).toEqual([]);
  });

  it('names the fix for each issue', () => {
    expect(fixFor({ kind: 'too-quiet', gainDb: 4 })).toBe('normalize');
    expect(
      fixFor({
        kind: 'clipping',
        clippedSamples: 3,
        clipEvents: 1,
        percent: 0,
        heavy: false,
      }),
    ).toBe('limiter');
    expect(fixFor({ kind: 'leading-silence', seconds: 1 })).toBe('trim');
    expect(fixFor({ kind: 'abrupt-end', levelDbfs: -3 })).toBe('fade-out');
    expect(fixFor({ kind: 'low-sample-rate', sampleRate: 22050 })).toBeNull();
  });
});

describe('applyAuditFixes', () => {
  it('builds one edit list with every chosen fix', () => {
    const track = withSilence(sine(6, 0.05), 2, 3);
    const metrics = measureTrack([track], RATE);
    const base = createDefaultEditList(metrics.durationSec);
    const next = applyAuditFixes(
      base,
      new Set(['normalize', 'trim', 'fade-out', 'limiter', 'dc-filter']),
      metrics,
    );
    expect(next.loudnorm.enabled).toBe(true);
    expect(next.loudnorm.targetLufs).toBe(-14);
    expect(next.cuts).toEqual([
      { start: 0, end: 1.9 },
      { start: 8.1, end: metrics.durationSec },
    ]);
    expect(next.fades.map((f) => f.type)).toEqual(['out']);
    expect(next.limiter.enabled).toBe(true);
    expect(next.filter).toMatchObject({ enabled: true, freq: 20 });
    expect(next.pluginChain).toEqual(['filter', 'limiter']);
    expect(base.cuts).toEqual([]);
  });
});

describe('previewAuditFixes and peaksOf', () => {
  it('trims, raises to the streaming level and stays under the ceiling', () => {
    const track = withSilence(sine(6, 0.05), 2, 3);
    const metrics = measureTrack([track], RATE);
    const preview = previewAuditFixes(
      [track],
      RATE,
      new Set(['trim', 'normalize']),
      metrics,
    );
    const after = measureTrack(preview, RATE);
    expect(after.durationSec).toBeCloseTo(6.2, 1);
    expect(after.integratedLufs!).toBeGreaterThan(-15);
    expect(after.integratedLufs!).toBeLessThan(-13);
    expect(after.samplePeakDbfs).toBeLessThanOrEqual(-1.4);
    expect(track.length).toBe(Math.round(11 * RATE));
  });

  it('removes DC and fades the edges', () => {
    const tone = sine(4, 0.3).map((v) => v + 0.05);
    const metrics = measureTrack([tone], RATE);
    const preview = previewAuditFixes(
      [tone],
      RATE,
      new Set(['dc-filter', 'fade-in', 'fade-out']),
      metrics,
    );
    const kinds = auditIssues(measureTrack(preview, RATE)).map((i) => i.kind);
    expect(kinds).not.toContain('dc-offset');
    expect(kinds).not.toContain('abrupt-start');
    expect(kinds).not.toContain('abrupt-end');
  });

  it('draws peaks on a fixed 0–255 scale', () => {
    const peaks = peaksOf([sine(1, 0.5)], 10);
    expect(peaks.length).toBe(10);
    expect(Math.max(...peaks)).toBeGreaterThan(125);
    expect(Math.max(...peaks)).toBeLessThan(130);
  });
});

describe('loudness range and mono', () => {
  it('flags a mix that cancels in mono', () => {
    const left = sine(4, 0.3, 300);
    const right = left.map((v) => -v);
    const metrics = measureTrack([left, right], RATE);
    expect(metrics.monoCorrelation!).toBeLessThan(-0.99);
    expect(auditIssues(metrics).map((i) => i.kind)).toContain('mono-cancels');
  });

  it('keeps a mono-safe mix quiet', () => {
    const tone = sine(4, 0.3, 300);
    const metrics = measureTrack([tone, tone], RATE);
    expect(metrics.monoDropDb!).toBeCloseTo(0, 1);
  });

  it('measures the spread between quiet and loud passages', () => {
    const quiet = sine(15, 0.04);
    const loud = sine(15, 0.5);
    const track = new Float32Array(quiet.length + loud.length);
    track.set(quiet);
    track.set(loud, quiet.length);
    const flat = loudnessStats([sine(30, 0.3)], RATE).range!;
    const wide = loudnessStats([track], RATE).range!;
    expect(flat).toBeLessThan(1);
    expect(wide).toBeGreaterThan(20);
    expect(
      auditIssues(measureTrack([track], RATE)).map((i) => i.kind),
    ).toContain('wide-dynamics');
  });
});
