# Track audit: colour-coded values and a clipping warning

**Status:** open

Requested 2026-12-16. Studio → a sound → Audit (`views/studio/sound/audit/`: `TrackAuditDialog.tsx`, `TrackAuditComparison.tsx`, analysis in `trackAudit.worker.ts`).

## Goal

- Make the values visual: colour each metric (integrated LUFS, true peak, loudness range, and so on) green / amber / red against its target range, so a glance shows what is fine and what needs work. Use theme colour tokens and keep the number and a text label, so colour is never the only signal.
- Clipping: the worker already counts clipped samples and raises a `clipping` issue. Add a "clips a lot" level (share of clipped samples and runs of consecutive full-scale samples, not single overs) and show a prominent warning for it, with a plain explanation and a pointer to mastering.

## Done when

- Every metric in the audit shows its state in colour plus text, in light and dark themes.
- A track that clips heavily gets a clear warning; occasional single overs stay a minor note.
- Tests for the thresholds and the warning; story updated; What's new line.
