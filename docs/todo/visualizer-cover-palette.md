# Visualizers: the cover art's whole colour scheme

**Status:** open

Requested 2026-12-12: make track visualizations take the cover art's colour
scheme so they feel tied to the art.

## What exists

- `lib/artworkVisualizerScheme.ts` derives two colours (accent, highlight)
  from the cover; `ChannelVisualizer` `followArtworkColor` is on in the
  full-screen player, Jam, the track page and the artist/channel stage.
  Presets get them through `scheme` in `VisualizerPreset.build`
  (`plugins/visualizers/types.ts`).

## To do

- [ ] Extract a palette of 4-6 colours from the cover (median cut or k-means
      on a downscaled canvas, off the main thread), ordered by area, plus the
      cover's overall brightness and saturation; cache per cover URL.
- [ ] Extend the scheme with `palette`, `background` (darkened dominant) and
      `mood` (bright/dark, vivid/muted) without breaking presets that read only
      `accent`/`highlight`.
- [ ] Use it in every preset: gradients and particle colours sampled across
      the palette, background tint, muted covers giving calmer motion.
      Audit presets that ignore `scheme` today.
- [ ] Ease from the old palette to the new one (~1 s) when the track changes.
- [ ] Keep contrast: lift colours too close to the background; respect the
      theme's light/dark mode for overlays.
- [ ] Tests for palette extraction (fixture images) and a Storybook story
      that cycles covers across presets.
