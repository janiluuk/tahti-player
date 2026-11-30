# Waveform cover colours on the remaining callers

**Status:** open

Slice 3 of [next-40.md](next-40.md). Kind: build. Parent: [waveform-bold-reflection-cover-color.md](waveform-bold-reflection-cover-color.md).

Studio sound header, track edit dialog and analysis section pass the cover.

## Scope

- [ ] `PlayerWaveform` has `coverUrl` / `tintScheme`; only `TrackHero` passes them (0.0.504).
- [ ] Pass `coverUrl` from `SoundHeader` (`views/studio/sound/`) and `AudioTab` (`components/track-edit-dialog/`); decide for `TrackAnalysisSection`'s plain `Waveform`.
- [ ] Skip surfaces that sit on a fixed dark hero unless they pass `tintScheme="dark"`.

## Done when

Each caller either tints from its cover or has a one-line reason in the todo for staying on theme colours.
