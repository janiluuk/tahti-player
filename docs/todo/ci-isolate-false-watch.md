# CI: watch runs with vitest isolate:false

**Status:** open

Slice 34 of [next-40.md](next-40.md). Kind: verify. Parent: [ci-performance-audit.md](ci-performance-audit.md).

Local shards went from ~85-93 s to ~15 s; watch for leaks in CI.

## Scope

- [ ] Look at the next ten master CI runs for flaky tahti-web test shards.
- [ ] Hunt leaks with `--sequence.shuffle.files --sequence.seed=<n>` (see `docs/agent/TESTING.md`).

## Done when

Ten runs without a leak-related failure, or the leak fixed.
