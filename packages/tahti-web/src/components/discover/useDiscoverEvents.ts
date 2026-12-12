import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { toBcp47 } from '@tahti-player/i18n';

import type { FetchMeta } from '../../api/client';
import {
  fetchEventCalendar,
  type CalendarEvent,
} from '../../api/event-calendar';
import type { EventsHosted } from '../../lib/eventSource';
import { sourceOptions } from '../../lib/eventSource';
import { currentLocale } from '../../lib/locale';
import {
  cityOptions,
  DEFAULT_EVENTS_FILTERS,
  eventCity,
  eventsWindow,
  filterEvents,
  hasActiveFilters,
  hasSecondaryFilters,
  regionOptions,
  venueOptions,
  type EventsFilters,
} from './eventFilters';

export const SEARCH_DEBOUNCE_MS = 250;

type Change = (next: EventsFilters, options?: { replace?: boolean }) => void;

export type DiscoverEventsState = ReturnType<typeof useDiscoverEvents>;

/** "All" loads artists' events and city listings separately, so the list
 * cap on hundreds of imported concerts never drops an artist's show. */
async function loadCalendar(
  window: { from: Date; to: Date },
  hosted: EventsHosted,
): Promise<{ data: CalendarEvent[]; meta: FetchMeta }> {
  if (hosted !== 'all') {
    return fetchEventCalendar({ ...window, hosted });
  }
  const [artists, listings] = await Promise.all([
    fetchEventCalendar({ ...window, hosted: 'artists' }),
    fetchEventCalendar({ ...window, hosted: 'listings' }),
  ]);
  const byId = new Map<string, CalendarEvent>();
  for (const event of [...artists.data, ...listings.data]) {
    byId.set(event.id, event);
  }
  return {
    data: [...byId.values()].sort((a, b) => a.startAt.localeCompare(b.startAt)),
    meta: artists.meta.reason ? artists.meta : listings.meta,
  };
}

/** Loads the calendar window for the chosen range / past view and applies
 * the city, venue and (debounced) text filters on the client. */
export function useDiscoverEvents(
  filters: EventsFilters | undefined,
  onFiltersChange: Change | undefined,
) {
  const [own, setOwn] = useState(DEFAULT_EVENTS_FILTERS);
  const current = filters ?? own;
  const change: Change = useCallback(
    (next, options) => {
      if (onFiltersChange) {
        onFiltersChange(next, options);
      } else {
        setOwn(next);
      }
    },
    [onFiltersChange],
  );
  const locale = toBcp47(currentLocale());
  const [reloadKey, setReloadKey] = useState(0);
  const [loaded, setLoaded] = useState<CalendarEvent[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState(current.q);

  const { range, past, hosted } = current;
  useEffect(() => {
    let cancelled = false;
    setLoaded(null);
    void loadCalendar(eventsWindow({ range, past }), hosted).then((result) => {
      if (cancelled) {
        return;
      }
      setLoaded(result.data);
      setError(
        result.meta.source === 'api' ? (result.meta.reason ?? null) : null,
      );
    });
    return () => {
      cancelled = true;
    };
  }, [range, past, hosted, reloadKey]);

  useEffect(() => {
    setQuery(current.q);
  }, [current.q]);

  const latest = useRef({ current, change });
  latest.current = { current, change };
  useEffect(() => {
    if (query.trim() === current.q) {
      return;
    }
    const timer = window.setTimeout(() => {
      const { current: now, change: commit } = latest.current;
      commit({ ...now, q: query.trim() }, { replace: true });
    }, SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [query, current.q]);

  const cities = useMemo(
    () => cityOptions(loaded ?? [], locale, current.city, current.region),
    [loaded, locale, current.city, current.region],
  );
  const regions = useMemo(
    () => regionOptions(loaded ?? [], current.region),
    [loaded, current.region],
  );
  const venues = useMemo(
    () => venueOptions(loaded ?? [], locale, current.city, current.venue),
    [loaded, locale, current.city, current.venue],
  );
  const sources = useMemo(
    () => sourceOptions(loaded ?? [], current.source),
    [loaded, current.source],
  );
  const visible = useMemo(
    () => filterEvents(loaded ?? [], current),
    [loaded, current],
  );

  return {
    current,
    loaded,
    visible,
    error,
    cities,
    regions,
    venues,
    sources,
    query,
    setQuery,
    filtered: hasActiveFilters(current),
    secondaryOpen: hasSecondaryFilters(current),
    retry: () => setReloadKey((key) => key + 1),
    set: (patch: Partial<EventsFilters>) => change({ ...current, ...patch }),
    setRegion: (region: EventsFilters['region']) => {
      const keepCity =
        !region ||
        !current.city ||
        cityOptions(
          (loaded ?? []).filter((event) => eventCity(event) === current.city),
          locale,
          '',
          region,
        ).length > 0;
      change({
        ...current,
        region,
        city: keepCity ? current.city : '',
        venue: keepCity ? current.venue : '',
      });
    },
    setCity: (city: string) => {
      const keepVenue =
        !city ||
        !current.venue ||
        venueOptions(loaded ?? [], locale, city).includes(current.venue);
      change({ ...current, city, venue: keepVenue ? current.venue : '' });
    },
    clear: () => {
      setQuery('');
      change({
        ...current,
        region: '',
        city: '',
        venue: '',
        q: '',
        hosted: 'all',
        source: '',
        musicOnly: true,
        past: false,
      });
    },
  };
}
