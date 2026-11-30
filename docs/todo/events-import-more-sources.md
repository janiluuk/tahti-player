# Events importer: more sources

**Status:** open

Slice 7 of [next-40.md](next-40.md). Kind: build. Parent: [events-import-daily.md](events-import-daily.md).

Beyond the single Helsinki music keyword.

## Scope

- [ ] `apps/worker/src/jobs/import-helsinki-music-events.ts` queries only `yso:p1808` for Helsinki.
- [ ] Make keywords and areas a list in config (env or a small table), run each source through the same fetch, refresh and dedupe path, and tag rows with their source.
- [ ] Start with Espoo and Vantaa music keywords from the same Linked Events API; other cities need the product answer in the parent todo.

## Done when

Two sources import in one run with tests per source; the per-run cap applies in total.
