# Event page: large banner above the info

**Status:** open

Requested 2026-12-12: on the event page (`/events/$eventId`,
`views/EventView.tsx`) make the event banner much larger and place it on
top of the info (title, time, place, lineup, tickets) instead of beside it.

- Full content width, wide aspect (the banner crop is already wide), cover
  fit; default artwork via `MediaArtwork` when there is no banner.
- Keep the backdrop and the gallery; check mobile and the Storybook
  EventView stories.
