# Events: clear filters button

**Status:** open

Requested 2026-12-12: when the listener has set their own filters on the
event listings (range, city, venue, source, search…), show an icon button
that clears them back to the defaults.

- Only visible when at least one filter differs from the default.
- `@tahti-player/ui` icon `Button` with a tooltip and an aria-label
  ("Clear filters"), i18n in en_US + fi_FI.
- Cover Discover → Events list and calendar views; test that it resets the
  URL/search params and the stored filter state.
