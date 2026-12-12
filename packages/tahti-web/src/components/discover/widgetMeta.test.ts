import { describe, expect, it } from 'vitest';

import { latestWidgetFilters } from './widgetMeta';

describe('latestWidgetFilters', () => {
  it('keeps DJ sets out of Latest tracks', () => {
    expect(
      latestWidgetFilters('latest-tracks', {
        genres: ['techno'],
        contentTypes: [],
      }),
    ).toEqual({ genres: ['techno'], contentTypes: ['TRACK', 'REMIX'] });
    expect(
      latestWidgetFilters('latest-tracks', {
        genres: [],
        contentTypes: ['DJ_SET', 'REMIX'],
      }).contentTypes,
    ).toEqual(['REMIX']);
  });

  it('asks Latest DJ sets for DJ sets only', () => {
    expect(
      latestWidgetFilters('latest-dj-sets', {
        genres: [],
        contentTypes: ['TRACK'],
      }).contentTypes,
    ).toEqual(['DJ_SET']);
  });
});
