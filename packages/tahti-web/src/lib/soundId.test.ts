import { describe, expect, it } from 'vitest';

import { soundIdFromPlayableId } from './soundId';

describe('soundIdFromPlayableId', () => {
  it('extracts id after sound: prefix', () => {
    expect(soundIdFromPlayableId('sound:abc-123')).toBe('abc-123');
    expect(soundIdFromPlayableId('sound:')).toBeNull();
  });

  it('accepts bare uuid-like hex ids without colons', () => {
    expect(soundIdFromPlayableId('550e8400-e29b-41d4-a716-446655440000')).toBe(
      '550e8400-e29b-41d4-a716-446655440000',
    );
    expect(soundIdFromPlayableId('deadbeef')).toBe('deadbeef');
  });

  it('rejects null, empty, short, non-hex, or other prefixed ids', () => {
    expect(soundIdFromPlayableId(null)).toBeNull();
    expect(soundIdFromPlayableId(undefined)).toBeNull();
    expect(soundIdFromPlayableId('')).toBeNull();
    expect(soundIdFromPlayableId('short')).toBeNull();
    expect(soundIdFromPlayableId('radio:station-1')).toBeNull();
    expect(soundIdFromPlayableId('not-a-hex-uuid')).toBeNull();
  });
});
