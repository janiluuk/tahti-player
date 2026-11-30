# Visualizers follow the artwork colour

**Status:** open

Slice 16 of [next-40.md](next-40.md). Kind: build. Parent: [more-3d-visualizers.md](more-3d-visualizers.md).

Derive accent and highlight from the cover for every preset.

## Scope

- [ ] Feed `useDominantColor` of the current cover into `VisualizerScheme` (`accent`, `highlight`) so each preset, old and new, follows the artwork.
- [ ] Keep the channel scheme as the fallback when there is no cover or sample.

## Done when

Switching tracks changes the visualizer colours in Storybook and the full player; tests cover the fallback.
