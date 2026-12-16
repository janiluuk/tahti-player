import {
  CalendarDaysIcon,
  ChevronDownIcon,
  FilterIcon,
  LayoutGridIcon,
  MapIcon,
  SearchIcon,
  XIcon,
} from 'lucide-react';
import { useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  Button,
  Input,
  SegmentedControl,
  Select,
  Toggle,
  Tooltip,
} from '@tahti-player/ui';

import type { EventsHosted } from '../../lib/eventSource';
import { eventSourceFilterLabel } from '../../lib/eventSource';
import { isFinlandRegion } from '../../lib/finlandRegions';
import {
  hasActiveFilters,
  hasSecondaryFilters,
  type EventsRange,
} from './eventFilters';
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

/** Range, search and view stay visible; the rest open behind Filters. */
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
    sources,
    query,
    setQuery,
    set,
    setCity,
    setRegion,
    clear,
  } = state;
  const secondaryActive = hasSecondaryFilters(current);
  const customised =
    secondaryActive || hasActiveFilters({ ...current, q: query });
  const [filtersOpen, setFiltersOpen] = useState(secondaryActive);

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
      <div className="flex flex-wrap items-center gap-2">
        <Input
          type="search"
          className="min-w-[12rem] flex-1"
          aria-label={t('discover:discoverEventsFilters.search')}
          placeholder={t('discover:discoverEventsFilters.searchPlaceholder')}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          startAddon={<SearchIcon size={16} aria-hidden />}
        />
        <Tooltip
          content={
            filtersOpen
              ? t('discover:discoverEventsFilters.collapseFilters')
              : t('discover:discoverEventsFilters.expandFilters')
          }
          side="top"
        >
          <Button
            type="button"
            size="icon-sm"
            variant={secondaryActive ? 'secondary' : 'text'}
            aria-expanded={filtersOpen}
            aria-pressed={secondaryActive || undefined}
            aria-controls="discover-events-extra-filters"
            aria-label={
              filtersOpen
                ? t('discover:discoverEventsFilters.collapseFilters')
                : t('discover:discoverEventsFilters.expandFilters')
            }
            data-testid="discover-events-more-filters"
            onClick={() => setFiltersOpen((open) => !open)}
          >
            <FilterIcon size={15} aria-hidden />
            <ChevronDownIcon
              size={13}
              aria-hidden
              className={filtersOpen ? 'rotate-180' : ''}
            />
          </Button>
        </Tooltip>
        {customised ? (
          <Tooltip
            content={t('discover:discoverEventsFilters.clear')}
            side="top"
          >
            <Button
              type="button"
              size="icon-sm"
              variant="text"
              aria-label={t('discover:discoverEventsFilters.clear')}
              data-testid="discover-events-clear-filters"
              onClick={() => clear()}
            >
              <XIcon size={15} aria-hidden />
            </Button>
          </Tooltip>
        ) : null}
      </div>
      {filtersOpen ? (
        <div
          id="discover-events-extra-filters"
          className="border-border flex flex-col gap-3 border-t pt-3"
          data-testid="discover-events-extra-filters"
        >
          <div className="flex flex-wrap items-center gap-3">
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
            <Toggle
              checked={!current.musicOnly}
              onChange={(allEvents) => set({ musicOnly: !allEvents })}
              label={t('discover:discoverEventsFilters.includeAllEvents')}
              showLabel
            />
            <Toggle
              checked={current.cityEvents}
              onChange={(cityEvents) => set({ cityEvents })}
              label={t('discover:discoverEventsFilters.showCityEvents')}
              showLabel
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Select
              aria-label={t('discover:discoverEventsFilters.source')}
              value={current.source}
              onValueChange={(source) => set({ source })}
              options={[
                {
                  id: '',
                  label: t('discover:discoverEventsFilters.allSources'),
                },
                ...sources.map((source) => ({
                  id: source,
                  label: eventSourceFilterLabel(source),
                })),
              ]}
            />
            <Select
              aria-label={t('discover:discoverEventsFilters.region')}
              value={current.region}
              onValueChange={(region) =>
                setRegion(isFinlandRegion(region) ? region : '')
              }
              options={[
                {
                  id: '',
                  label: t('discover:discoverEventsFilters.allRegions'),
                },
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
                {
                  id: '',
                  label: t('discover:discoverEventsFilters.allCities'),
                },
                ...cities.map((city) => ({ id: city, label: city })),
              ]}
            />
            <Select
              aria-label={t('discover:discoverEventsFilters.venue')}
              value={current.venue}
              onValueChange={(venue) => set({ venue })}
              options={[
                {
                  id: '',
                  label: t('discover:discoverEventsFilters.allVenues'),
                },
                ...venues.map((venue) => ({ id: venue, label: venue })),
              ]}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
