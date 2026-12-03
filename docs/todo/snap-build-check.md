# Snap build check

**Status:** open

Slice 32 of [next-40.md](next-40.md). Kind: verify. Parent: [release-player-workflow-broken.md](release-player-workflow-broken.md).

Confirm the PR snap build passes.

## Scope

- [x] `release-snap.yml` already builds on PRs that touch `snap/**` without store secrets (upload/store steps are non-PR only). Verified in workflow 2026-12-03.
- [ ] Registering the name (`snapcraft register tahti-player`) and store secrets stay with the owner.

## Done when

Snap job green on a PR, or the failure recorded as its own slice.
