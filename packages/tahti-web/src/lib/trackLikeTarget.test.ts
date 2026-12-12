import { describe, expect, it } from 'vitest';

import { trackLikeTarget } from './trackLikeTarget';

describe('trackLikeTarget', () => {
  it('returns null for non-sound playables or invalid ids', () => {
    expect(
      trackLikeTarget({
        id: 'sound:abc-123',
        kind: 'radio',
        channelSlug: 'dj',
      }),
    ).toBeNull();
    expect(
      trackLikeTarget({
        id: 'radio:station-1',
        kind: 'sound',
        channelSlug: 'dj',
      }),
    ).toBeNull();
  });

  it('returns soundId and channelSlug when distinct', () => {
    expect(
      trackLikeTarget({
        id: 'sound:550e8400-e29b-41d4-a716-446655440000',
        kind: 'sound',
        channelSlug: 'nordic-dj',
      }),
    ).toEqual({
      soundId: '550e8400-e29b-41d4-a716-446655440000',
      channelSlug: 'nordic-dj',
    });
  });

  it('omits channelSlug when it equals soundId or is missing', () => {
    expect(
      trackLikeTarget({
        id: 'sound:deadbeef',
        kind: 'sound',
        channelSlug: 'deadbeef',
      }),
    ).toEqual({
      soundId: 'deadbeef',
      channelSlug: undefined,
    });
    expect(
      trackLikeTarget({
        id: 'deadbeef',
        kind: 'sound',
      }),
    ).toEqual({
      soundId: 'deadbeef',
      channelSlug: undefined,
    });
  });
});
