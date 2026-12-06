# FEATURES — remaining / partial (open only)

Short extract from [`FEATURES.md`](FEATURES.md). Agents: prefer this file over the full matrix.

When an item ships: remove it here **and** from FEATURES Remaining; fold a one-liner to `docs/todo/HISTORY.md`.

- [ ] Radio channels beyond `tahti-radio`: programming for RADIO channels other than `tahti-radio` (no per-station calendar in the API). Done 2026-09-28: tahti-radio's Programming block lists the week of booked slots (#207); the 6 curated Finnish stations have in-app pages at `/radio/station/$stationId` (#208). 2026-09-30: the board sets a channel's kind (Artist / Radio station) from the admin user panel (#310, API tahti-org#571). **Further schedule model deferred** (DECISIONS 2026-12-06) until the owner picks.
- [ ] Track visualization video editor: full-screen editor built on PulseForge for making audio-reactive videos of a track. See `docs/todo/track-visualizer-video-editor.md`
- [ ] Server-side multitrack render (the theDAW multitrack editor runs in the browser beside trim mode)
- [ ] Smaller gaps from the 2026-08 route sweeps (theme PR token): see "Open from the 2026-08 route sweeps" in [`FEATURES.md`](FEATURES.md)
