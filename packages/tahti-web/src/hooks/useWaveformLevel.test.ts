// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { usePlayerStore } from '../stores/playerStore';
import { useWaveformLevel } from './useWaveformLevel';

function fakeAnalyser(value: number): AnalyserNode {
  return {
    frequencyBinCount: 128,
    getByteFrequencyData: (data: Uint8Array) => data.fill(value),
  } as unknown as AnalyserNode;
}

describe('useWaveformLevel', () => {
  afterEach(() => {
    usePlayerStore.setState({ analyser: null, status: 'idle' });
  });

  it('reads the analyser loudness while this track plays', () => {
    usePlayerStore.setState({ analyser: fakeAnalyser(90), status: 'playing' });
    const { result } = renderHook(() => useWaveformLevel(true));
    expect(result.current?.()).toBeCloseTo(0.5, 2);
  });

  it('is off for other tracks, while paused, and without an analyser', () => {
    usePlayerStore.setState({ analyser: fakeAnalyser(90), status: 'playing' });
    expect(renderHook(() => useWaveformLevel(false)).result.current).toBeNull();
    usePlayerStore.setState({ status: 'paused' });
    expect(renderHook(() => useWaveformLevel(true)).result.current).toBeNull();
    usePlayerStore.setState({ analyser: null, status: 'playing' });
    expect(renderHook(() => useWaveformLevel(true)).result.current).toBeNull();
  });
});
