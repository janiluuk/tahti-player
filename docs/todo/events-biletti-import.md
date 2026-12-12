# Events: import from biletti.fi with ticket availability

**Status:** open

Requested 2026-12-12: also get events from biletti.fi, with ticket
availability, merged with the current importers (city calendars,
Konekellari, Klubitus, Facebook Pages).

## Findings (2026-12-12)

- robots.txt allows event pages; disallows `/kassa`, `/oma-tili`, `/liput`,
  `/widget`. Don't touch those.
- Each event page `https://biletti.fi/e/<slug>` has schema.org `Event`
  JSON-LD: name, description, start/end (UTC), image, `location` (venue +
  street address, town, postcode), `offers.availability`
  (`InStock` / `SoldOut` / `LimitedAvailability` / `PreOrder`…), `offers.validFrom`
  (sale start), `performer`.
- Category pages (`/tulevat/live`, `/tulevat/klubi`, `/tulevat/stand-up`,
  `/tulevat/teatteri`) render client-side: no event links in the HTML. Find
  the listing source first: the site's `sitemap.xml` (the root one is a 404,
  check `robots.txt`/the page head), the public JSON the pages call on
  `api.biletti.fi`, or ask Biletti for a feed. Use only what the public pages
  themselves use; no login.

## To do

- [ ] Source of event URLs (above), music categories only (`live`, `klubi`);
      skip stand-up/theatre and anything under 15 (`event-import-filter.ts`).
- [ ] `apps/worker/src/jobs/import-club-events.ts`: a `biletti` source that
      reads the JSON-LD per event (polite delay like Klubitus), maps to
      `ExternalEventFields`, `eventUrl` = the Biletti page, position from the
      street address via the existing geocoder.
- [ ] Ticket availability: new `ArtistEvent.ticketAvailability`
      (`ON_SALE` / `SOLD_OUT` / `FEW_LEFT` / `NOT_YET` + `ticketSaleStartsAt`),
      refreshed on each run; DTO + event page/card badge ("Sold out",
      "Few tickets left", "On sale from …"). Other sources leave it null.
- [ ] Merge with existing listings: the same show from Klubitus/Konekellari/
      city calendar (same night, same venue, similar title) becomes one event
      — extend the same-night title dedupe in `external-event-upsert.ts` to
      match across sources and keep both links (prefer the ticket seller's
      link as `ticketUrl`).
- [ ] Cron: part of `import-helsinki-music-events` as its own `runCronTasks`
      task; tests with a recorded event-page fixture.
