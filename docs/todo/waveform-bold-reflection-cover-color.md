# Waveforms: bolder, mirrored reflection, progress in the cover colour

**Status:** open

Requested 2026-11-30. Applies to every peaks waveform that shows playback: ui `Waveform` (`packages/ui/src/components/Waveform`), `PlayerWaveform`, `WaveformSeekbar` and `DiscoverWaveformPlayer` (`packages/tahti-web/src/components/`). The Studio editor canvases (`WaveformCanvas`, `WaveformEditor`) are out of scope unless they share the same draw helper. Peaks come from the server; waveforms never decode audio in the browser, and that stays.

## Wanted

- [ ] Bolder bars: wider, fuller bars with a small gap and a higher floor so quiet passages still read, but keep it accurate. Same peak per bar, no smoothing that hides transients, no fake amplitude boost; normalise by the track's own max as today. Check bar width on phone, desktop and the small row waveforms.
- [ ] Reflection: draw a mirrored, faded copy of the waveform below it (about 30-40 % of the height, fading to transparent) so the bars look like they stand on a surface. Reflection follows the played/unplayed split. It must not change the hit area for seeking or the layout height budget of rows (draw inside the same box, or reserve the space in one place). Respect `prefers-reduced-motion` (no animated shimmer) and keep it cheap: one extra gradient pass, no per-frame re-layout.
- [ ] Progress colour from the cover: the played portion uses a colour taken from the track's cover art instead of the fixed theme accent, and the unplayed portion uses the inverse (the complementary or a muted counterpart) so progress stays obvious. Reuse the shared artwork colour sample the ambient cards already use (worklog 0.0.497); do not sample the image again per waveform. No cover or no sample falls back to the default artwork colour, then the theme accent. Check contrast of played versus unplayed against the background on light and dark themes (including dark Gruvbox), and make sure both stay distinguishable for colour-blind users (also differ in lightness, not hue only).
- [ ] One shared draw helper in `packages/ui` (bar geometry, reflection gradient, colour pair) so the four waveforms stay identical; keep the `Waveform` props backwards compatible (new optional `progressColor` / `reflection`).
- [ ] Storybook: states for bold bars, reflection on and off, cover colour (warm, cool, near-white and near-black covers) and the no-cover fallback; update the visual snapshots; extend `use-cases-waveforms` e2e if selectors change.
