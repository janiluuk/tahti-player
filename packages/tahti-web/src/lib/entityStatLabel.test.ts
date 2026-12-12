import { describe, expect, it, vi } from 'vitest';

import { entityStatLabel } from './entityStatLabel';

const mockT = vi.fn(
  (key: string, opts?: { count: number }) => `${key}:${opts?.count}`,
);

vi.mock('./webT', () => ({
  webT: () => mockT,
}));

describe('entityStatLabel', () => {
  it('forwards the entityStats key and count to webT', () => {
    expect(entityStatLabel('followers', 412)).toBe('entityStats.followers:412');
    expect(entityStatLabel('playlists', 1)).toBe('entityStats.playlists:1');
    expect(entityStatLabel('tracks', 0)).toBe('entityStats.tracks:0');
    expect(mockT).toHaveBeenCalledWith('entityStats.followers', { count: 412 });
  });
});
