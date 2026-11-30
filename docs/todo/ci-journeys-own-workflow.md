# CI: journeys in their own workflow

**Status:** open

Slice 35 of [next-40.md](next-40.md). Kind: decision. Parent: [ci-performance-audit.md](ci-performance-audit.md).

So beta and Storybook deploys do not wait for the e2e journeys.

## Scope

- [ ] Product call: split the six journey shards into a separate workflow; deploys then depend only on build and tests.
- [ ] Trade-off: a deploy can ship before journeys finish.

## Done when

Decision recorded; a build slice follows if yes.
