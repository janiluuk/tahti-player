# Track audit: loudness and release polish suggestions

**Status:** partial

User asked (2026-12-13) for an Audit button on uploaded tracks that analyses the audio and suggests how to polish it for release, then (same day) an A/B waveform comparison in the dialog, with Apply making a new revision and setting it as primary.

Shipped in Next 51k (0.0.604):
- Studio track page → quick edits (⋯) → **Audit for release** (`views/studio/sound/audit/TrackAuditDialog.tsx`, lazy-loaded from `views/studio/sound/SoundHeader.tsx`).
- Analysis runs in the browser in a worker (`lib/trackAudit.ts`, `trackAudit.worker.ts`): BS.1770 integrated loudness with gating, 4× true peak, clipping runs, DC offset, silence at each end, edge levels, sample rate.
- Plain-language issues with a pre-ticked fix each: normalize to −14 LUFS, limiter at −1 dBTP, DC filter, trim silence, short fades.
- A/B: the chosen fixes are previewed on the decoded audio, re-measured, and drawn under the original on one height scale (ui `Waveform` `peakScale`); one shared playhead, Original / Polished switch keeps the same moment; before → after numbers.
- Apply builds one edit list (`applyAuditFixes`) and renders it with `renderEditorDraft(…, activate = true)`: a new revision that goes live at once; the original stays in Versions.

Next 51l (0.0.605): Studio → Music → Tracks row menu → Audio tools → Audit for release (opens the track page with `?audit=1`); loudness range (EBU Tech 3342) and mono compatibility (L/R correlation, mono-sum loudness drop) with plain-language warnings.

Left:
- [ ] One check with a real uploaded track on beta (long file memory; HLS-only sources show the "not available" message).
