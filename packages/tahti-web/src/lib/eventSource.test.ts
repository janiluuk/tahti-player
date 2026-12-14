import { describe, expect, it } from 'vitest';

import {
  eventHostLabel,
  eventOrganiserHomepage,
  eventSourceLabel,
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

  it("finds the organiser's own front page, never an aggregator's", () => {
    const listing = (eventUrl: string | null) => ({
      importedFrom: 'linkedevents-helsinki',
      eventUrl,
    });
    expect(
      eventOrganiserHomepage(listing('https://www.savoyteatteri.fi/fi/x?y=1')),
    ).toBe('https://www.savoyteatteri.fi/');
    expect(
      eventOrganiserHomepage(listing('https://tapahtumat.hel.fi/fi/events/x')),
    ).toBeNull();
    expect(
      eventOrganiserHomepage(listing('https://www.facebook.com/events/1')),
    ).toBeNull();
    expect(
      eventOrganiserHomepage(listing('https://www.tiketti.fi/x')),
    ).toBeNull();
    expect(eventOrganiserHomepage(listing('not a url'))).toBeNull();
    expect(eventOrganiserHomepage(listing(null))).toBeNull();
    expect(
      eventOrganiserHomepage({
        importedFrom: null,
        eventUrl: 'https://example.com/x',
      }),
    ).toBeNull();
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
