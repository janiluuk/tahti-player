import { describe, expect, it } from 'vitest';

import type { StudioSound } from '../api/studio-types';
import { matchM3uEntries, parseM3uPlaylist } from './m3uPlaylistImport';

function sound(id: string, title: string): StudioSound {
  return {
    id,
    title,
    status: 'READY',
    durationSec: 180,
    isPublic: true,
    createdAt: '2026-01-01T00:00:00Z',
  };
}

describe('parseM3uPlaylist', () => {
  it('reads #PLAYLIST, #EXTINF and file paths', () => {
    const m3u = [
      '#EXTM3U',
      '#PLAYLIST:Night Drive',
      '#EXTINF:245,Northern Lights - First Light',
      '/Music/01 - First Light.flac',
      '#EXTINF:-1,Polar Static',
      'https://example.com/tracks/Polar%20Static.mp3',
    ].join('\n');

    const parsed = parseM3uPlaylist(m3u, 'fallback.m3u8');
    expect(parsed.suggestedName).toBe('Night Drive');
    expect(parsed.entries).toEqual([
      {
        rawLine: '/Music/01 - First Light.flac',
        artist: 'Northern Lights',
        title: 'First Light',
        durationSec: 245,
      },
      {
        rawLine: 'https://example.com/tracks/Polar%20Static.mp3',
        artist: null,
        title: 'Polar Static',
        durationSec: null,
      },
    ]);
  });

  it('falls back to filename when #PLAYLIST and #EXTINF are absent', () => {
    const m3u = '01 - Midnight Signal.wav\n02 - Aurora.mp3\n';
    const parsed = parseM3uPlaylist(m3u, 'club-set.m3u');
    expect(parsed.suggestedName).toBe('club-set');
    expect(parsed.entries.map((e) => e.title)).toEqual([
      'Midnight Signal',
      'Aurora',
    ]);
  });
});

describe('matchM3uEntries', () => {
  it('matches entries against Studio sounds by normalised title without duplicates', () => {
    const parsed = parseM3uPlaylist(
      [
        '#EXTM3U',
        '#EXTINF:200,Artist - First Light',
        '/music/01 - First Light.flac',
        '#EXTINF:180,Unknown Song',
        '/music/unknown.mp3',
        '02 - Polar Static.wav',
      ].join('\n'),
      'mix.m3u',
    );
    const sounds = [sound('s1', 'First Light'), sound('s2', 'Polar Static')];

    const result = matchM3uEntries(parsed.entries, sounds);
    expect(result.matched.map((m) => m.sound.id)).toEqual(['s1', 's2']);
    expect(result.unmatched.map((u) => u.title)).toEqual(['Unknown Song']);
  });
});
