// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { usePlayerStore } from '../stores/playerStore';
import { useDiscoverTrackPlayback } from './useDiscoverTrackPlayback';

const { fetchTrackDetail } = vi.hoisted(() => ({ fetchTrackDetail: vi.fn() }));
vi.mock('../api/client', () => ({ fetchTrackDetail }));

describe('useDiscoverTrackPlayback', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('keeps the track detail peaks when a top-list row has no stream yet', async () => {
    fetchTrackDetail.mockResolvedValue({
      data: {
        title: 'Polar Static',
        artistName: 'Aino',
        bannerUrl: null,
        audioUrl: 'https://cdn.example/s1.mp3',
        channelSlug: 'aino',
        durationSec: 240,
        peaks: [7, 210, 64],
      },
    });
    const play = vi.fn();
    usePlayerStore.setState({ play, currentId: null, queue: [] });
    const { result } = renderHook(() =>
      useDiscoverTrackPlayback({
        id: 'sound:s1',
        title: 'Polar Static',
        artist: 'Aino',
        channelSlug: 'aino',
      }),
    );
    await act(() => result.current.togglePlay());
    expect(play).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'sound:s1', peaks: [7, 210, 64] }),
    );
  });

  it('queues the rest of a Selects row when the queue is empty', async () => {
    const play = vi.fn();
    usePlayerStore.setState({ play, currentId: null, queue: [] });
    const row = [
      {
        id: 'sound:a',
        title: 'A',
        artist: 'Aino',
        channelSlug: 'aino',
        audioUrl: 'https://cdn.example/a.mp3',
      },
      {
        id: 'sound:b',
        title: 'B',
        artist: 'Aino',
        channelSlug: 'aino',
        audioUrl: 'https://cdn.example/b.mp3',
      },
      {
        id: 'sound:c',
        title: 'C',
        artist: 'Aino',
        channelSlug: 'aino',
        audioUrl: 'https://cdn.example/c.mp3',
      },
    ];
    const { result } = renderHook(() =>
      useDiscoverTrackPlayback(row[0]!, { row }),
    );
    await act(() => result.current.togglePlay());
    expect(play).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'sound:a' }),
      {
        enqueueRest: [
          expect.objectContaining({ id: 'sound:b' }),
          expect.objectContaining({ id: 'sound:c' }),
        ],
      },
    );
  });
});
