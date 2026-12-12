# Visualizers: the cover art's whole colour scheme

**Status:** partial

Requested 2026-12-12. Shipped in Next 51c: `lib/artworkPalette.ts` (median
cut + k-means, up to 5 colours by area), `useArtworkPalette` (cached per
URL), `artworkVisualizerScheme` sets accent (largest colourful area),
highlight (most different hue), `palette` and a near-black `bg` tint;
colour instances, cube field, aurora, fat lines and orbiting rings spread
across the palette (`schemePalette` / `paletteColor` / `paletteGradient`
in `plugins/visualizers/shared.ts`); the scene background eases over 1 s.

## Left

- [ ] Ease the scene's own colours between tracks (today the scene is
      rebuilt with the new scheme; only the background eases).
- [ ] Mood: calmer motion for muted, dark covers (brightness/saturation
      are available from the palette).
- [ ] Remaining presets that read only accent/highlight (lens flares,
      cloudscape, tunnel, water ripple, interactive points) could sample
      the palette too.
