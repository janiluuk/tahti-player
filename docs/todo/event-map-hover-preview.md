# Events map: hover preview, venues behind a button

**Status:** open

Requested 2026-12-12 for Discover → Events → map (`components/events/EventMap.tsx`).

- Hovering a pin (focus on keyboard, tap on touch) shows a mini preview of
  the events at that place, grouped by date: date heading, then title and
  start time, each linking to the event page; cap the list (e.g. 5) with
  "+N more" opening the place's list. Today the pin only has a plain
  Leaflet tooltip ("Place · N events", `discover:eventMap.pin`).
- Render the preview with React (portal into the Leaflet tooltip/popup) so it
  uses `@tahti-player/ui` pieces, `MediaArtwork` default artwork and i18n,
  not HTML strings.
- The row of place buttons (`data-testid="event-map-place"`) is hidden by
  default; a "Show venues" `Button` (aria-expanded) expands it. Clicking a pin
  still selects the place and shows its list below.
- Tests: hover/focus shows grouped preview; venues hidden until Show venues;
  story for the map with the preview open.
