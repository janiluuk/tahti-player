import { describe, expect, it } from 'vitest';

import type { CalendarEvent } from '../../api/event-calendar';
import { normalizeEvent } from '../../api/events';
import {
  cityOptions,
  DEFAULT_EVENTS_FILTERS,
  eventCity,
  eventRegion,
  eventsFiltersFromSearch,
  eventsFiltersToSearch,
  eventsWindow,
  eventVenueName,
  filterEvents,
  hasActiveFilters,
  matchesQuery,
  parseEventsSearch,
  regionOptions,
  venueOptions,
} from './eventFilters';

function event(id: string, patch: Partial<CalendarEvent> = {}): CalendarEvent {
  return {
    ...normalizeEvent({
      id,
      title: `Event ${id}`,
      place: '',
      location: '',
      startAt: '2030-06-01T18:00:00.000Z',
    }),
    artistDisplayName: 'Host',
    artistUsername: 'host',
    channelSlug: null,
    avatarUrl: null,
    ...patch,
  };
}

const kaiku = event('a', {
  title: 'Rooftop closing set',
  venue: { id: 'v1', slug: 'kaiku', name: 'Kaiku', city: 'Helsinki' },
  startAt: '2030-06-03T18:00:00.000Z',
  artistDisplayName: 'Northern Lights',
});
const garage = event('b', {
  title: 'Garage jam',
  place: 'Garage',
  location: 'Tampere, Finland',
  startAt: '2030-06-01T18:00:00.000Z',
});
const tavastia = event('c', {
  title: 'Club night',
  place: 'Tavastia',
  location: 'helsinki',
  startAt: '2030-06-02T18:00:00.000Z',
});
const oulu = event('d', { place: 'Ääniwalli', location: 'Älvsjö' });

describe('eventsWindow', () => {
  const now = new Date(2030, 5, 12, 15, 30);
  const today = new Date(2030, 5, 12).getTime();
  const DAY = 86_400_000;

  it('starts forward ranges at local midnight today', () => {
    const { from, to } = eventsWindow({ range: 'upcoming', past: false }, now);
    expect(from.getTime()).toBe(today);
    expect(to.getTime()).toBe(today + 92 * DAY);
  });

  it('keeps today to the rest of today', () => {
    const { from, to } = eventsWindow({ range: 'today', past: false }, now);
    expect(from.getTime()).toBe(today);
    expect(to).toEqual(new Date(2030, 5, 13));
  });

  it('reads today from the address', () => {
    expect(parseEventsSearch({ range: 'today' })).toEqual({ range: 'today' });
  });

  it('ends this week at the coming Monday', () => {
    const { to } = eventsWindow({ range: 'week', past: false }, now);
    expect(to).toEqual(new Date(2030, 5, 17));
  });

  it('ends this month at the first of next month', () => {
    const { to } = eventsWindow({ range: 'month', past: false }, now);
    expect(to).toEqual(new Date(2030, 6, 1));
  });

  it('runs next 3 months to the same day three months on, at most 92 days', () => {
    const start = new Date(2030, 6, 1);
    const { to } = eventsWindow({ range: 'next3months', past: false }, start);
    expect(to).toEqual(new Date(2030, 9, 1));
    expect(to.getTime() - start.getTime()).toBeLessThanOrEqual(92 * DAY);
    const short = eventsWindow(
      { range: 'next3months', past: false },
      new Date(2030, 1, 1),
    );
    expect(short.to).toEqual(new Date(2030, 4, 1));
  });

  it('covers the last 92 days up to today for the past view', () => {
    const { from, to } = eventsWindow({ range: 'week', past: true }, now);
    expect(to.getTime()).toBe(today);
    expect(from.getTime()).toBe(today - 92 * DAY);
  });
});

describe('city and venue', () => {
  it('reads the venue city, else the first part of the location', () => {
    expect(eventCity(kaiku)).toBe('Helsinki');
    expect(eventCity(garage)).toBe('Tampere');
    expect(eventVenueName(kaiku)).toBe('Kaiku');
    expect(eventVenueName(garage)).toBe('Garage');
  });

  it('dedups cities case-insensitively and sorts them for the locale', () => {
    expect(cityOptions([tavastia, garage, kaiku, oulu], 'fi-FI')).toEqual([
      'helsinki',
      'Tampere',
      'Älvsjö',
    ]);
    expect(cityOptions([garage], 'en', 'Turku')).toEqual(['Tampere', 'Turku']);
  });

  it('narrows venues to the chosen city', () => {
    const events = [kaiku, garage, tavastia];
    expect(venueOptions(events, 'en')).toEqual(['Garage', 'Kaiku', 'Tavastia']);
    expect(venueOptions(events, 'en', 'Helsinki')).toEqual([
      'Kaiku',
      'Tavastia',
    ]);
  });
});

