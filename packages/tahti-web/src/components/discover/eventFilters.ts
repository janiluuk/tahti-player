import type { CalendarEvent } from '../../api/event-calendar';
import {
  isCityCalendarEvent,
  matchesHosted,
  matchesSource,
  type EventsCalendarSource,
  type EventsHosted,
} from '../../lib/eventSource';
import {
  FINLAND_REGIONS,
  isFinlandRegion,
  regionForPlace,
  type FinlandRegion,
} from '../../lib/finlandRegions';
import { looksLikeMusicEvent } from '../../lib/musicEvent';

export type EventsRange =
  'upcoming' | 'today' | 'week' | 'month' | 'next3months';
export type EventsView = 'list' | 'calendar' | 'map';

export type EventsFilters = {
  range: EventsRange;
  past: boolean;
  region: FinlandRegion | '';
  city: string;
  venue: string;
  q: string;
  view: EventsView;
  hosted: EventsHosted;
  /** Empty = every calendar; `artists` or a Linked Events tag narrows it. */
  source: EventsCalendarSource;
  /** Default true: imported listings + artist posts that look like shows. */
  musicOnly: boolean;
  /** Default false: listings from the cities' own event calendars are hidden. */
  cityEvents: boolean;
};

/** URL form of `EventsFilters` under `/discover?tab=events`; defaults are
 * left out so the plain tab URL stays `?tab=events`. */
export type EventsSearch = {
  range?: Exclude<EventsRange, 'upcoming'>;
  past?: true;
  region?: FinlandRegion;
  city?: string;
  venue?: string;
  q?: string;
  view?: 'calendar' | 'map';
  hosted?: Exclude<EventsHosted, 'all'>;
  source?: Exclude<EventsCalendarSource, ''>;
  /** Present when the listener opts into every kind of event. */
  allEvents?: true;
  /** Present when the listener shows the cities' calendar listings. */
  cityEvents?: true;
};

export const DEFAULT_EVENTS_FILTERS: EventsFilters = {
  range: 'upcoming',
  past: false,
  region: '',
  city: '',
  venue: '',
  q: '',
  view: 'list',
  hosted: 'all',
  source: '',
  musicOnly: true,
  cityEvents: false,
};

const DAY = 86_400_000;
/** `GET /api/v1/events` rejects windows longer than this. */
export const MAX_WINDOW_DAYS = 92;

function text(value: unknown): string | undefined {
  const raw = typeof value === 'number' ? String(value) : value;
  return typeof raw === 'string' && raw.trim() ? raw.trim() : undefined;
}

export function parseEventsSearch(search: Record<string, unknown>) {
  const range = search.range;
  const out: EventsSearch = {};
  if (
    range === 'today' ||
    range === 'week' ||
    range === 'month' ||
    range === 'next3months'
  ) {
    out.range = range;
  }
  if (search.past === true || search.past === 'true' || search.past === '1') {
    out.past = true;
  }
  if (isFinlandRegion(search.region)) {
    out.region = search.region;
  }
  const city = text(search.city);
  const venue = text(search.venue);
  const q = text(search.q);
  if (city) {
    out.city = city;
  }
  if (venue) {
    out.venue = venue;
  }
  if (q) {
    out.q = q;
  }
  if (search.view === 'calendar' || search.view === 'map') {
    out.view = search.view;
  }
  if (search.hosted === 'artists' || search.hosted === 'listings') {
    out.hosted = search.hosted;
  }
  const source = text(search.source);
  if (source) {
    out.source = source;
  }
  if (
    search.allEvents === true ||
    search.allEvents === 'true' ||
    search.allEvents === '1' ||
    search.music === '0' ||
    search.music === false
  ) {
    out.allEvents = true;
  }
  if (
    search.cityEvents === true ||
    search.cityEvents === 'true' ||
    search.cityEvents === '1'
  ) {
    out.cityEvents = true;
  }
  return out;
}

export function eventsFiltersFromSearch(search: EventsSearch): EventsFilters {
  return {
    range: search.range ?? 'upcoming',
    past: search.past === true,
    region: search.region ?? '',
    city: search.city ?? '',
    venue: search.venue ?? '',
    q: search.q ?? '',
    view: search.view ?? 'list',
    hosted: search.hosted ?? 'all',
    source: search.source ?? '',
    musicOnly: search.allEvents !== true,
    cityEvents: search.cityEvents === true,
  };
}

export function eventsFiltersToSearch(filters: EventsFilters): EventsSearch {
  return parseEventsSearch({
    range: filters.range,
    past: filters.past || undefined,
    region: filters.region || undefined,
    city: filters.city,
    venue: filters.venue,
    q: filters.q,
    view: filters.view,
    hosted: filters.hosted,
    source: filters.source || undefined,
    allEvents: filters.musicOnly ? undefined : true,
    cityEvents: filters.cityEvents ? true : undefined,
  });
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Fetch window for the calendar endpoint. Forward ranges start at local
 * midnight today, the past view ends there, so today is never in both. */
export function eventsWindow(
  filters: Pick<EventsFilters, 'range' | 'past'>,
  now: Date = new Date(),
): { from: Date; to: Date } {
  const today = startOfDay(now);
  const max = MAX_WINDOW_DAYS * DAY;
  if (filters.past) {
    return { from: new Date(today.getTime() - max), to: today };
  }
  let to: Date;
  switch (filters.range) {
    case 'today':
      to = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
      break;
    case 'week': {
      const daysToMonday = 7 - ((today.getDay() + 6) % 7);
      to = new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate() + daysToMonday,
      );
      break;
    }
    case 'month':
      to = new Date(today.getFullYear(), today.getMonth() + 1, 1);
      break;
    case 'next3months':
      to = new Date(today.getFullYear(), today.getMonth() + 3, today.getDate());
      break;
    default:
      to = new Date(today.getTime() + max);
  }
  return {
    from: today,
    to: new Date(Math.min(to.getTime(), today.getTime() + max)),
  };
}

