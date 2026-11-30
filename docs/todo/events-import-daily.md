# Event importer: more effective, refreshed daily

**Status:** open

Requested 2026-11-30. Lives in `../tahti-org`: `apps/api/scripts/seed-helsinki-linked-events.ts` (City of Helsinki Linked Events, listed on the `yaniho` host account; shown on Discover → Events and the `upcoming-events` widget). Today it is a script someone runs by hand on production, so the selection goes stale.

## Wanted

- [ ] Run it daily on a schedule: move the logic out of the script into a worker job (`apps/worker`, `WORKER_CRON_JOBS` in `cron-manifest`, same pattern as `light-daily`), keep the script as a thin CLI over the same function for manual runs. Run it once a day at a quiet hour; log the result (fetched, inserted, updated, removed).
- [ ] Refresh the selection, not only append: update changed events (time, venue, cancelled or `event_status` other than `EventScheduled`), remove listings whose source event was cancelled or no longer returned, and drop past events. Today it only inserts and is idempotent on `(userId, title, startAt)`, so a rescheduled show is duplicated.
- [ ] Make it more effective: store the Linked Events id on the row (`externalId` + source) and match on that instead of title and start; follow `meta.next` paging to the end, not the fixed 80 cap; widen sources beyond the 11 hard-coded venue ids (keyword or area filter, more venues) with the per-run cap (`MAX_EVENTS`) moved to config; better ranking (prefer events with an image and a ticket URL, dedupe multi-night runs, spread across venues and genres) so the 12 shown are a good mix.
- [ ] Make failures safe: a failed fetch or an empty response never wipes existing listings; retry with backoff; alert on repeated failure (same channel as other worker jobs).
- [ ] Keep the attribution (CC BY 4.0), image licence filtering (`event_only` skipped) and no follower notifications for imported rows.
- [ ] Tests in `apps/worker` / `apps/api` with a recorded Linked Events fixture: insert, update on reschedule, remove on cancel, empty-response guard, cron manifest entry. Document the job in `docs/` (tahti-org) and run it once on production after deploy.

Open question for the product owner: should the daily job also cover other cities or sources beyond Helsinki, and should imported events be marked "curated listing" in the UI?
