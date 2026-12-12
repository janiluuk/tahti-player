# Player: crossfade between tracks

**Status:** open

Requested 2026-12-12: crossfade when switching tracks, and fade in/out on
stop/resume. Pause/resume fades shipped in 50y (`usePauseFade`, 0.3 s out,
0.5 s in). Left: an overlapping crossfade between tracks.

- Needs a second `<audio>` element (or a Web Audio graph per element) in
  `AudioEngine`: start the next track on the idle element, ramp both with
  `lib/audioFade.ts` (equal-power), then swap which element is "current".
- Triggers: auto-advance N seconds before the end (setting, default ~4 s,
  0 = off), and Next/Previous/picking another track (short, ~1 s).
- Skip for live streams, radio, HLS live, DJ sets/mixes that already blend,
  and gapless album playback (setting or release flag).
- Media Session, normalization gain, AirPlay (no Web Audio) and iOS (volume
  is read-only; needs the gain node) must keep working.
- Tests in `AudioEngine.*.test.tsx` style with fake timers.
