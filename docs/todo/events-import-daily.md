# Event importer: more effective, refreshed daily

**Status:** partial

Requested 2026-11-30. Lives in `../tahti-org`: worker job `import-helsinki-music-events` (City of Helsinki Linked Events, DRAFT events hosted by the `tahti` account; the manual `apps/api/scripts/seed-helsinki-linked-events.ts` publishes a curated selection on the `yaniho` host account). The daily refresh (reschedule, cancel, drop, retry, paging, `HELSINKI_EVENTS_PER_RUN`) is in tahti-org PR 1164; see its HISTORY entry.

## Left

- [ ] Wider sources than the one Helsinki music keyword (more venues, keyword or area filter), per-source config.
- [ ] Better selection: prefer events with an image and a ticket URL, dedupe multi-night runs, spread across venues and genres (matters once the job publishes, not only drafts).
- [ ] Alert on repeated failure (same channel as the other worker jobs).
- [ ] After deploy, run the job once on production and check the log counts (imported, updated, cancelled, removed).

Open question for the product owner: should the daily job also cover other cities or sources beyond Helsinki, should imported events be marked "curated listing" in the UI, and should good ones publish without the board's review?
