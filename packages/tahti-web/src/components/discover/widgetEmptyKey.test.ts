import { describe, expect, it } from 'vitest';

import { i18n } from '@tahti-player/i18n';

import { widgetEmptyKey } from './widgetMeta';

describe('widgetEmptyKey', () => {
  it('tells a quiet week from filters that match nothing', () => {
    expect(i18n.t(widgetEmptyKey('this-week-most-played', false))).toBe(
      'Nothing has been played this week yet.',
    );
    expect(widgetEmptyKey('this-week-least-played', true)).toBe(
      'discover:discover.emptyChartWeekFiltered',
    );
    expect(i18n.t(widgetEmptyKey('most-played', true))).toBe(
      'No tracks in these genres or types have plays yet. Try clearing the filters.',
    );
    expect(widgetEmptyKey('most-played', false)).toBe(
      'discover:discover.emptyChartAllTime',
    );
  });

  it('keeps the per-widget copy for everything else', () => {
    expect(widgetEmptyKey('loved', true)).toBe('discover:discover.emptyLoved');
    expect(widgetEmptyKey('upcoming-events', false)).toBe(
      'discover:discover.emptyEvents',
    );
    expect(widgetEmptyKey('random-track', false)).toBe(
      'discover:discover.emptyGenres',
    );
  });
});
