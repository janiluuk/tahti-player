import { describe, expect, it } from 'vitest';

import {
  discoverContentTypeFilters,
  expandDiscoverContentTypes,
  normalizeDiscoverContentTypeFilter,
} from './contentTypes';

const t = ((key: string) => key) as never;

describe('discover content type filters', () => {
  it('offers Track, DJ Set, Podcast and Live — not Clip, Embed, Remix or Episode', () => {
    expect(discoverContentTypeFilters(t).map((item) => item.id)).toEqual([
      'TRACK',
      'DJ_SET',
      'PODCAST',
      'LIVE',
    ]);
  });

  it('folds remix into Track and show/episode into Podcast', () => {
    expect(
      normalizeDiscoverContentTypeFilter([
        'REMIX',
        'SHOW',
        'EPISODE',
        'CLIP',
        'EMBED',
      ]),
    ).toEqual(['TRACK', 'PODCAST']);
  });

  it('expands Track and Podcast chips to their backend types', () => {
    expect(expandDiscoverContentTypes(['TRACK', 'PODCAST'])).toEqual([
      'TRACK',
      'REMIX',
      'PODCAST',
      'SHOW',
      'EPISODE',
    ]);
  });
});
