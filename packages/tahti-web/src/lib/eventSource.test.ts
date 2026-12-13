import { describe, expect, it } from 'vitest';

import {
  eventHostLabel,
  eventSourceLabel,
  eventSourceSite,
  matchesHosted,
} from './eventSource';

describe('eventSource', () => {
  it('names the calendar an imported listing came from', () => {
    expect(eventSourceLabel('linkedevents-helsinki')).toBe(
      'City of Helsinki event calendar',
    );
    expect(eventSourceLabel('linkedevents-vantaa')).toBe(
      'City of Vantaa event calendar',
    );
    expect(eventSourceLabel('linkedevents-espoo')).toBe(
      'City of Espoo event calendar',
    );
    expect(eventSourceLabel('linkedevents-espooevents')).toBe(
      'City of Espoo event calendar',
    );
    expect(eventSourceLabel('konekellari')).toBe('Konekellari club calendar');
    expect(eventSourceLabel('klubitus')).toBe('Klubitus.org club calendar');
    expect(eventSourceLabel('facebook')).toBe("organiser's Facebook page");
    expect(eventSourceLabel('discord')).toBe('Discord');
    expect(eventSourceLabel('somewhere-else')).toBe('Imported listing');
    expect(eventSourceLabel(null)).toBeNull();
  });

  it('names the site a club listing links back to', () => {
    expect(eventSourceSite('klubitus')).toBe('Klubitus');
    expect(eventSourceSite('discord')).toBe('Discord');
    expect(eventSourceSite('linkedevents-helsinki')).toBeNull();
    expect(eventSourceSite(null)).toBeNull();
  });

  it("names the artist on an artist's own event", () => {
    expect(
      eventHostLabel({ importedFrom: null, artistDisplayName: 'Night Owls' }),
    ).toBe('Night Owls');
    expect(
      eventHostLabel({
        importedFrom: 'linkedevents-espoo',
        artistDisplayName: 'Tahti',
      }),
    ).toBe('City of Espoo event calendar');
  });

  it('splits artists from listings', () => {
    const own = { importedFrom: null };
    const listing = { importedFrom: 'linkedevents-helsinki' };
    expect(matchesHosted(own, 'artists')).toBe(true);
    expect(matchesHosted(listing, 'artists')).toBe(false);
    expect(matchesHosted(listing, 'listings')).toBe(true);
    expect(matchesHosted(own, 'listings')).toBe(false);
    expect(matchesHosted(listing, 'all')).toBe(true);
  });

  it('names Facebook as the source of a Facebook import', () => {
    expect(eventSourceLabel('facebook')).toBe("organiser's Facebook page");
  });
});
