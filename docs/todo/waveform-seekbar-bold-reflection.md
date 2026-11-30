# WaveformSeekbar: bold bars and reflection

**Status:** open

Slice 1 of [next-40.md](next-40.md). Kind: build. Parent: [waveform-bold-reflection-cover-color.md](waveform-bold-reflection-cover-color.md).

DOM-bar seekbar gets the same bold floor and faded reflection as ui `Waveform`.

## Scope

- [ ] `WaveformSeekbar` (`packages/tahti-web/src/components/tahti/WaveformSeekbar.tsx`, used by `DiscoverWaveformPlayer`) still draws flat bars with a 6 % floor.
- [ ] Raise the floor and widen bars to match `BOLD_DRAW_OPTIONS` (`packages/ui/src/components/Waveform/waveformDraw.ts`); add a faded mirrored reflection inside the same box (CSS mask on a flipped copy), so the seek hit area and row height do not change.
- [ ] Keep the max-per-bucket resampling (`resamplePeaks`) so it stays accurate.

## Done when

Seekbar and `Waveform` look the same side by side in Storybook; `WaveformSeekbar.test.tsx` and the story plays pass.
