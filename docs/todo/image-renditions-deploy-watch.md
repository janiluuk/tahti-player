# Image renditions: deploy and drain watch

**Status:** blocked

Slice 15 of [next-40.md](next-40.md). Kind: ops. Parent: [server-image-renditions.md](server-image-renditions.md).

Merge and deploy the tahti-org branch, then watch `light-daily` drain `remaining` to 0.

## Scope

- [x] Merged (#1161, #1204).
- [ ] Watch the first runs and confirm `remaining` reaches 0.

## Done when

`remaining` is 0 in the job log.

## Decision (user, 2026-12-05)

Agent rebases, pushes and opens the tahti-org PR; the user merges and deploys; then the agent watches the drain.

## 2026-12-05 check

Already merged: tahti-org#1161 (WebP renditions + nightly backfill, 2026-11-20) and #1204 (384 px copy). Nothing left to push. Keys are `<original>.w{256,384,640,1280}.webp`. The CDN answers 403 to direct requests (originals too), so the drain can't be confirmed from outside: read the worker log for `image-renditions-backfill` `remaining` on vimage (no prod ssh from this machine).
