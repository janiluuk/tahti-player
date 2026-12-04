# Listen: seamless Spotify / SoundCloud playlist pick

**Status:** open

Requested 2026-12-04: Add widget on Listen should make picking a Spotify or
SoundCloud playlist one-tap. Paste stays as a smart fallback.

## Plan

- [x] Org: Spotify user OAuth + `GET /api/me/spotify/playlists` (tokens on User) — tahti-org#1194
- [x] Web: list-first dialog, connect CTAs, one-tap add, paste auto-name
- [x] Stories + tests; What's new; allowlist until OpenAPI release
- [x] Merge with group-cover CI fix; fold events prod-run counts

## Done when

Connect → see your playlists → tap adds a Listen row and closes. Paste still
works and fills the row name from metadata when empty.