describe('matchesQuery', () => {
  it('matches every term against title, place, venue and host', () => {
    expect(matchesQuery(kaiku, 'rooftop')).toBe(true);
    expect(matchesQuery(kaiku, 'kaiku northern')).toBe(true);
    expect(matchesQuery(garage, 'GARAGE')).toBe(true);
    expect(matchesQuery(kaiku, 'garage')).toBe(false);
    expect(matchesQuery(kaiku, '  ')).toBe(true);
  });
});

describe('filterEvents', () => {
  const events = [kaiku, garage, tavastia];
  const allKinds = { ...DEFAULT_EVENTS_FILTERS, musicOnly: false };

  it('sorts soonest first, or newest first in the past view', () => {
    const ids = (past: boolean) =>
      filterEvents(events, { ...allKinds, past }).map((row) => row.id);
    expect(ids(false)).toEqual(['b', 'c', 'a']);
    expect(ids(true)).toEqual(['a', 'c', 'b']);
  });

  it('applies city, venue and text together', () => {
    const run = (patch: Partial<typeof DEFAULT_EVENTS_FILTERS>) =>
      filterEvents(events, { ...allKinds, ...patch }).map((row) => row.id);
    expect(run({ city: 'helsinki' })).toEqual(['c', 'a']);
    expect(run({ city: 'Helsinki', venue: 'Kaiku' })).toEqual(['a']);
    expect(run({ q: 'club' })).toEqual(['c']);
    expect(run({ city: 'Tampere', q: 'club' })).toEqual([]);
  });

  it('leaves out drafts, cancelled and fans-only events', () => {
    const rows = [
      kaiku,
      event('x', { status: 'DRAFT' }),
      event('y', { status: 'CANCELLED' }),
      event('z', { visibility: 'FANS' }),
    ];
    expect(filterEvents(rows, allKinds).map((row) => row.id)).toEqual(['a']);
  });

  it('defaults to music-looking shows and hides city calendar listings', () => {
    const lecture = event('lec', {
      title: 'City planning workshop',
      place: 'Library',
      location: 'Helsinki',
      startAt: '2030-06-04T18:00:00.000Z',
    });
    const listing = event('list', {
      title: 'Open mic night',
      importedFrom: 'linkedevents-helsinki',
      startAt: '2030-06-05T18:00:00.000Z',
    });
    const club = event('club', {
      title: 'Club night',
      importedFrom: 'biletti',
      startAt: '2030-06-06T18:00:00.000Z',
    });
    const rows = [kaiku, garage, tavastia, lecture, listing, club];
    expect(
      filterEvents(rows, DEFAULT_EVENTS_FILTERS).map((row) => row.id),
    ).toEqual(['c', 'a', 'club']);
    expect(
      filterEvents(rows, { ...DEFAULT_EVENTS_FILTERS, cityEvents: true }).map(
        (row) => row.id,
      ),
    ).toEqual(['c', 'a', 'list', 'club']);
    expect(
      filterEvents(rows, {
        ...DEFAULT_EVENTS_FILTERS,
        musicOnly: false,
        cityEvents: true,
      }).map((row) => row.id),
    ).toEqual(['b', 'c', 'a', 'lec', 'list', 'club']);
  });

  it('shows city listings when City listings is picked', () => {
    const helsinki = event('hki', {
      title: 'Orchestra night',
      importedFrom: 'linkedevents-helsinki',
      startAt: '2030-06-05T18:00:00.000Z',
    });
    expect(
      filterEvents([kaiku, helsinki], {
        ...DEFAULT_EVENTS_FILTERS,
        hosted: 'listings',
      }).map((row) => row.id),
    ).toEqual(['hki']);
  });

  it('shows a city calendar when it is picked as the source', () => {
    const espoo = event('esp', {
      title: 'Jazz evening',
      importedFrom: 'linkedevents-espoo',
      startAt: '2030-06-05T18:00:00.000Z',
    });
    expect(
      filterEvents([kaiku, espoo], {
        ...DEFAULT_EVENTS_FILTERS,
        source: 'linkedevents-espoo',
      }).map((row) => row.id),
    ).toEqual(['esp']);
  });

  it('narrows to one calendar source', () => {
    const listing = event('list', {
      title: 'Club night',
      importedFrom: 'linkedevents-vantaa',
      startAt: '2030-06-05T18:00:00.000Z',
    });
    const rows = [kaiku, listing];
    expect(
      filterEvents(rows, {
        ...DEFAULT_EVENTS_FILTERS,
        musicOnly: false,
        source: 'artists',
      }).map((row) => row.id),
    ).toEqual(['a']);
    expect(
      filterEvents(rows, {
        ...DEFAULT_EVENTS_FILTERS,
        source: 'linkedevents-vantaa',
      }).map((row) => row.id),
    ).toEqual(['list']);
  });

  it('knows when a filter is active', () => {
    expect(hasActiveFilters(DEFAULT_EVENTS_FILTERS)).toBe(false);
    expect(hasActiveFilters({ city: '', venue: 'Kaiku', q: '' })).toBe(true);
    expect(
      hasActiveFilters({
        city: '',
        venue: '',
        q: '',
        musicOnly: false,
      }),
    ).toBe(true);
  });
});

