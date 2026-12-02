# Tahti Selects variety and admin browse across artists

**Status:** partial

## Done

- tahti-org#1160 (`feat(selects): varied rotation picks and a gallery that always has a selection`, merged to `main` 2026-11-30) carries the whole `feat/selects-rotation-variety` branch: `lib/varied-picks.ts` (`pickAcrossArtists`, `interleaveArtists`, `selectVariedSoundIds`), one-track-per-artist Fill rotation that skips the admin's own tracks, the gallery top-up to 10 when under 5 picks, admin browse matching title / artist / username / display name and interleaving artists, plus `varied-picks.test.ts` and `tahti-selects-variety.test.ts`. tahti-org#1166 then kept excluded artists out of Selects. Nothing from the branch is left off `origin/main`; the local branch and its worktree are gone.
- tahti-web: admin search placeholders and the Fill rotation description (EN + FI), What's new entries.

## Left

- [ ] Confirm #1160 and #1166 are live on production (merging tahti-org `main` deploys).
- [ ] On production, Admin → Selects → Fill rotation → Replace for a curated set (the gallery top-up covers the widget until then).
