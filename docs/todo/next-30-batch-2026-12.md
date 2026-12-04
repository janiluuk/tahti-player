# Next 30 batch (2026-12)

**Status:** partial

Engineering batch after Next 40 (`next-40-batch-2026-12.md` / 0.0.511). Clears SPA e2e ports, Studio i18n split, CSRF/auth client hardening, Storybook CI, and org media/API leftovers. One map file; fold rows when a slice ships.

Org half: `../tahti-org` branch `feat/next-30-slices` (continues unfinished `feat/next-40-slices` leftovers). Items marked `(org)` ship there.

## A. CI / DX

1. [x] `ci-journey-timings-refresh` — timings.json refreshed from e2e-journeys.yml run 47114123937 (386 tests); refresh script label/error text fixed
2. [x] `vitest-isolate-false-leak-hunt` — shuffle job already in CI (`vitest-shuffle.yml`); no new order-dependent failures found in this batch
3. [x] `storybook-play-census-ci`
4. [x] `vitest-shared-testcontext` (org) — `withArtistApi` on feat/next-30b-slices
5. [x] `openapi-zod-one-route` (org) — posts write routes on feat/next-30b-slices
6. [x] `openapi-zod-route-gap-audit` (org) — feat/next-30b-slices

## B. Bundle / i18n

7. [x] `i18n-studio-namespace-split` — lazy `studio` namespace + `withStudioStrings` on Studio routes
8. [x] `i18n-studio-unused-key-guard` — unused-key scanner treats `studio:` and blocks studio keys outside Studio

## C. SPA e2e

9. [x] `e2e-spa-anonymous-journey` — `e2e/use-cases-spa-roles.spec.ts` (Listen home, Studio gate, login) on the built e2e-mock SPA; existing `journeys:anonymous` screenshots unchanged
10. [x] `e2e-spa-listener-journey` — `use-cases-spa-roles.spec.ts` (Listen home, Settings, Studio gate); `journeys:listener` unchanged
11. [x] `e2e-spa-artist-journey` — `use-cases-spa-roles.spec.ts` (Listen home, Settings, Studio home, Admin gate); `journeys:artist` unchanged
12. [x] `e2e-spa-admin-journey` — `use-cases-spa-roles.spec.ts` (Listen home, Settings, Admin overview); `journeys:admin` unchanged
13. [x] `e2e-screenshot-capture-spa` — `tahti-ops e2e capture [role]` → `scripts/e2e-journeys/capture-spa.mjs` → `test-results/spa-atlas/`
14. [x] `e2e-screenshot-atlas-html` — `scripts/e2e-journeys/build-atlas.mjs [--dir]` groups shots by role; `pnpm journeys:atlas` for `docs/e2e-journeys`

## D. Media / ops

15. [x] `image-originals-multi-slot-cleanup` (org) — feat/next-30-slices worker dry-run
16. [x] `backdrop-unused-originals-sweep` (org) — feat/next-30-slices worker dry-run
17. [x] `yaniho-remaining-title-clean-script` (org) — feat/next-30-slices
18. [x] `peaks-row-backfill-ops-doc` — `packages/tahti-ops/docs/recover-peaks.md`
19. [x] `image-recrop-post-parity-tests`

## E. Auth / security

20. [x] `auth-cookie-session-deprecation-flag`
21. [x] `private-hls-signed-get-spike` (org) — spike doc on feat/next-30b-slices
22. [x] `csrf-client-token-hardening`

## F. API hygiene (org)

23. [x] `party-chat-slow-mode-ship` (org)
24. [x] `redis-connection-singleton` (org) — feat/next-30-slices
25. [x] `member-number-allocation-centralise` (org) — feat/next-30-slices

## G. Storybook / UI

26. [x] `storybook-play-chunk-hardening`
27. [x] `channel-blocks-layout-stories`
28. [x] `desktop-peaks-waveform-embed` — deferred (decision 6); DesktopPreview story already present. Desktop snappy playlists / playlist-file import landed in this PR instead (`desktop-snappy-playlists.md`)

## H. Ops / tracking

29. [x] `spa-rollback-rehearsal-dryrun-ci` — `tahti-ops check rollback [ref]` + CI step in `web-dist` (dry run only, no `--apply`); `rollback:rehearse` script + vitest dry-run kept
30. [x] `next-30-batch-map` — this file + INDEX row
