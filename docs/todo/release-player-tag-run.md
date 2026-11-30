# Release Player: one real tag run

**Status:** blocked

Slice 31 of [next-40.md](next-40.md). Kind: ops. Parent: [release-player-workflow-broken.md](release-player-workflow-broken.md).

The root cause is fixed; a real tag push still needs the owner's go-ahead.

## Scope

- [ ] Merge, then run Release Player for an existing tag and confirm all four platform jobs finish.
- [ ] It builds a real release, so it needs explicit approval.

## Done when

All four jobs green on a real tag.
