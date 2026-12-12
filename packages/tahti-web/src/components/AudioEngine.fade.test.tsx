// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { usePlayerStore } from '../stores/playerStore';
import { AudioEngine } from './AudioEngine';

beforeEach(() => {
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() =>
    Promise.resolve(),
  );
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(
    () => undefined,
  );
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(
    () => undefined,
  );
  usePlayerStore.getState().clearQueue();
  usePlayerStore.setState({ volume: 0.8, fadeLevel: 1, muted: false });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  usePlayerStore.setState({ volume: 0.85, fadeLevel: 1 });
});

describe('AudioEngine fade level', () => {
  it('scales the element volume by the fade level without changing the volume setting', () => {
    const { container } = render(<AudioEngine />);
    const audio = container.querySelector('audio') as HTMLAudioElement;
    expect(audio.volume).toBeCloseTo(0.8);

    act(() => usePlayerStore.setState({ fadeLevel: 0.5 }));
    expect(audio.volume).toBeCloseTo(0.4);
    act(() => usePlayerStore.setState({ fadeLevel: 0 }));
    expect(audio.volume).toBe(0);

    act(() => usePlayerStore.setState({ fadeLevel: 1 }));
    expect(audio.volume).toBeCloseTo(0.8);
    expect(usePlayerStore.getState().volume).toBe(0.8);
  });

  it('fades out before pausing and fades back in on resume', async () => {
    vi.useFakeTimers();
    const pause = vi.mocked(HTMLMediaElement.prototype.pause);
    const { container } = render(<AudioEngine />);
    const audio = container.querySelector('audio') as HTMLAudioElement;
    Object.defineProperty(audio, 'paused', {
      configurable: true,
      value: false,
    });

    act(() => usePlayerStore.setState({ status: 'paused' }));
    expect(pause).not.toHaveBeenCalled();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(150);
    });
    expect(audio.volume).toBeGreaterThan(0);
    expect(audio.volume).toBeLessThan(0.8);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(400);
    });
    expect(pause).toHaveBeenCalledTimes(1);
    expect(audio.volume).toBe(0);

    Object.defineProperty(audio, 'paused', { configurable: true, value: true });
    act(() => usePlayerStore.setState({ status: 'playing' }));
    expect(audio.volume).toBe(0);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(700);
    });
    expect(audio.volume).toBeCloseTo(0.8);
    vi.useRealTimers();
  });

  it('turns a pause fade around when play is pressed again', async () => {
    vi.useFakeTimers();
    const pause = vi.mocked(HTMLMediaElement.prototype.pause);
    const { container } = render(<AudioEngine />);
    const audio = container.querySelector('audio') as HTMLAudioElement;
    Object.defineProperty(audio, 'paused', {
      configurable: true,
      value: false,
    });

    act(() => usePlayerStore.setState({ status: 'paused' }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });
    act(() => usePlayerStore.setState({ status: 'playing' }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(800);
    });
    expect(pause).not.toHaveBeenCalled();
    expect(audio.volume).toBeCloseTo(0.8);
    vi.useRealTimers();
  });
});
