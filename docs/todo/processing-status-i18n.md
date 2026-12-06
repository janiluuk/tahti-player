# Processing status i18n

**Status:** open

## Problem

When a track is still processing, Studio showed the English default
`TrackProcessing` label `"Processing"` on the Tracks table and the sound
editor waveform slot, even with Finnish selected. Other surfaces already
called `t(...)`.

## Fix

- `SoundsListTable` status cell / phone badge: pass
  `studio:library.processing`.
- `SoundHeader` waveform placeholder: same key.

## Done when

Finnish UI shows Käsitellään (or the locale string) instead of Processing
on those two surfaces.
