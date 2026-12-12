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

Prod run 2026-12-04 (folded `events-import-prod-run.md`): 109 imported
(Helsinki 85, Espoo 17, Vantaa 4, Espoo events API 3), 70 folded, 423 skipped;
published artist events 12 → 521.

## 15+ filter and club sources (2026-12-12, tahti-org#1238)

- Linked Events `audience` / `audience_max_age` now count: child/family/school
  audiences and age caps under 15 are dropped; children's words match inside
  Finnish compounds.
- Konekellari (public `wp-json/konekellari/v1/events`) and Klubitus.org (week +
  event pages) import daily as `konekellari` / `klubitus`; web labels them and
  links "See it on Konekellari / Klubitus".
- Facebook Pages importer is still off until `FACEBOOK_EVENT_PAGES` +
  `FACEBOOK_GRAPH_TOKEN` are set; Facebook groups can't be read (Graph API
  dropped group access in 2024).
- No open API found for Turku (Linked Events host gone), Tampere (eventz.today)
  or Oulu / Jyväskylä.

## Clutter filter (2026-12-08, tahti-org#1236)

Helsinki listings were full of baby, children and community programme. The
importer now drops them (`apps/worker/src/lib/event-import-filter.ts`): family
keywords (baby, kids, family, school, play), family titles / descriptions /
places (family cafes, playgrounds), care-home visits, and community programme
(seniors, clubs, language cafes). Each nightly run also removes already
imported clutter that has no comments (`clutter removed N` in the log line).
Music events with a family word in the title still import when a music keyword
is present.

## Left

- [ ] After the first nightly run on the new filter, read `clutter removed N`
  and spot-check Discover → Events that no kids' or care-home listings remain;
  add keywords to the filter if some slipped through.

- [ ] Spot-check Discover → Events after a few nightly runs that the leftover
  queue keeps filling; only then raise cap / widen keywords if still thin.
  Dry hint (no prod): `pnpm tahti-ops check events-import --dry-run`.
- [~] Facebook (next-50s): `import-facebook-page-events` runs with the city import and reads upcoming events of the Pages in `FACEBOOK_EVENT_PAGES` via the Graph API (`FACEBOOK_GRAPH_TOKEN`, a Page token from someone who manages them); off until both are set. Event pages link the Facebook event. Facebook **groups** (e.g. "Techno tapahtumat Suomessa") have no API and refuse anonymous fetches; reading them would need a personal login, which is out. Left: the user's list of Pages, a Page token, then a dry run.
- [ ] Optional follow-on sources (other city APIs, promoter feeds) — new slice.

## Spot-check 2026-12-12 (next-50u)

- Production: 310 published events 12 Dec–9 Jan (302 with an image): Helsinki 240, Espoo events 43, Espoo 24, Vantaa 7. Newest `publishedAt` is 2026-12-06 10:54.
- A fresh run of the importer against an empty database (same code as `main`) finds 206 qualifying events, 148 in the same window, so production is not short of events.
- Ops: read the worker log line `import-helsinki-music-events` for the last few days to confirm the 03:35 run still fires; nothing new published in six days could also just mean the cities added nothing that passes the filters.
