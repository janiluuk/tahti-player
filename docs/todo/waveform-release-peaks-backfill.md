# Waveform backfill (release tracks)

**Status:** partial

## Goal

Fill empty waveforms on smart-link / release pages (e.g.
https://tahti.live/r/hollow-bell-minh-nguyen-vn-99dd25).

## Found (2026-12-06)

- The earlier "done in tree" items (smart-link peaks fallback, a
  `backfill-release-track-peaks` worker job, `release-track-peaks-gap-audit.mjs`)
  never landed on any tahti-org branch. `tahti-ops recover release-peaks`
  wraps a script that does not exist.
- Every READY Sound already has peaks (`peaks-gap-audit.mjs` site-wide: 0).
- 240 of 282 ReleaseTracks had no `peaks`; all 240 have audio. Minh Nguyen:
  15 tracks over Departure, Hollow Bell, Loose Ends, Slow Fade, Threshold.

## Done

- One-off peaks-only backfill in the worker container (download the track's
  flac/source/stream key → `extractWaveformPeaks` → update `ReleaseTrack.peaks`
  only; no re-transcode, no artist notices). Minh Nguyen's 15 written and
  checked, then the other 225 site-wide (240 filled, 0 failed).

## Left

1. tahti-org `apps/api/src/routes/releases/smartlink.ts`: select
   `peaks` on tracks, return it for unlinked tracks, fall back to it when a
   linked Sound has none. Until then `/api/v1/r/:slug` sends no peaks and the
   release page stays flat even though the data is there. (tahti-web already
   reads `SmartLinkTrack.peaks`.)
2. Make new uploads safe: `transcode-release-track` already stores peaks, so
   only the ~240 old rows were affected; drop `recover release-peaks` from
   tahti-ops or land the script it wraps.
