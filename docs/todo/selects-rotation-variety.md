# Tahti Selects variety and admin browse across artists

**Status:** partial

## Done

- tahti-org branch `feat/selects-rotation-variety` (worktree `../tahti-org-selects`, not pushed):
  - `lib/varied-picks.ts`: `pickAcrossArtists`, `interleaveArtists`, `selectVariedSoundIds` (top list, then newest; one per artist; listed artists only).
  - `POST /api/admin/tahti-selects/generate` (and the stream-start auto-fill) picks one track per artist and skips the curating admin's own tracks; `add` mode also skips artists already in the rotation.
  - `GET /api/v1/tahti-selects/gallery` tops a rotation under 5 picks up to 10 for display only (not saved), excluding artists already in it.
  - Admin browse (`/api/admin/tahti-radio/browse`, `/api/admin/tahti-selects/browse`) matches title, artist name, username and display name; without a query it lists 60 tracks interleaved across artists.
  - Tests: `varied-picks.test.ts`, `tahti-selects-variety.test.ts`; `tahti-selects-private.test.ts` no longer expects the gallery to equal the rotation exactly.
- tahti-web: admin search placeholders and the Fill rotation description (EN + FI), What's new entries.

## Left

- [ ] Push the tahti-org branch, open the PR, merge and deploy.
- [ ] On production, Admin → Selects → Fill rotation → Replace for a curated set (the gallery top-up covers the widget until then).
