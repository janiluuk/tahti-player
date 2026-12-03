# CI: journeys in their own workflow

**Status:** open

Slice 35 of [next-40.md](next-40.md). Kind: decision. Parent: [ci-performance-audit.md](ci-performance-audit.md).

So beta and Storybook deploys do not wait for the e2e journeys.

## Scope

- [x] Product call: split the six journey shards into a separate workflow; deploys then depend only on build and tests.
- [x] Trade-off: a deploy can ship before journeys finish. Recorded in `docs/DECISIONS.md` (2026-12-03).

## Done when

Decision recorded; build slice shipped in `.github/workflows/e2e-journeys.yml` (journeys removed from the required `CI` gate). Fold this file when the PR merges.
