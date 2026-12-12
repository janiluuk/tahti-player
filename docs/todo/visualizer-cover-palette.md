# Visualizers: the cover art's whole colour scheme

**Status:** partial

Requested 2026-12-12. Shipped in Next 51c: `lib/artworkPalette.ts` (median
cut + k-means, up to 5 colours by area), `useArtworkPalette` (cached per
URL), `artworkVisualizerScheme` sets accent (largest colourful area),
highlight (most different hue), `palette` and a near-black `bg` tint;
colour instances, cube field, aurora, fat lines and orbiting rings spread
across the palette (`schemePalette` / `paletteColor` / `paletteGradient`
in `plugins/visualizers/shared.ts`); the scene background eases over 1 s.

Next 51d: the scene fades out and back in with the new colours when the
cover changes (`SCHEME_FADE_OUT_MS` / `SCHEME_FADE_IN_MS` in
`ThreeVisualizer`), `coverMotion` speeds (0.7 dark/muted, 1.15
bright/vivid), and tunnel, lens flares, spotlights and clouds use the
palette.

## Left

- [ ] Water ripple, interactive points, line tangle, reactive grid and the
      backdrop presets still use accent/highlight only.
