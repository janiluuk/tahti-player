# Events still list non-music city events by default; the switch doesn't work

**Status:** open

Reported 2026-12-16 after 0.0.648 ("Discover's event list … hide city calendars until you turn on Show city events"): non-music events still appear by default, and the Show city events switch in Filters has no visible effect.

## Code map

- `components/discover/eventFilters.ts`: `EventsFilters.cityEvents` (URL `?cityEvents=1`), `filterEvents()` drops events where `isCityCalendarEvent(event)` unless `cityEvents`, `hosted === 'listings'` or a `linkedevents-*` source is picked. `musicOnly` defaults on.
- `lib/eventSource.ts` `isCityCalendarEvent`: true only when `importedFrom` starts with `linkedevents-`.
- `components/discover/useDiscoverEvents.ts`: the only `filterEvents` caller. `api/upcoming-events.ts` sends `cityEvents=exclude` to the API (Upcoming widget).
- Filter UI: `components/discover/DiscoverEventsFilterBar.tsx`.

## Suspects

1. Imports whose `importedFrom` isn't `linkedevents-*` (Espoo's own instance `api.espoo.fi/events/v1`, other scrapers in `../tahti-org`) pass as "not city", so they show by default, and the switch can't hide or show them. List the real `importedFrom` values on beta/prod and match them all, ideally with an `isCityCalendar` flag from the API instead of a prefix guess.
2. The `/events` page and other lists may not go through `filterEvents` (only `useDiscoverEvents` does), so the default and the switch apply to Discover only.
3. The switch writes `cityEvents` to the URL, but the route's `validateSearch` might drop it. Check the round trip (`parseEventsSearch` ~l.128 → `toSearch` ~l.165) and that the list re-filters.
4. `musicOnly` vs city: non-music events posted by artists or other importers aren't covered by either flag.

## Plan

1. [ ] Reproduce on beta with the default filters and with the switch on, and record which `importedFrom` values leak.
2. [ ] Fix the classification (API flag or a full source list) and make every events list use the same filter.
3. [ ] Tests: `eventFilters.test.ts` cases for each source, plus an e2e that toggles the switch and sees the count change.
