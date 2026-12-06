# Smart playlists on a real 10k+ library

**Status:** blocked

Slice 24 of [next-40.md](next-40.md). Kind: verify. Parent: [desktop-smart-playlists.md](desktop-smart-playlists.md).

None of the six PRs was tried in the running app.

## Scope

- [ ] In the desktop app with a real library, edit a rating and check the playlist counts update within a second.
- [ ] Check cached reads are cheap with the profiler.

## Done when

Timings recorded; a slow path becomes a slice.

## Decision (user, 2026-12-05)

The agent runs this check itself: desktop app on the Linux PC, live beta in Chrome with the e2e test accounts. Phone-only and screen-reader parts stay with the user.
