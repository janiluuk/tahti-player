import { describe, expect, it } from 'vitest';

import type { PublicCollection } from '../api/types';
import { collectionToPlayables } from './collectionPlayables';

function makeCollection(
  items: PublicCollection['items'],
  overrides: Partial<PublicCollection> = {},
): PublicCollection {
  return {
    slug: 'winter-mix',
    coverUrl: 'https://cdn.tahti.live/col-cover.jpg',
    user: { displayName: 'DJ Frost' },
    items,
    ...overrides,
  } as unknown as PublicCollection;
}

describe('collectionToPlayables', () => {
  it('converts audio sounds with https and hls protocols in order', () => {
    const col = makeCollection([
      {
        sound: {
          id: 's1',
          title: 'Direct MP3',
          audioUrl: 'https://cdn.tahti.live/a.mp3',
          bannerUrl: 'https://cdn.tahti.live/s1.jpg',
          channel: { slug: 'frost' },
          durationSec: 185,
          createdAt: '2026-01-01T00:00:00Z',
          peaks: [0.1, 0.5],
        },
      },
      {
        sound: {
          id: 's2',
          title: 'HLS Stream',
          audioUrl: 'https://cdn.tahti.live/stream.m3u8',
          bannerUrl: null,
          durationSec: null,
          createdAt: null,
          peaks: null,
        },
      },
    ] as PublicCollection['items']);

    const playables = collectionToPlayables(col);
    expect(playables).toHaveLength(2);
    expect(playables[0]).toMatchObject({
      id: 'sound:s1',
      kind: 'sound',
      title: 'Direct MP3',
      artist: 'DJ Frost',
      coverUrl: 'https://cdn.tahti.live/s1.jpg',
      streamUrl: 'https://cdn.tahti.live/a.mp3',
      protocol: 'https',
      channelSlug: 'frost',
      durationSec: 185,
      releaseDate: '2026-01-01T00:00:00Z',
      peaks: [0.1, 0.5],
    });
    expect(playables[1]).toMatchObject({
      id: 'sound:s2',
      protocol: 'hls',
      coverUrl: 'https://cdn.tahti.live/col-cover.jpg',
      durationSec: undefined,
      releaseDate: null,
      peaks: null,
    });
  });

  it('converts embed sounds and skips null or unplayable items', () => {
    const col = makeCollection(
      [
        { sound: null },
        {
          sound: {
            id: 's3',
            title: 'Unplayable',
            audioUrl: null,
            embedProvider: null,
            embedUri: null,
          },
        },
        {
          sound: {
            id: 's4',
            title: 'Mixcloud Set',
            audioUrl: null,
            embedProvider: 'mixcloud',
            embedUri: '/dj/set/',
            channel: { slug: 'frost' },
          },
        },
      ] as PublicCollection['items'],
      { coverUrl: null },
    );

    const playables = collectionToPlayables(col);
    expect(playables).toHaveLength(1);
    expect(playables[0]).toMatchObject({
      id: 'sound:s4',
      kind: 'sound',
      title: 'Mixcloud Set',
      artist: 'DJ Frost',
      streamUrl: '',
      protocol: 'https',
      channelSlug: 'frost',
      sourceProvider: 'mixcloud',
      embed: { provider: 'mixcloud', embedUri: '/dj/set/' },
    });
    expect(playables[0]!.coverUrl).toBeTruthy();
  });
});
