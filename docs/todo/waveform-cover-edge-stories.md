# Waveform stories for edge covers and snapshots

**Status:** open

Slice 4 of [next-40.md](next-40.md). Kind: build. Parent: [waveform-bold-reflection-cover-color.md](waveform-bold-reflection-cover-color.md).

Near-white, near-black, no-cover and dark Gruvbox stories; refresh snapshots.

## Scope

- [ ] Add `Waveform` stories for a near-white cover, a near-black cover, no cover (theme colours) and dark Gruvbox.
- [ ] Assert played and unplayed stay distinguishable (lightness gap) in a play or unit test.
- [ ] Re-record the ui/storybook snapshot group (`pnpm snapshots update ui`) and extend the `use-cases-waveforms` e2e journey if selectors changed.

## Done when

Stories and snapshots committed; CI storybook shards and the snapshot digest are green.
