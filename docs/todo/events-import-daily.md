# Event importer: more effective, refreshed daily

**Status:** partial

Requested 2026-11-30, extended 2026-12-04 ("parse and find more events and
make the event scraping daily to add new events"). Lives in `../tahti-org`:
worker job `import-helsinki-music-events` (03:35 daily).

## Shipped (Next 30c, tahti-org#1180 + #1181, tahti-player#2244)

- Published on import (`EVENTS_IMPORT_PUBLISH`, default on); earlier upcoming
  drafts are published on the next run; a listing the board hid stays hidden.
- Sources: the city of Helsinki's Linked Events API (Helsinki, Espoo, Vantaa)
  and Espoo's own instance (`api.espoo.fi/events/v1`, `LINKED_EVENTS_ESPOO_API`).
- Keywords: music, concerts and gigs; exhibitions, courses, workshops and
  3+ day runs skipped. Cap 400 per run (`HELSINKI_EVENTS_PER_RUN`).
- Other cities' copies of a show fold by title, place and night; new
  listings link to verified venues by name and town.
- API: `importedFrom` on event DTOs, `hosted=all|artists|listings` filter,
  `PATCH /api/admin/events/:id/listing`, `POST /api/admin/events/import`.
- Web: source label + organiser link, Who posted it filter, Coming up
  artists first, board Hide / Import now buttons.

Dry run against the live APIs on 2026-12-04: 400 imported (Helsinki 319,
Espoo 71, Vantaa 10, all with images), 72 folded, 126 left for the next day.

## Left

- [ ] **More events on the site (requested 2026-12-04):** extract / import
  enough city-calendar listings that Discover → Events (and the public
  listings feed) feels populated — not a thin sample.
  1. Run the production import once and record counts
     ([events-import-prod-run.md](events-import-prod-run.md)).
  2. If the site still looks sparse after a full 400-cap run: raise or
     page the cap, widen keywords / divisions, or pull the leftover queue
     from the dry-run (126 left for “next day”) so subsequent nightly
     runs fill in; confirm published rows actually appear on the web.
  3. Optional follow-on sources only after Linked Events is clearly
     emptying into the UI (other city APIs, promoter feeds — new slice).
