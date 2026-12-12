import { describe, expect, it } from 'vitest';

import { countPinnedTracks, isPinned, sortPinnedFirst } from './pinnedTracks';

describe('pinnedTracks', () => {
  describe('isPinned', () => {
    it('detects pinned items by pinnedAt or pinned flag', () => {
      expect(isPinned({ pinnedAt: '2026-01-01T00:00:00Z' })).toBe(true);
      expect(isPinned({ pinned: true })).toBe(true);
      expect(isPinned({ pinnedAt: null, pinned: false })).toBe(false);
      expect(isPinned({})).toBe(false);
    });
  });

  describe('countPinnedTracks', () => {
    it('counts pinned items', () => {
      expect(
        countPinnedTracks([
          { pinned: true },
          { pinned: false },
          { pinnedAt: '2026-02-01T00:00:00Z' },
          {},
        ]),
      ).toBe(2);
    });
  });

  describe('sortPinnedFirst', () => {
    it('orders pinned items by newest pinnedAt first and preserves unpinned order', () => {
      const items = [
        { id: 'u1', pinned: false },
        { id: 'p-old', pinnedAt: '2026-01-01T00:00:00Z' },
        { id: 'u2' },
        { id: 'p-new', pinnedAt: '2026-03-01T00:00:00Z' },
        { id: 'p-flag', pinned: true },
      ];
      const sorted = sortPinnedFirst(items);
      expect(sorted.map((i) => i.id)).toEqual([
        'p-new',
        'p-old',
        'p-flag',
        'u1',
        'u2',
      ]);
      expect(items.map((i) => i.id)).toEqual([
        'u1',
        'p-old',
        'u2',
        'p-new',
        'p-flag',
      ]);
    });
  });
});
