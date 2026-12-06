import { describe, expect, it } from 'vitest';

import { isFullBleedRoute } from './contentPadding';

describe('isFullBleedRoute', () => {
  it('covers channel, track, artist and collection pages', () => {
    expect(isFullBleedRoute('/channel/tahti-selects')).toBe(true);
    expect(isFullBleedRoute('/channel/tahti-selects/')).toBe(true);
    expect(isFullBleedRoute('/t/abc123')).toBe(true);
    expect(isFullBleedRoute('/u/liis-kask')).toBe(true);
    expect(isFullBleedRoute('/u/yaniho/c/2026-sets')).toBe(true);
  });

  it('leaves every other page inset', () => {
    expect(isFullBleedRoute('/')).toBe(false);
    expect(isFullBleedRoute('/tags/ambient')).toBe(false);
    expect(isFullBleedRoute('/studio/channel')).toBe(false);
    expect(isFullBleedRoute('/channel/tahti-selects/extra')).toBe(false);
    expect(isFullBleedRoute('/u/yaniho/green-room')).toBe(false);
  });
});
