# Track view: collapse group/playlist actions into an icon button

**Status:** open

## Goal

- In the track view, hide the "Add to group or playlist" action behind an icon button so the action row is less cluttered.

## Notes

- The action lives in `packages/tahti-web/src/views/track-detail/TrackHero.tsx` (`track-hero-actions`, the `PlusIcon` button that calls `setPlaylistOpen`).
- Keep the playlist panel itself (`AddToPlaylistPanel`) unchanged; only the trigger moves.
- Storybook-first: check the `TrackDetailView` stories and add a story state if the trigger changes.
