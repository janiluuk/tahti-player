import { createRoute, redirect } from '@tanstack/react-router';

import { parseDiscoverSearch } from '../lib/discoverTabs';
import { parseRadioSearch } from '../lib/radioTabs';
import { ListenView } from '../views/ListenView';
import { appLayoutRoute } from './router-core';
import {
  DiscoverView,
  EventPostView,
  EventView,
  RadioScheduleView,
  RadioShowView,
  RadioStationView,
  SearchResultsView,
  TagSearchView,
} from './router-lazy-views';

export const listenRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/',
  validateSearch: parseRadioSearch,
  component: ListenView,
});

export const listenFeedRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/listen/feed',
  beforeLoad: () => {
    throw redirect({ to: '/discover', search: { tab: 'feed' } });
  },
});

export const listenFavoritesRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/listen/favorites',
  beforeLoad: () => {
    throw redirect({ to: '/library/favorites' });
  },
});

export const listenHistoryRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/listen/history',
  beforeLoad: () => {
    throw redirect({ to: '/library/history', replace: true });
  },
});

export const radioRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/radio',
  validateSearch: parseRadioSearch,
  beforeLoad: ({ search }) => {
    throw redirect({ to: '/', search, replace: true });
  },
});

export const discoverRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/discover',
  validateSearch: parseDiscoverSearch,
  component: DiscoverView,
});

export const tagSearchRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/search',
  validateSearch: (
    search: Record<string, unknown>,
  ): { tag?: string; q?: string } => ({
    tag:
      typeof search.tag === 'string' && search.tag.trim()
        ? search.tag.trim()
        : undefined,
    q:
      typeof search.q === 'string' && search.q.trim()
        ? search.q.trim()
        : undefined,
  }),
  component: function TagSearchRoute() {
    const { tag, q } = tagSearchRoute.useSearch();
    return tag ? (
      <TagSearchView tag={tag} />
    ) : (
      <SearchResultsView q={q ?? ''} />
    );
  },
});

export const scheduleRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/schedule',
  validateSearch: (
    search: Record<string, unknown>,
  ): { station?: 'radio' | 'mine' } => ({
    station:
      search.station === 'mine'
        ? 'mine'
        : search.station === 'radio'
          ? 'radio'
          : undefined,
  }),
  component: RadioScheduleView,
});

export const radioShowRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/radio/show/$channelSlug',
  component: () => {
    const { channelSlug } = radioShowRoute.useParams();
    return <RadioShowView channelSlug={channelSlug} />;
  },
});

export const radioStationRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/radio/station/$stationId',
  component: () => {
    const { stationId } = radioStationRoute.useParams();
    return <RadioStationView stationId={stationId} />;
  },
});

export const themesRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/themes',
  beforeLoad: () => {
    throw redirect({ to: '/settings/$section', params: { section: 'themes' } });
  },
});

export const eventsRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/events',
  beforeLoad: () => {
    throw redirect({ to: '/discover', search: { tab: 'events' } });
  },
});

export const eventRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/events/$eventId',
  component: () => {
    const { eventId } = eventRoute.useParams();
    return <EventView eventId={eventId} />;
  },
});

export const eventNewRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/events/new',
  component: () => <EventPostView />,
});

export const eventEditRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/events/$eventId/edit',
  component: () => {
    const { eventId } = eventEditRoute.useParams();
    return <EventPostView eventId={eventId} />;
  },
});