/** City of an event: the venue's city, else the first part of the typed
 * location ("Helsinki, Finland" → "Helsinki"). */
export function eventCity(event: CalendarEvent): string {
  return (
    event.venue?.city?.trim() ||
    (event.location ?? '').split(',')[0]?.trim() ||
    ''
  );
}

/** Finnish region of an event, from the venue's city or any part of the
 * typed location; null when the place is not a known Finnish town. */
export function eventRegion(event: CalendarEvent): FinlandRegion | null {
  return (
    regionForPlace(event.venue?.city) ??
    regionForPlace(event.location) ??
    regionForPlace(event.place)
  );
}

function inRegion(event: CalendarEvent, region: FinlandRegion | '') {
  return !region || eventRegion(event) === region;
}

/** Regions that have at least one loaded event, in the order of
 * `FINLAND_REGIONS`, plus the chosen one. */
export function regionOptions(
  events: CalendarEvent[],
  selected: FinlandRegion | '' = '',
): FinlandRegion[] {
  const present = new Set(events.map(eventRegion));
  return FINLAND_REGIONS.filter(
    (region) => present.has(region) || region === selected,
  );
}

export function eventVenueName(event: CalendarEvent): string {
  return event.venue?.name?.trim() || (event.place ?? '').trim();
}

function same(a: string, b: string) {
  return a.localeCompare(b, undefined, { sensitivity: 'base' }) === 0;
}

function uniqueSorted(values: string[], locale: string, keep: string) {
  const out: string[] = [];
  for (const value of [...values, keep]) {
    if (value && !out.some((existing) => same(existing, value))) {
      out.push(value);
    }
  }
  return out.sort((a, b) => a.localeCompare(b, locale));
}

export function cityOptions(
  events: CalendarEvent[],
  locale: string,
  selected = '',
  region: FinlandRegion | '' = '',
): string[] {
  return uniqueSorted(
    events.filter((event) => inRegion(event, region)).map(eventCity),
    locale,
    selected,
  );
}

/** Venues of the loaded events, only those in `city` when one is chosen. */
export function venueOptions(
  events: CalendarEvent[],
  locale: string,
  city = '',
  selected = '',
): string[] {
  const inCity = city
    ? events.filter((event) => same(eventCity(event), city))
    : events;
  return uniqueSorted(inCity.map(eventVenueName), locale, selected);
}

export function matchesQuery(event: CalendarEvent, q: string): boolean {
  const terms = q.toLocaleLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) {
    return true;
  }
  const haystack = [
    event.title,
    event.place,
    event.venue?.name,
    event.artistDisplayName,
  ]
    .filter(Boolean)
    .join(' ')
    .toLocaleLowerCase();
  return terms.every((term) => haystack.includes(term));
}

export function hasActiveFilters(
  filters: Pick<EventsFilters, 'city' | 'venue' | 'q'> &
    Partial<
      Pick<
        EventsFilters,
        'hosted' | 'region' | 'source' | 'musicOnly' | 'cityEvents'
      >
    >,
) {
  return Boolean(
    filters.region ||
    filters.city ||
    filters.venue ||
    filters.q.trim() ||
    filters.source ||
    filters.musicOnly === false ||
    filters.cityEvents === true ||
    (filters.hosted && filters.hosted !== 'all'),
  );
}

/** Filters tucked behind the Filters button (not the search field alone). */
export function hasSecondaryFilters(
  filters: Pick<
    EventsFilters,
    'region' | 'city' | 'venue' | 'hosted' | 'source' | 'musicOnly' | 'past'
  > &
    Partial<Pick<EventsFilters, 'cityEvents'>>,
) {
  return Boolean(
    filters.region ||
    filters.city ||
    filters.venue ||
    filters.source ||
    filters.past ||
    filters.musicOnly === false ||
    filters.cityEvents === true ||
    (filters.hosted && filters.hosted !== 'all'),
  );
}

/** Listable events matching city, venue and text; soonest first, or
 * newest first in the past view. */
export function filterEvents(
  events: CalendarEvent[],
  filters: Pick<EventsFilters, 'city' | 'venue' | 'q' | 'past'> &
    Partial<
      Pick<
        EventsFilters,
        'hosted' | 'region' | 'source' | 'musicOnly' | 'cityEvents'
      >
    >,
): CalendarEvent[] {
  const musicOnly = filters.musicOnly !== false;
  const source = filters.source ?? '';
  const showCity =
    filters.cityEvents === true ||
    filters.hosted === 'listings' ||
    source.startsWith('linkedevents-');
  const searching = Boolean(filters.q.trim());
  return events
    .filter(
      (event) =>
        event.status === 'PUBLISHED' &&
        event.visibility === 'PUBLIC' &&
        matchesHosted(event, filters.hosted ?? 'all') &&
        matchesSource(event, source) &&
        (showCity || !isCityCalendarEvent(event)) &&
        inRegion(event, filters.region ?? '') &&
        (!filters.city || same(eventCity(event), filters.city)) &&
        (!filters.venue || same(eventVenueName(event), filters.venue)) &&
        matchesQuery(event, filters.q) &&
        (!musicOnly || searching || looksLikeMusicEvent(event)),
    )
    .sort((a, b) =>
      filters.past
        ? b.startAt.localeCompare(a.startAt)
        : a.startAt.localeCompare(b.startAt),
    );
}
