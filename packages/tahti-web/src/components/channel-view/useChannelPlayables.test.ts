import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { ChannelSoundItem, PublicProfileTrack } from '../../api/types';
import { useChannelPlayables } from './useChannelPlayables';

const sound = (id: string, audioUrl: string | null): ChannelSoundItem =>
  ({
    id,
    title: id,
    audioUrl,
    channelSlug: 'yaniho',
  }) as ChannelSoundItem;

const profileTrack = (id: string, playUrl: string): PublicProfileTrack =>
  ({
    id,
    title: id,
    playUrl,
    bannerUrl: null,
    durationSec: 120,
    createdAt: '2026-01-01T00:00:00.000Z',
  }) as PublicProfileTrack;

describe('useChannelPlayables', () => {
  it('uses channel items when they map to playables', () => {
    const { result } = renderHook(() =>
      useChannelPlayables(
        [sound('a', 'https://cdn.example/a.mp3')],
        'yaniho',
        [profileTrack('b', 'https://cdn.example/b.mp3')],
        'Yaniho',
      ),
    );
    expect(result.current.catalogPlayables.map((p) => p.id)).toEqual([
      'sound:a',
    ]);
  });

  it('falls back to profile tracks when channel items are not playable', () => {
    const { result } = renderHook(() =>
      useChannelPlayables(
        [sound('broken', null)],
        'yaniho',
        [profileTrack('ok', 'https://cdn.example/ok.mp3')],
        'Yaniho',
      ),
    );
    expect(result.current.catalogPlayables.map((p) => p.id)).toEqual([
      'sound:ok',
    ]);
  });
});
