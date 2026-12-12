// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { TahtiPlayable } from '../api/types';
import { crossfades, hasNextTrack } from '../hooks/useCrossfade';
import { usePlaybackPrefsStore } from '../stores/playbackPrefsStore';
import { usePlayerStore } from '../stores/playerStore';
import { AudioEngine } from './AudioEngine';

const playable = (id: string): TahtiPlayable => ({
  id: `sound:${id}`,
  kind: 'sound',
  title: id,
  artist: 'Artist',
  streamUrl: `https://cdn.example/${id}.mp3`,
  protocol: 'https',
  durationSec: 180,
});

function playing(audio: HTMLAudioElement, src: string, at: number) {
  const props: Record<string, unknown> = {
    paused: false,
    ended: false,
    currentSrc: src,
    duration: 180,
  };
  for (const [key, value] of Object.entries(props)) {
    Object.defineProperty(audio, key, { configurable: true, value });
  }
  audio.currentTime = at;
}

let play: ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.useFakeTimers();
  play = vi.fn(() => Promise.resolve());
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(play);
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(
    () => undefined,
  );
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(
    () => undefined,
  );
  usePlayerStore.getState().clearQueue();
  usePlayerStore.setState({
    restoredPending: null,
    status: 'idle',
    volume: 0.8,
    fadeLevel: 1,
    muted: false,
    shuffle: false,
    repeatMode: 'off',
  });
  usePlaybackPrefsStore.setState({ crossfadeSeconds: 4 });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function tailElements(main: HTMLAudioElement): HTMLAudioElement[] {
  return (play.mock.contexts as HTMLAudioElement[]).filter((el) => el !== main);
}

describe('AudioEngine crossfade', () => {
  it('keeps the skipped track fading out on a spare element while the next fades in', async () => {
    const { container } = render(<AudioEngine />);
    const main = container.querySelector('audio') as HTMLAudioElement;
    act(() =>
      usePlayerStore.getState().playFromList([playable('a'), playable('b')], 0),
    );
    act(() => usePlayerStore.getState().setStatus('playing'));
    playing(main, 'https://cdn.example/a.mp3', 60);

    act(() => usePlayerStore.getState().next());

    const [tail] = tailElements(main);
    expect(tail?.src).toBe('https://cdn.example/a.mp3');
    expect(tail?.currentTime).toBe(60);
    expect(main.volume).toBe(0);

    act(() => usePlayerStore.getState().setStatus('playing'));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1600);
    });
    expect(main.volume).toBeCloseTo(0.8);
    expect(tail?.volume).toBe(0);
    expect(tail?.getAttribute('src')).toBeNull();
  });

  it('starts the next track early near the end of a track', () => {
    const { container } = render(<AudioEngine />);
    const main = container.querySelector('audio') as HTMLAudioElement;
    act(() =>
      usePlayerStore.getState().playFromList([playable('a'), playable('b')], 0),
    );
    act(() => usePlayerStore.getState().setStatus('playing'));
    playing(main, 'https://cdn.example/a.mp3', 177);

    act(() => {
      main.dispatchEvent(new Event('timeupdate'));
    });

    expect(usePlayerStore.getState().currentId).toBe('sound:b');
    expect(tailElements(main)[0]?.currentTime).toBe(177);
  });

  it('does nothing when crossfade is off', () => {
    usePlaybackPrefsStore.setState({ crossfadeSeconds: 0 });
    const { container } = render(<AudioEngine />);
    const main = container.querySelector('audio') as HTMLAudioElement;
    act(() =>
      usePlayerStore.getState().playFromList([playable('a'), playable('b')], 0),
    );
    act(() => usePlayerStore.getState().setStatus('playing'));
    playing(main, 'https://cdn.example/a.mp3', 177);
    act(() => {
      main.dispatchEvent(new Event('timeupdate'));
    });
    expect(usePlayerStore.getState().currentId).toBe('sound:a');
    act(() => usePlayerStore.getState().next());
    expect(tailElements(main)).toHaveLength(0);
  });
});

describe('crossfade rules', () => {
  it('only crossfades uploaded tracks', () => {
    expect(crossfades(playable('a'))).toBe(true);
    expect(crossfades({ ...playable('a'), kind: 'radio' })).toBe(false);
    expect(crossfades({ ...playable('a'), protocol: 'hls' })).toBe(false);
  });

  it('knows when there is a different track to move on to', () => {
    const queue = [{ id: 'a' }, { id: 'b' }] as never;
    const base = { queue, shuffle: false, repeatMode: 'off' as const };
    expect(hasNextTrack({ ...base, currentId: 'a' })).toBe(true);
    expect(hasNextTrack({ ...base, currentId: 'b' })).toBe(false);
    expect(hasNextTrack({ ...base, currentId: 'b', repeatMode: 'all' })).toBe(
      true,
    );
    expect(hasNextTrack({ ...base, currentId: 'a', repeatMode: 'one' })).toBe(
      false,
    );
  });
});
