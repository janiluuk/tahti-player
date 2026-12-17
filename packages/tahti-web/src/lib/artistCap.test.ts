import { describe, expect, it } from 'vitest';

import { capItemsPerArtist } from './artistCap';

type Row = { id: string; artist: string | null };

const row = (id: string, artist: string | null): Row => ({ id, artist });
const byArtist = (item: Row) => item.artist;
const ids = (rows: Row[]) => rows.map((item) => item.id);

describe('capItemsPerArtist', () => {
  it('keeps at most three rows from one artist when other artists can fill the list', () => {
    const pool = [
      row('a1', 'Aurora'),
      row('a2', 'Aurora'),
      row('a3', 'Aurora'),
      row('a4', 'Aurora'),
      row('a5', 'Aurora'),
      row('b1', 'Blue Hour'),
      row('c1', 'Cloud Nine'),
    ];
    expect(ids(capItemsPerArtist(pool, byArtist, { limit: 5 }))).toEqual([
      'a1',
      'a2',
      'a3',
      'b1',
      'c1',
    ]);
  });

  it('fills the list with an over-cap artist when no other artist is left', () => {
    const pool = [
      row('a1', 'Aurora'),
      row('a2', 'Aurora'),
      row('a3', 'Aurora'),
      row('a4', 'Aurora'),
      row('a5', 'Aurora'),
    ];
    expect(ids(capItemsPerArtist(pool, byArtist, { limit: 4 }))).toEqual([
      'a1',
      'a2',
      'a3',
      'a4',
    ]);
  });

  it('keeps the original order of the rows it returns', () => {
    const pool = [
      row('a1', 'Aurora'),
      row('b1', 'Blue Hour'),
      row('a2', 'Aurora'),
      row('a3', 'Aurora'),
      row('a4', 'Aurora'),
      row('c1', 'Cloud Nine'),
    ];
    expect(ids(capItemsPerArtist(pool, byArtist, { limit: 5 }))).toEqual([
      'a1',
      'b1',
      'a2',
      'a3',
      'c1',
    ]);
  });

  it('matches artists case-insensitively and never caps rows without an artist', () => {
    const pool = [
      row('x1', 'aurora'),
      row('x2', 'AURORA'),
      row('x3', 'Aurora '),
      row('x4', 'Aurora'),
      row('n1', null),
      row('n2', null),
      row('n3', null),
      row('n4', null),
    ];
    const kept = capItemsPerArtist(pool, byArtist, { limit: 8 });
    expect(ids(kept)).toEqual(['x1', 'x2', 'x3', 'x4', 'n1', 'n2', 'n3', 'n4']);
  });

  it('defaults to the full list length, so a short list is never cut', () => {
    const pool = [row('a1', 'Aurora'), row('a2', 'Aurora')];
    expect(ids(capItemsPerArtist(pool, byArtist))).toEqual(['a1', 'a2']);
  });

  it('honours a custom per-artist cap', () => {
    const pool = [
      row('a1', 'Aurora'),
      row('a2', 'Aurora'),
      row('b1', 'Blue Hour'),
    ];
    expect(
      ids(capItemsPerArtist(pool, byArtist, { limit: 2, maxPerArtist: 1 })),
    ).toEqual(['a1', 'b1']);
  });
});
