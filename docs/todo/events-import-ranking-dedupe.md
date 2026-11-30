# Events importer: ranking and multi-night dedupe

**Status:** open

Slice 8 of [next-40.md](next-40.md). Kind: build. Parent: [events-import-daily.md](events-import-daily.md).

Prefer events with an image and ticket URL; collapse multi-night runs.

## Scope

- [ ] Rank candidates before the per-run cap: image present, ticket or info URL, venue spread, then start time.
- [ ] Collapse a multi-night run (same title and place, consecutive nights) into one listing with the first night, or keep nights but flag them.
- [ ] Matters most if the job ever publishes without review.

## Done when

Unit tests with a recorded fixture show the ordering and the collapsed run.
