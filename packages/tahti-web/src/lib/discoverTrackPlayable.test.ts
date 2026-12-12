import { describe, expect, it } from 'vitest';

import type { DiscoverTrackItem } from '../api/types';
import { discoverTrackPlayable } from './discoverTrackPlayable';

describe('discoverTrackPlayable', () => {
  it('returns null when audioUrl is missing', () => {
    const item = {
      id: 't1',
      title: 'No Audio',
      artist: 'Artist',
      audioUrl: null,
    } as unknown as DiscoverTrackItem;

    expect(discoverTrackPlayable(item)).toBeNull();
  });

  it('maps an https track with all optional fields', () => {
    const item = {
      id: 't2',
      title: 'Aurora',
      artist: 'Kuu',
      coverUrl: 'https://cdn.tahti.live/cover.jpg',
      audioUrl: 'https://cdn.tahti.live/aurora.mp3',
      channelSlug: 'kuu',
      durationSec: 210,
      createdAt: '2026-02-01T12:00:00Z',
      peaks: [0.2, 0.8],
    } as unknown as DiscoverTrackItem;

    expect(discoverTrackPlayable(item)).toEqual({
      id: 't2',
      kind: 'sound',
      title: 'Aurora',
      artist: 'Kuu',
      coverUrl: 'https://cdn.tahti.live/cover.jpg',
      streamUrl: 'https://cdn.tahti.live/aurora.mp3',
      protocol: 'https',
      channelSlug: 'kuu',
      durationSec: 210,
      releaseDate: '2026-02-01T12:00:00Z',
      peaks: [0.2, 0.8],
    });
  });

  it('detects hls protocol and normalizes nullable fields', () => {
    const item = {
      id: 't3',
      title: 'Live Cut',
      artist: 'Kuu',
      coverUrl: null,
      audioUrl: 'https://cdn.tahti.live/live/index.m3u8',
      channelSlug: 'kuu',
      durationSec: null,
      createdAt: null,
      peaks: null,
    } as unknown as DiscoverTrackItem;

    expect(discoverTrackPlayable(item)).toEqual({
      id: 't3',
      kind: 'sound',
      title: 'Live Cut',
      artist: 'Kuu',
      coverUrl: undefined,
      streamUrl: 'https://cdn.tahti.live/live/index.m3u8',
      protocol: 'hls',
      channelSlug: 'kuu',
      durationSec: undefined,
      releaseDate: null,
      peaks: null,
    });
  });
});
