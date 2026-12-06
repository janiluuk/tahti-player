# Waveform backfill (release tracks + Hollow Bell)

**Status:** blocked

## Goal

Fill empty waveforms on smart-link / release pages (e.g.
https://tahti.live/r/hollow-bell-minh-nguyen-vn-99dd25) and related Sound rows.

## Done in tree

1. Smart link API returns `ReleaseTrack.peaks` (and falls back to them when a
   linked Sound has no peaks) — tahti-org `apps/api/.../smartlink.ts`.
2. Worker job `backfill-release-track-peaks` +
   `scripts/release-track-peaks-gap-audit.mjs`.
3. `pnpm tahti-ops recover release-peaks` wrap + recover-peaks.md playbook.

## Left (needs LAN → vimage)

Hosts `192.168.2.100` / `vimage` were unreachable from this machine
(2026-12-06 evening: no route / incomplete ARP). When the lab is up:

```bash
# Deploy API + worker that include the new job / smartlink fix first.

pnpm tahti-ops recover release-peaks \
  --smart-link hollow-bell-minh-nguyen-vn-99dd25
pnpm tahti-ops recover release-peaks \
  --smart-link hollow-bell-minh-nguyen-vn-99dd25 --enqueue
# repeat until missingReleaseTrackPeaks is 0

pnpm tahti-ops recover peaks --slug minh-nguyen-vn
pnpm tahti-ops recover peaks --slug minh-nguyen-vn --enqueue
# profile / catalog sounds on that channel
```

Verify: reload `/r/hollow-bell-minh-nguyen-vn-99dd25` — track rows show bars.
