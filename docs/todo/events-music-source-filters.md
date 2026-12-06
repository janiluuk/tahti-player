# Discover Events: music default, calendar source, clean filters

**Status:** partial

## Goal

- Default Discover → Events to music-related shows; toggle to include everything.
- Filter by calendar source (Tahti artists vs Helsinki / Espoo / Vantaa / …).
- Keep the search row clean: tuck region, city, venue, hosted, source, past and
  music scope behind a Filters button (SoundFilters pattern).

## Plan

1. Extend `EventsFilters` with `source` + `musicOnly` (default true); URL params.
2. Client music heuristic; imported listings always count as music.
3. Source options from loaded `importedFrom` + artists; fix source labels for
   Vantaa / Espoo division tags.
4. Collapse secondary filters behind Filters; primary: range, search, view.
5. Tests, i18n (en/fi discover), What's new, version bump.
