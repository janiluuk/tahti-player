# Engineering leftovers (code, no external blocker)

**Status:** open

Collected 2026-12-14 (Next 100t) from the closed `partial` todos. Each is a slice someone can pick up; split it into its own todo when starting.

- [ ] Bundle: the English `web` catalogue in the shell (`languageStore`, 87.7 KB gzip after Next 100v; initial `/` 433.7 KB gzip with motion out of the shell too, budget 450). Next 100v added the `help`, `community`, `radio` and `account` namespaces (loaded by `withHelpStrings` etc. in `router/router-lazy-views.ts`) and moved 129 more groups. About 393 groups are still used by an eagerly loaded module and stay; 24 more are used from `packages/ui` or the player. What is left needs code moves, not string moves: shell components (AppShell, nav, player bar, dialogs opened from the shell) that use strings only once opened could be split into lazy chunks first. Method for any further move: build the static import graph from `main.tsx`, treat each `import()` site as loading the namespaces named by its `withXStrings` wrapper or `loadXNamespace()` call, intersect over all import sites (ignore `idleRoutePrefetch` and `intentRoutePrefetch`, which never render), and move a group only when every file using it is guaranteed the target namespace. Rewrite `'group.` to `'ns:group.`, add the namespace to `useTranslation` and to `TFunction<…>`/`webT()`-style helpers (`lib/webT.ts`); Studio files also go in `STUDIO_SURFACE_FILES` (`packages/i18n/scripts/unusedWebKeys.mjs`). New namespaces register in `separateCatalogLoaders` (`packages/i18n/src/lazyLocales.ts`), `types.ts`, `index.ts`, the Storybook preview and `tahti-web/src/test/setup.ts`.
- [ ] Overlays: converge `@headlessui/react` + `@floating-ui/react-dom` + lazy `@radix-ui/react-dropdown-menu` onto one stack (low urgency).
- [ ] Listening parties: Liquidsoap playout into the channel HLS output (same path as Tahti Selects) instead of client-side playback.
- [ ] AI DJ: requests only play when the track comes round in the rotation (jumping the queue needs an orchestrator queue); LLM event classification if the keyword filter lets non-music listings through.
- [ ] Internet radio Coming up: Radio Helsinki, NRJ, Radio Nova, Radio Rock and Radio Suomipop are done (tahti-org#1264). Left: Yle (Areena API, needs `YLE_AREENA_APP_ID`/`KEY` like now playing; untestable without them) in `packages/shared/src/internet-radio-programme-guide.ts`.
- [ ] Events: more sources (other city APIs, promoter feeds).
- [ ] Optional: admin view of configured Discord event channels and the last import count.
- [ ] Optional, needs a product call: a Library sidebar entry for artist groups. Groups are artist collectives a listener cannot follow or join, so Library has nothing of theirs to list; Groups live in Discover and Studio.
