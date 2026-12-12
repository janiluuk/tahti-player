import { describe, expect, it } from 'vitest';

import { LIBRARY_SORT_OPTIONS, sortLibraryItems } from './librarySort';

type Item = {
  id: string;
  name: string;
  date?: string | null;
};

describe('librarySort', () => {
  const items: Item[] = [
    { id: '1', name: 'Track 10', date: '2026-01-05T00:00:00Z' },
    { id: '2', name: 'track 2', date: '2026-03-01T00:00:00Z' },
    { id: '3', name: 'Alpha', date: null },
    { id: '4', name: 'alpha', date: 'not-a-date' },
    { id: '5', name: 'Beta', date: '2026-02-01T00:00:00Z' },
  ];

  it('exposes newest, oldest, and name options with string labels', () => {
    expect(LIBRARY_SORT_OPTIONS.map((o) => o.id)).toEqual([
      'newest',
      'oldest',
      'name',
    ]);
    for (const option of LIBRARY_SORT_OPTIONS) {
      expect(typeof option.label).toBe('string');
      expect(option.label.length).toBeGreaterThan(0);
    }
  });

  it('sorts by name case-insensitively with numeric collation and stable ties', () => {
    const sorted = sortLibraryItems(
      items,
      'name',
      (i) => i.name,
      (i) => i.date,
    );
    expect(sorted.map((i) => i.id)).toEqual(['3', '4', '5', '2', '1']);
  });

  it('sorts by newest first and pushes invalid or missing dates to the end stably', () => {
    const sorted = sortLibraryItems(
      items,
      'newest',
      (i) => i.name,
      (i) => i.date,
    );
    expect(sorted.map((i) => i.id)).toEqual(['2', '5', '1', '3', '4']);
  });

  it('sorts by oldest first and pushes invalid or missing dates to the end stably', () => {
    const sorted = sortLibraryItems(
      items,
      'oldest',
      (i) => i.name,
      (i) => i.date,
    );
    expect(sorted.map((i) => i.id)).toEqual(['1', '5', '2', '3', '4']);
  });

  it('does not mutate the input array', () => {
    const copy = [...items];
    sortLibraryItems(
      items,
      'name',
      (i) => i.name,
      (i) => i.date,
    );
    expect(items).toEqual(copy);
  });
});
