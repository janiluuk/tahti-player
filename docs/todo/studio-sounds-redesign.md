# Studio Sounds redesign

**Status:** partial

## Goal

- One solid professional Tracks surface (filters + list as one composition).
- Bigger waveforms on the default density.
- Types under a dropdown multiselect (default: all).
- Remove the pinned counter from the filter bar.
- Audit other Studio pages for the same filter/chrome patterns.

## Done

1. `MultiSelectMenuButton` in `@tahti-player/ui`.
2. `SoundFilters` type pills → multiselect; pinned counter removed; bordered filter block.
3. Comfortable/compact waveform + art sizes bumped.
4. Stories/tests updated for the new filter row.

## Studio audit — similar polish candidates

| Surface | Finding |
| --- | --- |
| Studio → Releases | Type/status often as pill rows; same multiselect + bordered filter bar pattern. |
| Studio → Clips / Radio | Filter chips and counts compete with primary actions; collapse secondary filters. |
| Studio → Collections | Dense toolbars without a single containing surface; adopt `sound-filters` chrome. |
| Studio → Upload | Already focused; leave alone. |
| Studio home | Stats strips + quick links feel separate cards; optional unify later. |

Leftover: apply the same filter chrome to Releases (separate slice).
