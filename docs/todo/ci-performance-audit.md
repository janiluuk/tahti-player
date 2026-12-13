# CI performance audit (tahti-player and tahti-org)

**Status:** partial

Requested 2026-11-24. Shipped: tahti-player #2162 (master journeys in 4 shards, 25.5 → ~9 min; tahti-web vitest 4 shards; Storybook plays on 3 runners; shallow master checkouts) and tahti-org #1158 (Prisma migration baseline as its own parallel job, OpenAPI generation no longer waits for tests).

## tahti-web vitest isolation trials (2026-11-24, shard 1/4 locally, 249 files)

| Mode | Wall time | Result |
| ---- | --------- | ------ |
| default (forks, isolated) | 2m16s-2m32s | all pass |
| `--no-isolate` | 23 s | 36 files / 86 tests fail (module state and mocks leak between files) |
| `--pool=threads` (isolated) | 2m42s | slower; 4 locale-dependent tests fail |

Import (~650 s summed) and setup/environment (~450 s summed) dominate; the tests themselves take ~30 s.

## Local runs (0.0.487)

`turbo test` no longer builds dependencies first (102 s → ~72 s cold); root `pnpm test` skips Storybook; `pnpm test:changed` (~7 s) and `test:plays:changed` (~28 s) run only what a branch touches; `run-plays.mjs` runs plays in 50-file Chromium sessions (full 565 files in 256 s). ui stays isolated: React `useId`/dnd-kit id counters survive `vi.resetModules`, so snapshots depend on file order. See `docs/agent/TESTING.md`.

## Merge to production (2026-11-25)

Measured on master pushes #2178, #2176 and 51abf41da (REST `actions/runs/<id>/jobs`). The beta deploy is `deploy-tahti-web-selfhosted.yml` on vimage, started by `workflow_run` when the whole CI workflow succeeds.

