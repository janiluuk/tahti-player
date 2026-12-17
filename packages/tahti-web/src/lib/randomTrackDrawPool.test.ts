import { describe, expect, it } from 'vitest';

import type { DiscoverTrackItem } from '../api/discover-types';
import { randomTrackDrawPool } from './randomTrackDrawPool';

const track = (id: string, genre: string | null): DiscoverTrackItem => ({
  id,
  title: id,
  artist: 'Artist',
  channelSlug: 'artist',
  genre,
});

const pool = [
  track('techno-1', 'Techno'),
  track('ambient-1', 'Ambient'),
  track('unknown-1', null),
  track('Techno-2', 'techno'),
];

describe('randomTrackDrawPool', () => {
  it('returns the whole pool when reverse is off', () => {
    expect(randomTrackDrawPool(pool, ['Techno'], false)).toBe(pool);
  });

  it('returns the whole pool when no genre is picked, even if reverse is on', () => {
    expect(randomTrackDrawPool(pool, [], true)).toBe(pool);
  });

  it('drops the picked genres and keeps only tracks of other known genres', () => {
    expect(
      randomTrackDrawPool(pool, ['Techno'], true).map((item) => item.id),
    ).toEqual(['ambient-1']);
  });

  it('drops tracks with an unknown genre in reverse mode', () => {
    expect(
      randomTrackDrawPool([track('unknown-1', null)], ['Techno'], true),
    ).toEqual([]);
  });
});
