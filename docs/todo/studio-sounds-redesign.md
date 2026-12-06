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
| Studio → Releases | Done (next-50i): bordered `release-filters` FilterBar chrome. |
| Studio → Clips / Radio | Clips (`StudioChannelClipsView`) has no secondary filter chip row — nothing to collapse (next-50i). |
| Studio → Collections | Done (next-50i): bordered `collection-filters` FilterBar + DJ set series hint. |
| Studio → Upload | Already focused; leave alone. |
| Studio home | Stats strips + quick links feel separate cards; optional unify later. |

Leftover: optional Studio home unify — **deferred** (next-50j); not a product call, skip until someone wants one composition for the hub stats strip.
