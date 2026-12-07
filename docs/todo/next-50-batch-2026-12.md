# Next 50 batch (2026-12)

**Status:** open

New engineering batch after 0.0.507–0.0.509. Not the blocked leftovers of the original [next-50.md](next-50.md) / [next-40.md](next-40.md). One map file; fold rows here when a slice ships.

Settled for this batch (see `docs/DECISIONS.md`): party heartbeats stay ignored for stats; full-player title transition default stays `fade`; operator surface is `tahti-ops` only (no `tahti-admin`).

## A. Decisions / hygiene

1. [x] `listening-party-stats-keep-ignore`
2. [x] `full-player-default-title-transition`
3. [x] `ci-journeys-own-workflow` — `.github/workflows/e2e-journeys.yml`
4. [x] `csrf-report-stack-env` — `docs/technical/csrf-and-session-cookies.md` (org)
5. [x] `host-only-session-cookie-flag` — same doc + stack.env.example
6. [x] `hcaptcha-env-parity-check` — `packages/tahti-web/scripts/check-hcaptcha-env.mjs`
7. [x] `desktop-auth-keychain-consume` — `nativeAuthStorage` + auth-session-client tests
8. [x] `pattern-fraud-appeal-api` — org routes + migration
9. [x] `pattern-fraud-appeal-ui` — Help + Studio Fans pointer
10. [x] `tahti-ops-supersedes-admin-cli`
11. [x] `tahti-ops-hint-ci-wrappers` — backup/cleanup hints
12. [x] `deforum-out-of-scripts` — experiments README (file already absent from main)

## B–H. Build / ops

13. [x] `e2e-spa-anonymous-journey` — spa-roles e2e
14. [x] `e2e-spa-listener-journey` — spa-roles e2e
15. [x] `e2e-spa-artist-journey` — spa-roles e2e
16. [x] `e2e-spa-admin-journey` — spa-roles e2e
17. [x] `e2e-screenshot-capture-spa` — shipped next-30g
18. [x] `e2e-screenshot-atlas-html` — shipped next-30g
19. [x] `go-live-private-hls-tooltip`
20. [ ] `backdrop-video-org-ship` — already largely shipped prior; leftover device check only
21. [ ] `backdrop-video-player-ship` — same
22. [x] `backdrop-unused-originals-sweep` — worker job + env; prod `apply` still ops
23. [x] `peaks-row-backfill-ops-wrap` — `tahti-ops recover peaks`
24. [x] `embed-provider-contract-test`
25. [x] `beta-archive-unique-mp3s` — applied on prod
26. [x] `beta-unpublish-test-releases` — none published; Sound dedupe done
27. [x] `yaniho-hearthis-artwork-refetch` — org script; prod run still ops
28. [x] `image-originals-minio-cors` — `infra/stack/minio-cors-tahti.json` + init script
29. [x] `image-originals-multi-slot-cleanup` — worker + env; prod `apply` still ops
30. [x] `radio-onair-drop-recently-played`
31. [x] `compose-rate-limit-fail-closed` — already false; confirmed
32. [x] `channel-fallback-pool-cap` — already 500; confirmed
33. [x] `notification-read-retention`
34. [x] `chat-removed-retention`
35. [x] `governance-signatories-api`
36. [x] `release-batch-mutation-rate-tune`
37. [x] `library-following-missing-stories`
38. [x] `inpage-nav-orphan-retire`
39. [x] `i18n-unused-keys-purge` — report clean
40. [x] `i18n-studio-namespace-split` — shipped #2269 / next-40 / HISTORY
41. [x] `ci-journey-timings-refresh` — refreshed 2026-12-05 (run 47464068929), see `next-40-batch-2026-12.md` item 1
42. [x] `ci-isolate-false-shuffle-job` — `.github/workflows/vitest-shuffle.yml`
43. [x] `snap-build-ci-green` — PR builds without store secrets
44. [x] `admin-i18n-page-honesty`
45. [x] `seo-app-url-assert` — verified + `assert-app-url-apex.sh`
46. [x] `leaked-restore-containers-guard` — cleaned prod leftovers; backup.sh + cleanup script
47. [x] `discord-radio-audio-env-example`
48. [x] `vitest-shared-testcontext` — shipped in tahti-org next-30b (`withArtistApi`)
49. [x] `openapi-zod-one-route` — shipped in tahti-org next-30b (`openApiBody` on posts + more)
50. [x] `selects-rotation-replace-script` — dry-run script (1 curated / 5 ready)
