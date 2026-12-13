// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { fetchStationNowPlaying } from '../api/radio-now-playing';
import { fetchRadioShowNowPlaying } from '../api/shows/public-show';
import { usePlayerStore } from '../stores/playerStore';
import {
  usePlayerStationNowPlaying,
  useStationNowPlaying,
} from './useStationNowPlaying';

vi.mock('../api/radio-now-playing', () => ({
  fetchStationNowPlaying: vi.fn(),
}));
vi.mock('../api/shows/public-show', () => ({
  fetchRadioShowNowPlaying: vi.fn(),
}));

const fetchMock = vi.mocked(fetchStationNowPlaying);
const fetchTahtiMock = vi.mocked(fetchRadioShowNowPlaying);

const finnradio = {
  id: 'radio-widget:finnradio',
  title: 'FinnRadio',
  artist: 'Finnish · Indie / Alternative',
  streamUrl: 'https://example.test/finnradio',
};

function setVisibility(state: DocumentVisibilityState) {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state);
  document.dispatchEvent(new Event('visibilitychange'));
}

async function flush(ms = 0) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

describe('usePlayerStationNowPlaying', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    fetchMock.mockReset();
    fetchMock.mockResolvedValue('Usa · Viivi');
    fetchTahtiMock.mockReset();
    fetchTahtiMock.mockResolvedValue({
      data: null,
      show: null,
      meta: { source: 'api' },
    });
    setVisibility('visible');
    usePlayerStore.setState({ status: 'playing' });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
    usePlayerStore.setState({ status: 'idle' });
  });

  it("shows the station's now-playing with its name second", async () => {
    const { result } = renderHook(() => usePlayerStationNowPlaying(finnradio));
    await flush();
    expect(result.current).toEqual({
      title: 'Usa · Viivi',
      artist: 'FinnRadio',
    });
    expect(fetchMock).toHaveBeenCalledWith({
      programmingUrl: 'https://www.finnradio.live/ohjelmaopas',
      streamUrl: 'https://example.test/finnradio',
    });
  });

  it('keeps the playable lines when the station says nothing', async () => {
    fetchMock.mockResolvedValue(null);
    const { result } = renderHook(() => usePlayerStationNowPlaying(finnradio));
    await flush();
    expect(result.current).toBeNull();
  });

  it('asks nothing for a playable that is not a catalog station', async () => {
    const { result } = renderHook(() =>
      usePlayerStationNowPlaying({
        id: 'track:1',
        title: 'Song',
        artist: 'Artist',
      }),
    );
    await flush(60_000);
    expect(result.current).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refreshes every 30 seconds only while the station plays', async () => {
    const { result } = renderHook(() => usePlayerStationNowPlaying(finnradio));
    await flush();
    await flush(30_000);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    act(() => usePlayerStore.setState({ status: 'paused' }));
    await flush(90_000);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.current?.title).toBe('Usa · Viivi');

    act(() => usePlayerStore.setState({ status: 'playing' }));
    await flush();
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('stops refreshing while the tab is hidden', async () => {
    renderHook(() => usePlayerStationNowPlaying(finnradio));
    await flush();
    act(() => setVisibility('hidden'));
    await flush(90_000);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('includes the active Tahti Radio show name alongside the playing track', async () => {
    fetchTahtiMock.mockResolvedValue({
      data: {
        soundId: 's1',
        title: 'Midnight Echoes',
        artistName: 'Northern Lights',
        artistUsername: 'northern-lights',
        artworkUrl: null,
        durationSec: 210,
        startedAt: '2026-12-13T20:00:00Z',
      },
      show: {
        id: 'show-1',
        name: 'Night Ambient',
        description: null,
        coverUrl: null,
        endsAt: '2026-12-13T22:00:00Z',
      },
      meta: { source: 'api' },
    });
    const { result } = renderHook(() =>
      usePlayerStationNowPlaying({
        id: 'radio:tahti-radio',
        kind: 'radio',
        title: 'Tahti Radio LIVE',
        artist: 'Tahti Radio',
        channelSlug: 'tahti-radio',
      }),
    );
    await flush();
    expect(fetchTahtiMock).toHaveBeenCalledWith('tahti-radio');
    expect(result.current).toEqual({
      title: 'Midnight Echoes',
      artist: 'Northern Lights · Night Ambient',
    });
  });
});

describe('useStationNowPlaying', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    fetchMock.mockReset();
    setVisibility('visible');
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('drops a slow answer for a station the caller has left', async () => {
    let answerFirst: (value: string) => void = () => {};
    fetchMock
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            answerFirst = resolve;
          }),
      )
      .mockResolvedValueOnce('Second station');
    const { result, rerender } = renderHook(
      ({ url }) => useStationNowPlaying(null, url),
      { initialProps: { url: 'https://example.test/a' } },
    );
    rerender({ url: 'https://example.test/b' });
    await flush();
    expect(result.current).toBe('Second station');

    await act(async () => answerFirst('First station'));
    expect(result.current).toBe('Second station');
  });

  it('forgets the previous station on change', async () => {
    fetchMock.mockResolvedValueOnce('First station');
    fetchMock.mockReturnValueOnce(new Promise(() => {}));
    const { result, rerender } = renderHook(
      ({ url }) => useStationNowPlaying(null, url),
      { initialProps: { url: 'https://example.test/a' } },
    );
    await flush();
    expect(result.current).toBe('First station');
    rerender({ url: 'https://example.test/b' });
    expect(result.current).toBeNull();
  });
});
