# Waveforms: bolder, mirrored reflection, progress in the cover colour

**Status:** partial

Requested 2026-11-30. Shipped in 0.0.504 for ui `Waveform` (used by `AmbientTrackRow`, `PlayerWaveform` / `TrackHero`, the studio sound header and the track edit dialog): bold bars, baseline reflection, cover colour pair via `tintRgb`. See HISTORY.

## Left

- [ ] `WaveformSeekbar` (DOM bars, used by `DiscoverWaveformPlayer`) still draws flat bars: add the same bold floor, a faded reflection and `playedColor` / `unplayedColor` from the cover (`coverWaveformColors` in `@tahti-player/ui`).
- [ ] `PlayerWaveform` callers other than `TrackHero` (studio sound header, track edit dialog) pass no `coverUrl` yet.
- [ ] Storybook states for near-white and near-black covers and the no-cover fallback; refresh the visual snapshots; extend `use-cases-waveforms` e2e if selectors change.
- [ ] Check the played colour on a real playing track (the no-media story preview does not show progress); check bar width on a phone and the contrast on dark Gruvbox.
