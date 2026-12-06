# Admin: R2 and own-CDN usage (space and traffic)

**Status:** open

Board members see on the admin Storage page how much space and traffic each
storage backend uses, so they can watch costs and disk headroom.

## What exists (tahti-org `apps/api/src/routes/admin/storage.ts`)

- `GET /api/admin/storage`: per-user usage from Sound/StashFile, the API host's
  local disk, and an "objectStorage" block that is just the same per-user sum
  with a note that R2 has no total. No real R2 numbers, no traffic, nothing
  about MinIO (cdn.tahti.live) or tahti.local.

## Plan

1. **Own CDN (MinIO on vimage, later tahti.local; served as cdn.tahti.live via
   NPM on pi4):**
   - Space: per bucket from MinIO's metrics (`minio_bucket_usage_total_bytes`,
     `..._object_total`), read with a bearer JWT the API signs from its own
     MinIO keys (what `mc admin prometheus generate` produces); no new secret.
     Same call against tahti.local's MinIO (same keys), plus each disk's
     free/total.
   - Traffic: `minio_s3_traffic_sent_bytes` / `received_bytes` and request
     counts are counters since MinIO start, so a cron stores a daily snapshot
     and the page shows per-day deltas (last 30 days).
2. **Cloudflare R2 (`tahti-user-storage`):**
   - Space and object count: Cloudflare GraphQL `r2StorageAdaptiveGroups`.
   - Traffic: `r2OperationsAdaptiveGroups` (requests by Class A/B,
     `responseObjectSize` bytes), last 30 days, plus the estimated monthly
     bill from the free tier and list prices.
   - Needs `R2_ACCOUNT_ID` and an account API token with Account Analytics
     Read (`R2_API_TOKEN`); neither is in prod `stack.env` (checked
     2026-12-06). Until set, the page says so instead of showing 0.
3. **Storage:** `StorageUsageSnapshot` table (day, provider, host, bucket,
   bytes, objects, sentBytes, receivedBytes, requests) filled by a daily
   worker cron, so history survives MinIO restarts and vimage6 outages.
4. **API:** `GET /api/admin/storage/usage` returning current totals per
   provider/host/bucket plus the 30-day series. Shared zod schema in
   `@tahti/shared`.
5. **tahti-web admin Storage view:** "Storage backends" section with one card
   per backend (own CDN on vimage, tahti.local, Cloudflare R2): used / free,
   objects, traffic today and 30 days, a 30-day chart, and the R2 cost
   estimate. Uses `@tahti-player/ui` components; Storybook story.
6. What's new (Admin): "The Storage page shows how much space and traffic
   R2 and our own media servers use, so the board can see costs and disk
   room before they become a problem."

## Needs from the user

- A Cloudflare API token (Account Analytics Read) and the account id, stored
  in prod `stack.env` as `R2_API_TOKEN` / `R2_ACCOUNT_ID`.