| Stage | Before (#2178) | After (estimate) |
| ----- | -------------- | ---------------- |
| Merge → CI run created | 3 s | 3 s |
| Every CI job except the journeys | done at +4.3 min | same |
| E2E journeys (4 shards, slowest) | done at +8.1 min (7.1 min of Playwright; 9.9 min on #2176) | 6 shards: ~+5.5 min |
| CI done → deploy job started | 6 s | 6 s |
| Deploy: pnpm cache restore + setup + install | ~57 s | gone (artifact download ~30-45 s) |
| Deploy: `pnpm build` on vimage | 130 s | gone (built by CI `web-dist` in parallel with the tests) |
| Deploy: docker build + restart + smoke | 14-40 s | same |
| **Merge → production** | **12.5 min (14 min on #2176)** | **~7-7.5 min** |

Changes: CI `web-dist` job builds the production bundle on master pushes and uploads `tahti-web-dist`; the self-hosted deploy downloads it from the triggering CI run (`workflow_dispatch` still builds on the runner, without restoring the pnpm store from the Actions cache since it persists on vimage); journeys run in 6 shards instead of 4.

Production artifact pass (2026-11-25): every CI/manual deploy build now declares
`TAHTI_WEB_DEPLOY_PROFILE=prod`; Vite removes the 166.6 MB `public/map/`
diagnostics atlas from `dist/` while preserving other public assets. CI and both
deploy workflows fail if `dist/map` returns, and the CI summary records artifact
bytes/files. `build:diagnostics` and the beta deploy profile retain the atlas.

Watch after merge: the first master deploy (artifact download from vimage, its duration, the site serving the CI-built bundle).

Further options, not done: running journeys against a `vite build` + `vite preview` bundle instead of the cold dev server; the per-commit 1 GB turbo caches can push the pnpm store and Playwright caches out of the 10 GB Actions cache.

## E2E shard balance (2026-11-26)

Playwright shards by file unless tests are fully parallel, so the 6 journey shards took 3-7 min (whole master run 6-7 min). The journeys step now passes `--fully-parallel`, which shards by test. Local check: all 306 journey tests pass fully parallel (4 workers, no flaky retries, 11.4 min).

Fully parallel did not even them out: on the first master run (#2189) every shard had 51 tests, and the Playwright step still took 178-378 s (3.0-6.3 min of tests, no retries). The cause was the cold Vite dev server compiling each route on first visit. Measured locally on shard 3/6 (2 workers, CI=1):

| Server | Wall | Summed test time | Retries |
| ------ | ---- | ---------------- | ------- |
| Cold dev server | 201 s | 393 s | 1 (first attempt 76 s) |
| Warm dev server | 156 s | 306 s | 0 |
| Built mock bundle + `vite preview` | 129 s | 252 s | 0 |

Full journeys glob against the built bundle: 306 passed, no retries, 7.9 min at 4 workers (11.4 min on the dev server); summed test time 1865 s (about 2688 s on the dev server), about 2.6 min per shard at 2 workers if evenly split.

Changes: each journey shard builds `vite build --mode e2e-mock` (about 30 s locally, 16 MB, into `dist-e2e-mock/`) in the background while Playwright installs, then serves it with `vite preview` on 5196. `validateProductionBuildEnvironment` allows `VITE_FORCE_MOCK=1` only in that mode and refuses a deploy profile there; every other build still refuses mock. Specs that imported `/src/api/*.ts` in `page.evaluate` (only the dev server serves those) use `window.__tahtiE2e` (`src/e2e/testHooks.ts`), installed only when `DEV` or mode `e2e-mock`; the production bundle has no trace of it. The journeys step uses `--reporter=list,json` (per-test durations in the log) and uploads `e2e-mock-timings-<n>` (JSON) for later balancing.

Watch on the next master runs: the bundle build time on the runner (log of "Serve the mock bundle"), per-shard spread, and any spec that relied on dev-only behaviour (`import.meta.env.DEV` is false in the bundle).

## Bundle and cache (2026-11-26)

### tahti-web initial JS for `/`

Measured with the `web-dist` env (`TAHTI_WEB_DEPLOY_PROFILE=prod`, no mock/diagnostics) plus `--manifest --sourcemap`; gzip level 6 (nginx). "Initial" is the HTML entry, the two chunks `main.tsx` awaits at boot (`TahtiApp` shell, `languageStore`) and their static imports: 5 chunks.

| Chunk | Raw KB | Gzip KB | What is in it |
| ----- | ------ | ------- | ------------- |
| `TahtiApp` | 1282.0 | 395.7 | react-dom 128, app components 214, ui components 115, headlessui 97, motion 122, app api 88, tanstack router 65, theme presets 41 (Gruvbox default lives here), sonner 34, tailwind-merge 27, virtual-core 23 |
| `languageStore` | 645.6 | 207.4 | `en_US.json` 574 KB, of which the `web` namespace is 569 KB / 181 KB gzip; i18next 43 |
| entry + `channelSubdomain` + preload helper | 3.9 | 2.2 | |
| **Total** | **1931.5** | **605.2** | |

Largest chunks overall (raw): `TahtiApp` 1313 KB, `cynefin` (mermaid diagram) 688, `languageStore` 661, `mermaid.core` 655, `fi_FI` 636, `hls` 593, `three.module` 537, `cytoscape` 443, `index` (mermaid deps) 403, `MoreView` 362. Mermaid, three.js, hls, cytoscape, katex and the other locales are already lazy; none reach `/`.

Cuts (each verified with related vitest, Storybook plays and e2e journeys against the mock bundle):

| Change | `TahtiApp` gzip | Out of the shell |
| ------ | --------------- | ---------------- |
| Before | 395.7 KB | |
| 1. Listen add-ons on demand: `ListenAddonsPanel` lazy inside the Add widget dialog; the opt-in add-on blocks (`LatestNewsWidget`, `ListenerWidgetEmbed`, `FavoritesView`) lazy in `ListenerWidgetsSection` behind a `CardsRowSkeleton`; `PlatformNewsDialog` lazy in `HomeNews` | 377.1 KB (-18.6) | ~67 KB raw: add-on store, news dialogs/editor, image upload, admin-addons/admin-news API, StoryCard/StoryRow |
| 2. `AuthDialog` and `PageTourSpotlight` mount on first open (`DeferredDialogs` in `AppShell`); the idle prefetch warms `AuthDialog`; the tour's close-on-route-change skips its own mount | 372.6 KB (-4.5) | ~16 KB raw |

Initial JS for `/`: 605.2 -> 578.0 KB gzip (1931.5 -> 1833.1 KB raw). 23.1 KB of that is the shell; the rest is the language chunk shrinking from concurrent i18n work in the same tree. Other agents' edits moved the shell by under 1 KB.

Admin namespace split (2026-12-02): 1,867 `web` keys that only admin-route modules read moved to an `admin` namespace in `packages/i18n/src/locales/admin/{en_US,fi_FI}.json` (other locales fall back to English). "Admin-only" is by module reachability: imported from the admin view chunks in `router-lazy-views.ts` and not from `main.tsx` otherwise; keys a non-admin file, a template prefix outside admin, or another package also reads stay in `web`. Admin code refers to them as `admin:<key>` through `useTranslation(['web', 'admin'])`, `TFunction<['web', 'admin']>` or `adminT()` (`lib/webT.ts`); a `t` bound to `web` alone rejects `admin:` keys at type-check. The lazy backend loads the catalog on `loadNamespaces('admin')`; `withAdminStrings` in `router-lazy-views.ts` loads it alongside each admin view chunk, and the vitest setup and Storybook preview load it up front. The unused-key report covers both namespaces (same 4 unused keys before and after). Initial JS for `/` (same `web-dist` build): **577.5 -> 550.1 KB gzip** (1817.5 -> 1732.1 KB raw); `languageStore` 207.7 -> 180.3 KB gzip. The admin chunks are 30.7 KB (en) and 34.1 KB (fi) gzip, fetched on the first admin route.

Biggest remaining lever: Studio strings, the same way (a `studio` namespace loaded with the studio view chunks).

### Budget check

`packages/tahti-web/scripts/check-bundle-budget.mjs` reads `dist/.vite/manifest.json`, prints every initial chunk (raw/gzip), writes a step-summary table and exits 1 with an `::error` annotation past `DEFAULT_BUDGET_KB`. The `web-dist` job builds with `--manifest`, runs it, then deletes `dist/.vite` so the artifact deploys never ship the manifest. It only runs on master pushes (where `web-dist` runs). Since 2026-12-02 the budget is **560 KB gzip** (550.1 after the admin split + ~2% headroom) and the step fails the job (`::error` annotation, no `continue-on-error`), so an over-budget master push does not deploy.

### Actions cache

`actions/cache/usage` on 2026-11-26: 9.69 GB of 10 GB in 14 entries: turbo `build-player` 4 x ~1.1 GB, `coverage` 3 x ~0.94 GB, `test-core` 5 x ~0.29 GB (two of the build/test-core entries from PR refs), pnpm store 249 MB, Playwright 271 MB. Every commit wrote ~2.35 GB of turbo cache (plus ~1.4 GB per PR push).

Turbo hit rates on the last three master runs: build+lint lint 15-17/18, `build:frontend` 0-4/5 (restore ~13 s for 1.1 GB); test-core 2-13/14; coverage 1-6/7. The cache pays when a commit leaves a package alone, so it stays.

Change (`.github/actions/setup/action.yml`): only `push` events save turbo caches; pull requests and manual runs restore master's latest with `actions/cache/restore`. The generic `Linux-turbo-` fallback is gone, so a job no longer restores another job's 1 GB cache on a miss. Expected: no PR turbo entries; ~2.35 GB per master commit, so about 3 commits of turbo history beside pnpm and Playwright (both read on every run, so LRU eviction reaches them last).

Pruning (2026-12-02): `setup` only restores turbo caches now and sets `TURBO_RUN_SUMMARY=true`; each turbo-cache job (build-player, test-core, coverage) ends with `./.github/actions/save-turbo-cache`, which runs `scripts/ci/prune-turbo-cache.mjs` and then `actions/cache/save` (push events only). The prune keeps only the `.turbo/cache` entries this job's runs used or wrote (from `.turbo/runs/*.json`), drops the run summaries, and caps what is left at **250 MB per save** (`max-mb`; oldest entries go first). The ~1.1 GB `build-player` entries were mostly history: every run restored the previous cache and added its own outputs. Expected: three saves of at most 250 MB per master commit (was ~2.35 GB); the step summary prints entries/MB before and after, so check the first master runs.

`build:frontend` misses (2026-12-02): task hashes covered every git file in the package, so a README edit in `themes` (a `^build` dependency) or a Rust/test/snapshot change re-ran the player frontend build. `turbo.json` now gives `build` and `build:frontend` inputs without `*.md`, `*.test.ts(x)`, `__snapshots__` and `*.stories.tsx`, and the player's `build:frontend` leaves out `src-tauri/**`. It also adds what that build really compiles and was missing from its hash: `../tahti-web/src` (and the four `public/` folders it copies), plus `audio-core`, `audio-editor`, `audio-rack`, `auth-session` and `visualizer` sources, which tahti-web imports but the player does not declare; before, a tahti-web-only change still hit a stale player cache. Proof with `turbo run build:frontend --filter=@tahti-player/player --dry=json`: editing `docs/todo/*.md`, `packages/themes/README.md`, `packages/tahti-web/WORKPLAN.md` and a ui `*.test.tsx`, or adding `packages/ui/README.md`, left every task hash unchanged (before the change, the same edits changed `themes#build` and `player#build:frontend`); editing `tahti-web/src/lib/channelSubdomain.ts` or `visualizer/src/index.ts` changes the player hash (before: unchanged). Release commits still miss the player build legitimately: they bump `packages/player/package.json` (baked in as `__APP_VERSION__`) and `changelog.json`.

## Storybook shard balance + GuidelinesBanner flake (2026-12-07)

On PR #2313, Storybook `plays 3/3` was the slow wall (~4 min) and flaked on
`GuidelinesBanner` Arrives After First Paint when Strict Mode remounted after
the inbox was already `loaded` (ref reset → late toast skipped). Fix: module
`firstPaintEmptyByUser` map in `GuidelinesBanner` (survives remounts); CI now
runs four play groups with `--chunk 45` so each job does less work.

Also fixed earlier in the same PR: ListenView lazy `RadioView` tests use
`findByTestId`; ListingPieces story no longer imports a deleted component.

## Left


- [ ] Watch a few CI runs with `isolate: false` (0.0.485): local shards went from ~85-93 s to ~15 s. Leaks come from hand-patched globals and `node_modules` state, not `vi.mock` (per-file registry in Vitest 4.1); hunt with `--sequence.shuffle.files --sequence.seed=<n>` (see `docs/agent/TESTING.md`).
- [x] E2e journeys run in their own workflow (`.github/workflows/e2e-journeys.yml`).
- [ ] Turbo remote cache for tahti-player needs a `TURBO_TOKEN` secret (ops).
- [~] Further `web` → `listen`/`discover`/`admin` splits (next-50k moved listenAddons / ListenBrainz / newsFeeds30j); re-read `web-dist` budget on the next master push.
- [ ] Confirm Storybook four-group wall time on the next green CI (expect slowest &lt; ~3 min of plays).
- [ ] Refresh e2e `timings.json` when a journey shard's Playwright step is &gt;1 min off the median.

## Journey shards by duration (2026-12-02)

`--fully-parallel --shard` split by test count, so the six shards ran 105-169 s of Playwright on the same commit (sums 201-327 s at 2 workers). The journeys step now asks `scripts/e2e-journeys/split.mjs --shard <n>/6` for its tests: it lists the journey tests (`playwright test --list`), weighs each by the checked-in `scripts/e2e-journeys/timings.json` (first-attempt durations from a green master run; unknown tests count as the median), packs them longest-first, and prints `e2e/<file>:<line>` filters. Tests on one line stay together, and a spec whose tests are declared in a helper (the `phone-overflow-*` specs) stays whole. With the run-46802421520 timings every shard sums to 278 s.

Refresh the timings when the split drifts (a shard's Playwright step more than a minute off the others) or after adding many journeys: `node scripts/e2e-journeys/refresh-timings.mjs` in `packages/tahti-web` (needs `gh`; takes the latest green master `e2e-journeys.yml` run, or `--run <id>`, or `--from <dir>` for reports on disk) and commit `timings.json`. Shards read only the checked-in file, so all six plan the same split.

### Timings refresh (2026-12-05, run 47464068929)

`timings.json` was last refreshed from run 47114123937 (386 tests, 1755 s summed). Run 47464068929 (master `6400b481a`, green) measured 395 tests, 1536 s summed (10 new, 1 removed; the Radio journeys dropped most: station play 17.6 s faster, Radio → Shows booking 11.3 s faster). On the old timings the six shards' Playwright wall time was 162 / 129 / 126 / 131 / 121 / 127 s (shard 1 about 35 s over the median, inside the one-minute trigger). Re-planning the same 395 tests with the refreshed file projects 256 s of summed test time on every shard (old file: 244-271 s, 27 s spread; in-sample projection, ignores `file:line` grouping). Refreshed with `refresh-timings.mjs`, no local e2e run needed.

### Timings refresh (2026-12-13, run 49118361118)

`timings.json` refreshed from master run 49118361118 (6 shard reports, 477 tests) after shard 6/6 drifted >5 min ahead of shard 3/6 on PR #2362. Bundle budget tightened from `536` to `510` KB gzip after the `discover` + `governance` + `settings` + `library` lazy locale splits brought initial `/` JS to 490.3 KB gzip.

- [ ] Check the per-shard Playwright wall time on the first master run after this lands; refresh again when a shard is more than a minute off the median.
