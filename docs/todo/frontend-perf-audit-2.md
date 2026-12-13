# Frontend performance audit (round 2)

**Status:** open

User asked (2026-12-13) for another pass to make tahti-web as lightweight as possible.

- [ ] `pnpm --filter @tahti-player/tahti-web build` with the bundle visualizer; list the largest chunks and what pulls them into the entry.
- [ ] Check the first-load route (Listen) for eager imports that can be lazy (charts, editors, waveform, admin/studio code, locale JSON beyond the active language).
- [ ] Check duplicate dependencies and icon imports that defeat tree-shaking.
- [ ] Measure Lighthouse / web-vitals on the mock app before and after; record numbers here.
