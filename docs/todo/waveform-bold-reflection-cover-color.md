# Waveforms: bolder, mirrored reflection, progress in the cover colour

**Status:** partial

Requested 2026-11-30. Applies to every playback waveform. Done in 0.0.504 and 0.0.505: ui `Waveform` (bold bars, baseline reflection, cover colour pair via `tintRgb`, progress painted without media); `WaveformSeekbar` (bolder bars, mirrored reflection inside the same box); `PlayerWaveform` callers (track hero, studio sound header, track edit dialog) and `DiscoverWaveformPlayer` (cover colours). `TrackAnalysisSection` keeps theme colours on purpose: it is a static analysis graph with no playback progress. See HISTORY.

## Left

- [ ] One real-device check of played colour, bar width and contrast: [waveform-real-playback-check.md](waveform-real-playback-check.md) (blocked on a device).
