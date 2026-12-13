# Right-click context menu on track listings

**Status:** open

## Goal

Right-clicking (secondary button / `contextmenu` event) anywhere on a track row in track listings (`TrackTable`, `AmbientTrackRow`, `PlayableTrackTable`) should open the track's `TrackContextMenu` at the pointer position — in addition to clicking the row's overflow (`…`) menu trigger.

## Notes

- `@radix-ui/react-context-menu` (or positioning the existing `TrackContextMenu` at the right-click `(clientX, clientY)` anchor) should preserve keyboard accessibility and still allow native context menu on links if Shift is held or on inputs.
- Keep `TrackContextMenu` lazy-loaded on first interaction so initial track-list bundles do not pull Radix menu code before the user clicks or right-clicks a row.
- Cover in Storybook (`TrackTable` / `TrackContextMenu`) and unit tests (`PlayableTrackContextMenu.test.tsx` + `TrackTable.test.tsx`).
