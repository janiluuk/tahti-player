import {
  CalendarDaysIcon,
  LayoutGridIcon,
  MapIcon,
  SearchIcon,
} from 'lucide-react';

import { useTranslation } from '@tahti-player/i18n';
import { Input, SegmentedControl, Select, Toggle } from '@tahti-player/ui';

import type { EventsHosted } from '../../lib/eventSource';
import { isFinlandRegion } from '../../lib/finlandRegions';
import type { EventsRange } from './eventFilters';
import type { DiscoverEventsState } from './useDiscoverEvents';

const RANGE_LABEL_KEYS = {
  upcoming: 'discover:discoverEventsFilters.rangeUpcoming',
  today: 'discover:discoverEventsFilters.rangeToday',
  week: 'discover:discoverEventsFilters.rangeWeek',
  month: 'discover:discoverEventsFilters.rangeMonth',
  next3months: 'discover:discoverEventsFilters.rangeNext3Months',
} as const satisfies Record<EventsRange, string>;

const HOSTED_LABEL_KEYS = {
  all: 'discover:discoverEventsFilters.hostedAll',
  artists: 'discover:discoverEventsFilters.hostedArtists',
  listings: 'discover:discoverEventsFilters.hostedListings',
} as const satisfies Record<EventsHosted, string>;

/** Range, past, city, venue, search and list / calendar controls of
 * Discover → Events. */
export function DiscoverEventsFilterBar({
  state,
}: {
  state: DiscoverEventsState;
}) {
  const { t } = useTranslation(['web', 'discover']);
  const {
    current,
    cities,
    regions,
    venues,
    query,
    setQuery,
    set,
    setCity,
    setRegion,
  } = state;
  return (
    <div className="flex flex-col gap-3" data-testid="discover-events-filters">
      <div className="flex flex-wrap items-center gap-3">
        {current.past ? null : (
          <SegmentedControl
            aria-label={t('discover:discoverEventsFilters.range')}
            className="tahti-hide-scrollbar flex-nowrap overflow-x-auto"
            value={current.range}
            onChange={(range) => set({ range })}
            options={(Object.keys(RANGE_LABEL_KEYS) as EventsRange[]).map(
              (id) => ({ id, label: t(RANGE_LABEL_KEYS[id]) }),
            )}
          />
        )}
        <SegmentedControl
          aria-label={t('discover:discoverEventsFilters.hosted')}
          className="tahti-hide-scrollbar flex-nowrap overflow-x-auto"
          value={current.hosted}
          onChange={(hosted) => set({ hosted })}
          options={(Object.keys(HOSTED_LABEL_KEYS) as EventsHosted[]).map(
            (id) => ({ id, label: t(HOSTED_LABEL_KEYS[id]) }),
          )}
        />
        <Toggle
          checked={current.past}
          onChange={(past) => set({ past })}
          label={t('discover:discoverEventsFilters.past')}
          showLabel
        />
        <SegmentedControl
          aria-label={t('discover:discoverEventsFilters.view')}
          className="sm:ml-auto"
          value={current.view}
          onChange={(view) => set({ view })}
          options={[
            {
              id: 'list',
              label: t('discover:discoverEventsFilters.viewList'),
              icon: <LayoutGridIcon size={15} />,
            },
            {
              id: 'calendar',
              label: t('discover:discoverEventsFilters.viewCalendar'),
              icon: <CalendarDaysIcon size={15} />,
            },
            {
              id: 'map',
              label: t('discover:discoverEventsFilters.viewMap'),
              icon: <MapIcon size={15} />,
            },
          ]}
        />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <Input
          type="search"
          aria-label={t('discover:discoverEventsFilters.search')}
          placeholder={t('discover:discoverEventsFilters.searchPlaceholder')}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          startAddon={<SearchIcon size={16} aria-hidden />}
        />
        <Select
          aria-label={t('discover:discoverEventsFilters.region')}
          value={current.region}
          onValueChange={(region) =>
            setRegion(isFinlandRegion(region) ? region : '')
          }
          options={[
            { id: '', label: t('discover:discoverEventsFilters.allRegions') },
            ...regions.map((region) => ({
              id: region,
              label: t(`discover:finlandRegions.${region}`),
            })),
          ]}
        />
        <Select
          aria-label={t('discover:discoverEventsFilters.city')}
          value={current.city}
          onValueChange={setCity}
          options={[
            { id: '', label: t('discover:discoverEventsFilters.allCities') },
            ...cities.map((city) => ({ id: city, label: city })),
          ]}
        />
        <Select
          aria-label={t('discover:discoverEventsFilters.venue')}
          value={current.venue}
          onValueChange={(venue) => set({ venue })}
          options={[
            { id: '', label: t('discover:discoverEventsFilters.allVenues') },
            ...venues.map((venue) => ({ id: venue, label: venue })),
          ]}
        />
      </div>
    </div>
  );
}
