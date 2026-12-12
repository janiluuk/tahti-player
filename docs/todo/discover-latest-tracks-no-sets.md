# Discover: Latest tracks without DJ sets

**Status:** open

Requested 2026-12-12: the Discover "Uusimmat kappaleet" (Latest tracks)
widget should list tracks only, not DJ sets. DJ sets have their own opt-in
Latest DJ sets widget (`latest-dj-sets`, 50x).

- `latestWidgetFilters` in `components/discover/widgetMeta.ts` passes the
  user's filters through for `latest-tracks`; exclude `DJ_SET` there (API
  filter or client-side `isDjSet` split), keeping the user's own content
  type picks.
