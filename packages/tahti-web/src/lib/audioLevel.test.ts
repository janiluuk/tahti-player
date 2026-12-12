import { describe, expect, it, vi } from 'vitest';

import { readAudioLevel } from './audioLevel';

describe('readAudioLevel', () => {
  it('returns the resting level when no analyser is attached', () => {
    const data = new Uint8Array(128);
    expect(readAudioLevel(null, data)).toBe(0.22);
  });

  it('averages up to 96 frequency bins normalized by 180', () => {
    const data = new Uint8Array(128);
    const analyser = {
      getByteFrequencyData: vi.fn((arr: Uint8Array) => {
        arr.fill(90, 0, 96);
        arr.fill(255, 96, 128);
      }),
    } as unknown as AnalyserNode;

    const level = readAudioLevel(analyser, data);
    expect(analyser.getByteFrequencyData).toHaveBeenCalledWith(data);
    expect(level).toBeCloseTo(0.5);
  });

  it('uses buffer length when smaller than 96 bins', () => {
    const data = new Uint8Array(4);
    const analyser = {
      getByteFrequencyData: vi.fn((arr: Uint8Array) => {
        arr[0] = 0;
        arr[1] = 180;
        arr[2] = 0;
        arr[3] = 180;
      }),
    } as unknown as AnalyserNode;

    expect(readAudioLevel(analyser, data)).toBeCloseTo(0.5);
  });

  it('clamps loudness to 1 when bins exceed 180', () => {
    const data = new Uint8Array(16);
    const analyser = {
      getByteFrequencyData: vi.fn((arr: Uint8Array) => {
        arr.fill(255);
      }),
    } as unknown as AnalyserNode;

    expect(readAudioLevel(analyser, data)).toBe(1);
  });

  it('returns 0 for silent audio', () => {
    const data = new Uint8Array(32);
    const analyser = {
      getByteFrequencyData: vi.fn((arr: Uint8Array) => {
        arr.fill(0);
      }),
    } as unknown as AnalyserNode;

    expect(readAudioLevel(analyser, data)).toBe(0);
  });
});
