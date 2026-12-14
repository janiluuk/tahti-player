# Engineering leftovers (code, no external blocker)

**Status:** open

Collected 2026-12-14 (Next 100t) from the closed `partial` todos. Each is a slice someone can pick up; split it into its own todo when starting.

- [ ] Bundle: the English `web` catalogue in the shell (`languageStore`, 98.6 KB gzip after Next 100u, initial `/` 460.8 KB gzip). Of its ~560 groups, about 130 (110 KB raw) are used by the eager shell and stay; the rest are used only by lazy route chunks that load no namespace yet (biggest: Help 4.9 KB, Onboarding, Radio schedule, Subscribe, My venues, Discussions, Notifications, Messages, Verify, Jam, each 1-2 KB raw). Next step: give those routes a namespace via `withXStrings` in `router/router-lazy-views.ts`, then move their groups. Method: build the static import graph from `main.tsx`, treat each `import()` site as loading the namespaces named by its `withXStrings` wrapper or `loadXNamespace()` call, intersect over all import sites to get the namespaces guaranteed for every module (ignore `idleRoutePrefetch`, which never renders), and move a group only when every file using it is guaranteed the target namespace. Rewrite `'group.` to `'ns:group.`, add the namespace to `useTranslation` and to `TFunction<…>` helper types; Studio files also go in `STUDIO_SURFACE_FILES` (`packages/i18n/scripts/unusedWebKeys.mjs`).
- [ ] Overlays: converge `@headlessui/react` + `@floating-ui/react-dom` + lazy `@radix-ui/react-dropdown-menu` onto one stack (low urgency).
- [ ] `motion`: about 173 KB of motion source (`m` core, `AnimatePresence`, `useIsPresent`, LazyMotion) ships in the boot chunks because the shell animates with it: ui `Dialog`/`DialogOverlayBackdrop`, `Popover`, `RouteTransition`, `ViewShell`, `CardsRow`, `PlayerWorkspaceSidebar`, `MotionProvider`, `useSkipEnterMotion` and web `MobileChrome` (measured 2026-12-14 from a sourcemap build). Moving it out means CSS transitions for those components (design call, Storybook snapshots), not a small slice.
- [ ] Listening parties: Liquidsoap playout into the channel HLS output (same path as Tahti Selects) instead of client-side playback.
- [ ] AI DJ: requests only play when the track comes round in the rotation (jumping the queue needs an orchestrator queue); LLM event classification if the keyword filter lets non-music listings through.
- [ ] tahti-cli: a collection run can exit 0 with no output mid-download (`import-sets`, `collection`; find the unsettled promise); read the set-track `tags` and `description` tahti-org now returns (Next 100t).
- [ ] Internet radio Coming up: Radio Helsinki and the Bauer stations NRJ and Radio Nova are done (tahti-org#1264, Planet Radio `api9.2/schedule/<code>/<from>/<to>`). Left: Yle (Areena API, needs `YLE_AREENA_APP_ID`/`KEY` like now playing) and Nelonen (Supla, Radio Rock), each in `packages/shared/src/internet-radio-programme-guide.ts`.
- [ ] Events: more sources (other city APIs, promoter feeds).
- [ ] Optional: admin view of configured Discord event channels and the last import count; a Library sidebar entry for artist groups.
- [ ] Desktop: the peaks-only waveform embed (deferred by wavesurfer decision 6).
