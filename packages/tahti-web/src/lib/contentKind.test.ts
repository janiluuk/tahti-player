import { describe, expect, it } from 'vitest';

import { isDjSet, splitDjSets } from './contentKind';

describe('contentKind', () => {
  it('tells DJ sets from tracks, keeping order', () => {
    expect(isDjSet('DJ_SET')).toBe(true);
    expect(isDjSet('dj_set')).toBe(true);
    expect(isDjSet('TRACK')).toBe(false);
    expect(isDjSet(undefined)).toBe(false);
    const rows = [
      { id: 'a', contentType: 'TRACK' },
      { id: 'b', contentType: 'DJ_SET' },
      { id: 'c' },
      { id: 'd', contentType: 'DJ_SET' },
    ];
    const { tracks, djSets } = splitDjSets(rows, (row) => row.contentType);
    expect(tracks.map((row) => row.id)).toEqual(['a', 'c']);
    expect(djSets.map((row) => row.id)).toEqual(['b', 'd']);
  });
});
