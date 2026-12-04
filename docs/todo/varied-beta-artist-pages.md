# Varied beta artist pages + new artwork presets

**Status:** open

## Goal

Replace the samey fluid-abstract cover presets with a more varied set, give
`@beta.tahti.live` artists distinct professional page layouts, and ship the
Studio content-type filter as coloured pills.

## Plan

1. Install 16 varied `artwork-presets/*.webp` in tahti-web public.
2. Expand SVG `placeholderArt` palettes/shapes so client-side fallbacks also vary.
3. Org ops script `vary-beta-artist-pages.ts`: rotate galleryMode / visualPreset /
   headerStyle / brandAccent; set release `artworkUrl` (clear `artworkKey`) and
   half of sound banners to presets.
4. Ship player (presets + pills + What’s new), deploy web, run script `--apply` on prod.

## Done when

- Player PR merged with new presets live on `/artwork-presets/`.
- Beta artist pages show distinct layouts and mixed covers after `--apply`.
