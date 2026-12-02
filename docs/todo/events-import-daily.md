# Event importer: more effective, refreshed daily

**Status:** partial

Requested 2026-11-30. Lives in `../tahti-org`: worker job `import-helsinki-music-events` (City of Helsinki Linked Events, DRAFT events hosted by the `tahti` account; the manual `apps/api/scripts/seed-helsinki-linked-events.ts` publishes a curated selection on the `yaniho` host account). The daily refresh (reschedule, cancel, drop, retry, paging, `HELSINKI_EVENTS_PER_RUN`) is in tahti-org PR 1164; see its HISTORY entry.

## Left

- [ ] After deploy, run the job once on production and check the log counts (imported, updated, cancelled, removed).

Open question for the product owner: should the daily job cover other cities or sources beyond Helsinki, Espoo and Vantaa (tahti-org branch `feat/s30-events` adds those two), should imported events be marked "curated listing" in the UI, and should good ones publish without the board's review?
