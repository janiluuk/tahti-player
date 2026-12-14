# Engineering leftovers (code, no external blocker)

**Status:** open

Collected 2026-12-14 (Next 100t) from the closed `partial` todos. Each is a slice someone can pick up; split it into its own todo when starting.

- [ ] Bundle: the English `web` / `common` catalogue still ships in the shell for every language (`languageStore` chunk, ~110 KB gzip); split the groups shared by Studio and admin (`multicastSection*`) and whatever the shell still imports. Re-measure first paint on slow 3G after the next `web-dist` budget run.
- [ ] Overlays: converge `@headlessui/react` + `@floating-ui/react-dom` + lazy `@radix-ui/react-dropdown-menu` onto one stack (low urgency).
- [ ] `motion`: `AnimatePresence` / `useReducedMotion` / `useIsPresent` / `MotionConfig` still load in the shell (small).
- [ ] Listening parties: Liquidsoap playout into the channel HLS output (same path as Tahti Selects) instead of client-side playback.
- [ ] AI DJ: requests only play when the track comes round in the rotation (jumping the queue needs an orchestrator queue); LLM event classification if the keyword filter lets non-music listings through.
- [ ] tahti-cli: a collection run can exit 0 with no output mid-download (`import-sets`, `collection`; find the unsettled promise); read the set-track `tags` and `description` tahti-org now returns (Next 100t).
- [ ] Internet radio Coming up: parsers for more stations' programme guides in `packages/shared/src/internet-radio*` (Radio Helsinki done).
- [ ] Events: more sources (other city APIs, promoter feeds).
- [ ] Optional: admin view of configured Discord event channels and the last import count; a Library sidebar entry for artist groups.
- [ ] Desktop: the peaks-only waveform embed (deferred by wavesurfer decision 6).
