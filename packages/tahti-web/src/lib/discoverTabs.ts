import {
  parseEventsSearch,
  type EventsSearch,
} from '../components/discover/eventFilters';

export type DiscoverTab =
  'discover' | 'feed' | 'events' | 'parties' | 'artists' | 'venues' | 'groups';

export type FeedView = 'stories' | 'calendar';

export type DiscoverSearch = EventsSearch & {
  tab?: Exclude<DiscoverTab, 'discover'>;
  view?: 'calendar' | 'map';
};

const SEARCH_TABS = new Set<Exclude<DiscoverTab, 'discover'>>([
  'feed',
  'events',
  'parties',
  'artists',
  'venues',
  'groups',
]);

export function parseDiscoverSearch(
  search: Record<string, unknown>,
): DiscoverSearch {
  const tab = search.tab;
  return {
    tab:
      typeof tab === 'string' &&
      SEARCH_TABS.has(tab as Exclude<DiscoverTab, 'discover'>)
        ? (tab as Exclude<DiscoverTab, 'discover'>)
        : undefined,
    ...(tab === 'feed' && search.view === 'calendar'
      ? { view: 'calendar' as const }
      : {}),
    ...(tab === 'events' ? parseEventsSearch(search) : {}),
  };
}

export function discoverTabFromSearch(tab: unknown): DiscoverTab {
  return typeof tab === 'string' &&
    SEARCH_TABS.has(tab as Exclude<DiscoverTab, 'discover'>)
    ? (tab as Exclude<DiscoverTab, 'discover'>)
    : 'discover';
}
