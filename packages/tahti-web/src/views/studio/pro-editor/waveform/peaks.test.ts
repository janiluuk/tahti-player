import { describe, expect, it } from 'vitest';

import {
  audibleRange,
  buildWaveformData,
  nearestListedCrossing,
  nearestZeroCrossing,
  SUMMARY_BLOCK_SIZES,
  waveformFromServerPyramid,
} from './peaks';

function seeded(length: number, seed = 1) {
  let state = seed;
  const out = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    state = (state * 1664525 + 1013904223) % 4294967296;
    out[i] = (state / 4294967296) * 2 - 1;
  }
  return out;
}

function bruteForce(samples: Float32Array, start: number, end: number) {
  let min = Infinity;
  let max = -Infinity;
  for (let i = Math.floor(start); i < Math.ceil(end); i++) {
    min = Math.min(min, samples[i]!);
    max = Math.max(max, samples[i]!);
  }
  return { min, max };
}

describe('buildWaveformData', () => {
  const samples = seeded(300_000);
  const data = buildWaveformData([samples], 48000, true);
  const channel = data.channels[0]!;

  it('builds one summary level per block size, each covering every sample', () => {
    expect(channel.levels.map((level) => level.blockSize)).toEqual([
      ...SUMMARY_BLOCK_SIZES,
    ]);
    for (const level of channel.levels) {
      expect(level.min.length).toBe(
        Math.ceil(samples.length / level.blockSize),
      );
    }
  });

  it('matches a brute-force min/max for blocks at every level', () => {
    for (const level of channel.levels) {
      for (const block of [0, 1, level.min.length - 1]) {
        const start = block * level.blockSize;
        const end = Math.min(samples.length, start + level.blockSize);
        const expected = bruteForce(samples, start, end);
        expect(level.min[block]).toBeCloseTo(expected.min, 6);
        expect(level.max[block]).toBeCloseTo(expected.max, 6);
      }
    }
  });

  it('keeps the raw samples only when asked', () => {
    expect(channel.raw).toBe(samples);
    expect(
      buildWaveformData([samples], 48000, false).channels[0]!.raw,
    ).toBeNull();
  });

  it('computes the mean square for RMS', () => {
    const square = new Float32Array(1024).map((_, i) => (i % 2 ? 0.5 : -0.5));
    const levels = buildWaveformData([square], 48000, true).channels[0]!.levels;
    expect(levels[0]!.meanSq![0]).toBeCloseTo(0.25, 6);
    expect(levels[1]!.meanSq![0]).toBeCloseTo(0.25, 6);
  });

  it('keeps each channel separate', () => {
    const left = new Float32Array(512).fill(0.25);
    const right = new Float32Array(512).fill(-0.75);
    const stereo = buildWaveformData([left, right], 44100, true);
    expect(stereo.channels).toHaveLength(2);
    expect(stereo.channels[1]!.levels[0]!.min[0]).toBe(-0.75);
    expect(stereo.channels[0]!.levels[0]!.max[0]).toBe(0.25);
  });
});

describe('waveformFromServerPyramid', () => {
  it('turns 0-255 absolute peaks into a symmetric mono placeholder, finest level first', () => {
    const data = waveformFromServerPyramid(
      {
        sampleRate: 8000,
        durationSec: 4,
        levels: [
          [255, 0],
          [128, 64, 255, 0],
        ],
      },
      4,
    )!;
    expect(data.exact).toBe(false);
    expect(data.length).toBe(32000);
    const levels = data.channels[0]!.levels;
    expect(levels.map((level) => level.blockSize)).toEqual([8000, 16000]);
    expect(levels[0]!.max[2]).toBe(1);
    expect(levels[0]!.min[2]).toBe(-1);
    expect(levels[0]!.meanSq).toBeNull();
  });

  it('returns null without usable levels', () => {
    expect(
      waveformFromServerPyramid(
        { sampleRate: 8000, durationSec: 4, levels: [[]] },
        4,
      ),
    ).toBeNull();
  });
});

describe('zero crossings', () => {
  it('finds the nearest sign change within the radius', () => {
    const samples = new Float32Array([
      0.5, 0.4, 0.3, -0.2, -0.4, -0.1, 0.2, 0.3,
    ]);
    const data = buildWaveformData([samples], 8, true);
    expect(nearestZeroCrossing(data, 2, 2)).toBe(3);
    expect(nearestZeroCrossing(data, 6, 1)).toBe(6);
    expect(nearestZeroCrossing(data, 0, 1)).toBeNull();
  });

  it('returns null without raw samples', () => {
    const data = buildWaveformData([seeded(1024)], 48000, false);
    expect(nearestZeroCrossing(data, 500, 50)).toBeNull();
  });

  it('snaps to a listed crossing only within the distance', () => {
    expect(nearestListedCrossing([0.1, 0.5, 0.9], 0.52, 0.05)).toBe(0.5);
    expect(nearestListedCrossing([0.1, 0.5, 0.9], 0.7, 0.05)).toBeNull();
    expect(nearestListedCrossing([], 0.7, 1)).toBeNull();
  });
});

describe('audibleRange', () => {
  it('finds where sound starts and ends, with padding', () => {
    const samples = new Float32Array(48000 * 3);
    samples.fill(0.5, 48000, 96000);
    const range = audibleRange(
      buildWaveformData([samples], 48000, true),
      -48,
      0,
    )!;
    expect(range.start).toBe(48000 - (48000 % 256));
    expect(range.end).toBeGreaterThanOrEqual(96000);
    expect(range.end).toBeLessThan(96000 + 256);
  });

  it('returns null for an all-silent file', () => {
    expect(
      audibleRange(buildWaveformData([new Float32Array(4096)], 48000, true)),
    ).toBeNull();
  });
});
