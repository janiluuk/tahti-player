# CI: watch runs with vitest isolate:false

**Status:** partial

Slice 34 of [next-40.md](next-40.md). Kind: verify. Parent: [ci-performance-audit.md](ci-performance-audit.md).

Local shards went from ~85-93 s to ~15 s; watch for leaks in CI.

## Scope

- [x] Look at the next ten master CI runs for flaky tahti-web test shards: `pnpm tahti-ops check ci-master` (needs `gh auth login`; `--limit <n>`, `--strict`) lists the last runs of `ci.yml` on master with each red run's failing jobs and steps. 2026-12-06: 4 success, 3 cancelled, 3 failure; the failures were Storybook plays shard 3/3 (twice) and the player frontend build, none a tahti-web vitest shard.
- [x] Hunt leaks with `--sequence.shuffle.files --sequence.seed=<n>` (2026-12-02): seeds 101 and 303 failed 4 files each, 202 passed. Fixed: `studio-sound-processing.test.ts` ran against the real request helper despite `vi.mock('./studio-request')` (now a fetch spy); `EventGalleryField` lost the `uploading: true` report when both instant mock uploads landed in one render (uploads now wait on a gate); `HomeNews`, `SettingsPanels` and `StudioProEditorView` waited on lazy chunks with the default 1 s (now 5-15 s). After the fixes seeds 101, 303 and 621549 pass. `pnpm test:shuffle` (`packages/tahti-web/scripts/test-shuffle.mjs`) repeats the hunt.

## Done when

Ten runs without a leak-related failure, or the leak fixed.
