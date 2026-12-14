import { describe, expect, it, vi } from 'vitest';

import { entityStatLabel } from './entityStatLabel';

const mockT = vi.fn(
  (key: string, opts?: { count: number }) => `${key}:${opts?.count}`,
);

vi.mock('./webT', () => ({
  channelT: () => mockT,
}));

describe('entityStatLabel', () => {
  it('forwards the entityStats key and count to channelT', () => {
    expect(entityStatLabel('followers', 412)).toBe(
      'channel:entityStats.followers:412',
    );
    expect(entityStatLabel('playlists', 1)).toBe(
      'channel:entityStats.playlists:1',
    );
    expect(entityStatLabel('tracks', 0)).toBe('channel:entityStats.tracks:0');
    expect(mockT).toHaveBeenCalledWith('channel:entityStats.followers', {
      count: 412,
    });
  });
});
