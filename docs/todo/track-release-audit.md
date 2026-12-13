# Track audit: loudness and release polish suggestions

**Status:** open

User asked (2026-12-13) for an Audit button on uploaded tracks that analyses the audio and suggests how to polish it for release.

- [ ] Studio track page (and the sounds list row menu): an **Audit** button that runs an analysis job and shows a report.
- [ ] Analysis (tahti-org worker, ffmpeg already in `tahti-stack-worker-1`): integrated loudness (LUFS), true peak, loudness range, clipping count, DC offset, leading / trailing silence, sample rate / bit depth, and mono compatibility.
- [ ] Suggestions, each with a one-click fix that makes a new version (keep the original):
  - normalize to a streaming target (around −14 LUFS, true peak ≤ −1 dBTP)
  - trim silence at the start and end (crop)
  - fade in / out
  - remove DC offset
  - warn about clipping it can't fix
- [ ] Reuse what exists: studio "Normalize audio" (`soundHeaderStates.normalizeAudio`), `views/studio/pro-editor/MasteringPanel.tsx`, `plugins/mastering/match.ts`, `lib/replayGain.ts`, sound versions API.
- [ ] Report in plain language ("Quieter than most streaming music: raise by 4 dB"), with the numbers behind a details toggle. Finnish strings.
- [ ] What's new line once it ships.