describe('URL search', () => {
  it('parses valid params and drops the rest', () => {
    expect(
      parseEventsSearch({
        range: 'month',
        past: true,
        city: ' Helsinki ',
        venue: '',
        q: 'jam',
        view: 'calendar',
        extra: 'x',
      }),
    ).toEqual({
      range: 'month',
      past: true,
      city: 'Helsinki',
      q: 'jam',
      view: 'calendar',
    });
    expect(
      parseEventsSearch({ range: 'year', past: 'no', view: 'grid', q: 2030 }),
    ).toEqual({ q: '2030' });
  });

  it('round-trips filters and leaves defaults out of the URL', () => {
    expect(eventsFiltersToSearch(DEFAULT_EVENTS_FILTERS)).toEqual({});
    const filters = {
      range: 'week' as const,
      past: true,
      region: 'uusimaa' as const,
      city: 'Helsinki',
      venue: 'Kaiku',
      q: 'set',
      view: 'calendar' as const,
      hosted: 'listings' as const,
      source: 'linkedevents-helsinki',
      musicOnly: false,
      cityEvents: true,
    };
    expect(eventsFiltersFromSearch(eventsFiltersToSearch(filters))).toEqual(
      filters,
    );
    expect(eventsFiltersToSearch(filters).hosted).toBe('listings');
    expect(eventsFiltersToSearch(filters).allEvents).toBe(true);
    expect(eventsFiltersToSearch(filters).cityEvents).toBe(true);
    expect(parseEventsSearch({ cityEvents: '1' })).toEqual({
      cityEvents: true,
    });
    expect(eventsFiltersToSearch(filters).source).toBe('linkedevents-helsinki');
    expect(parseEventsSearch({ hosted: 'bots' })).toEqual({});
  });
});

describe('Finnish region filter', () => {
  const turku = event('e', { place: 'Logomo', location: 'Åbo' });

  it('finds the region from the venue city or the typed location', () => {
    expect(eventRegion(kaiku)).toBe('uusimaa');
    expect(eventRegion(garage)).toBe('pirkanmaa');
    expect(eventRegion(turku)).toBe('varsinais-suomi');
    expect(eventRegion(oulu)).toBeNull();
  });

  it('offers only regions that have events', () => {
    expect(regionOptions([kaiku, garage, oulu])).toEqual([
      'uusimaa',
      'pirkanmaa',
    ]);
    expect(regionOptions([kaiku], 'lappi')).toEqual(['uusimaa', 'lappi']);
  });

  it('narrows events and cities to the chosen region', () => {
    const all = [kaiku, garage, tavastia, turku];
    expect(
      filterEvents(all, {
        region: 'uusimaa',
        city: '',
        venue: '',
        q: '',
        past: false,
      }).map((item) => item.id),
    ).toEqual(expect.arrayContaining(['a', 'c']));
    expect(
      filterEvents(all, {
        region: 'uusimaa',
        city: '',
        venue: '',
        q: '',
        past: false,
      }),
    ).toHaveLength(2);
    expect(cityOptions(all, 'fi-FI', '', 'pirkanmaa')).toEqual(['Tampere']);
  });

  it('keeps the region in the URL', () => {
    expect(parseEventsSearch({ region: 'lappi' })).toEqual({ region: 'lappi' });
    expect(parseEventsSearch({ region: 'atlantis' })).toEqual({});
    expect(
      eventsFiltersToSearch({ ...DEFAULT_EVENTS_FILTERS, region: 'kainuu' }),
    ).toEqual({ region: 'kainuu' });
  });
});
