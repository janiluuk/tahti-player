# WaveformSeekbar: cover colours for played and unplayed

**Status:** open

Slice 2 of [next-40.md](next-40.md). Kind: build. Parent: [waveform-bold-reflection-cover-color.md](waveform-bold-reflection-cover-color.md).

Discover waveform player takes played/unplayed colours from the cover.

## Scope

- [ ] `WaveformSeekbar` already accepts `playedColor` / `unplayedColor`; `DiscoverWaveformPlayer` passes none.
- [ ] Sample the cover with `useDominantColor` and call `coverWaveformColors` (exported from `@tahti-player/ui`) with the theme's dark/light state.
- [ ] Priority stays: channel `colorScheme` accent/muted (`ChannelStagePlayer`) over cover colours over theme tokens.

## Done when

Played and unplayed differ in hue and lightness on light and dark themes; grey covers keep the theme colours; test covers the priority order.
