import { describe, expect, it } from 'vitest';

import { mockLatestTracks } from './mock';

describe('mock Tahti Selects artwork', () => {
  it('gives every visible pick its own cover artwork', () => {
    const covers = mockLatestTracks()
      .slice(0, 6)
      .map((track) => track.coverUrl);

    expect(covers.every(Boolean)).toBe(true);
    expect(new Set(covers).size).toBe(6);
    expect(covers).toContain('/mock/tahti-selects/aurora-drift.webp');
    expect(covers).toContain('/mock/tahti-selects/archive-session-02.webp');
  });
});
