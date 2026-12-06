import { describe, expect, it } from 'vitest';

import { looksLikeMusicEvent } from './musicEvent';

describe('looksLikeMusicEvent', () => {
  it('treats city-calendar imports as music', () => {
    expect(
      looksLikeMusicEvent({
        title: 'Planning exhibition',
        importedFrom: 'linkedevents-helsinki',
      }),
    ).toBe(true);
  });

  it('matches common show words on artist posts', () => {
    expect(looksLikeMusicEvent({ title: 'Club night at Tavastia' })).toBe(true);
    expect(looksLikeMusicEvent({ title: 'DJ set', place: 'Kaiku' })).toBe(true);
    expect(looksLikeMusicEvent({ title: 'City planning workshop' })).toBe(
      false,
    );
  });
});
