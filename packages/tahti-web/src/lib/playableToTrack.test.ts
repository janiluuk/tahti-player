import { describe, expect, it } from 'vitest';

import type { TahtiPlayable } from '../api/types';
import {
  albumTitle,
  CHANNEL_CREDIT_PROVIDER,
  formatDuration,
  playableToTrack,
  providerLabel,
} from './playableToTrack';

describe('playableToTrack', () => {
  it('converts a native Tahti streamable playable into a Track', () => {
    const playable: TahtiPlayable = {
      id: 'sound:1',
      kind: 'sound',
      title: 'Midnight Drift',
      artist: 'Aino',
      coverUrl: 'https://cdn.tahti.live/cover.jpg',
      streamUrl: 'https://cdn.tahti.live/track.m3u8',
      protocol: 'hls',
      channelSlug: 'aino',
      durationSec: 123.4,
      releaseDate: '2026-01-15',
    };

    const track = playableToTrack(playable);
    expect(track.title).toBe('Midnight Drift');
    expect(track.artists).toEqual([
      {
        name: 'Aino',
        roles: ['performer'],
        source: { provider: CHANNEL_CREDIT_PROVIDER, id: 'aino' },
      },
    ]);
    expect(track.tags).toBeUndefined();
    expect(track.album).toBeUndefined();
    expect(track.durationMs).toBe(123400);
    expect(track.releaseDate).toBe('2026-01-15');
    expect(track.source).toEqual({
      provider: 'tahti',
      id: 'sound:1',
      url: 'https://cdn.tahti.live/track.m3u8',
    });
    expect(track.streamCandidates).toHaveLength(1);
    expect(track.streamCandidates?.[0]?.stream.protocol).toBe('hls');
  });

  it('converts an external embed playable without streamCandidates and tags provider', () => {
    const playable: TahtiPlayable = {
      id: 'sound:2',
      kind: 'sound',
      title: 'Mix Set',
      artist: 'DJ',
      streamUrl: '',
      protocol: 'https',
      sourceProvider: 'mixcloud',
      embed: { provider: 'mixcloud', embedUri: '/dj/mix/' },
    };

    const track = playableToTrack(playable);
    expect(track.tags).toEqual(['mixcloud']);
    expect(track.album).toEqual({
      title: 'mixcloud',
      source: { provider: 'mixcloud', id: 'sound:2' },
    });
    expect(track.source).toEqual({
      provider: 'mixcloud',
      id: '/dj/mix/',
    });
    expect(track.streamCandidates).toBeUndefined();
    expect(track.artwork?.items[0]?.url).toBeTruthy();
  });

  describe('albumTitle', () => {
    it('hides album title when it matches a provider tag and returns real album titles', () => {
      const embedTrack = playableToTrack({
        id: 's1',
        kind: 'sound',
        title: 'Mix',
        artist: 'DJ',
        streamUrl: '',
        protocol: 'https',
        sourceProvider: 'mixcloud',
        embed: { provider: 'mixcloud', embedUri: '/dj/mix/' },
      });
      expect(albumTitle(embedTrack)).toBeNull();
      expect(
        albumTitle({
          ...embedTrack,
          album: { title: 'Northern Lights' },
        }),
      ).toBe('Northern Lights');
      expect(albumTitle({ ...embedTrack, album: undefined })).toBeNull();
    });
  });

  describe('formatDuration', () => {
    it('formats seconds into m:ss and h:mm:ss and handles invalid values', () => {
      expect(formatDuration(null)).toBe('');
      expect(formatDuration(undefined)).toBe('');
      expect(formatDuration(Number.NaN)).toBe('');
      expect(formatDuration(-10)).toBe('0:00');
      expect(formatDuration(5)).toBe('0:05');
      expect(formatDuration(125.9)).toBe('2:05');
      expect(formatDuration(3661)).toBe('1:01:01');
    });
  });

  describe('providerLabel', () => {
    it('returns null for empty or tahti and preserves external provider names', () => {
      expect(providerLabel(null)).toBeNull();
      expect(providerLabel(undefined)).toBeNull();
      expect(providerLabel('tahti')).toBeNull();
      expect(providerLabel('bandcamp')).toBe('bandcamp');
    });
  });
});
