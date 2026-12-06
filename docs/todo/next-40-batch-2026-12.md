# Next 40 batch (2026-12)

**Status:** partial

Engineering batch after Next 50 (`next-50-batch-2026-12.md` / 0.0.510). Carries SPA e2e ports, Studio i18n split, OpenAPI/TestContext, and media ops leftovers. One map file; fold rows when a slice ships.

Settled for this batch (see `docs/DECISIONS.md`): host-only session cookie in prod; CSRF `off → report → enforce`; raw event retention windows below; collection mgmt take cap 2000; `beta.tahti.live` 301 → apex; pattern thresholds env-tunable with today’s hard-coded defaults.

Org half: `../tahti-org` branch `feat/next-40-slices`, tracked in its `docs/todo/next-40-org-slices.md`. Items marked `(org)` below ship there.

## A. CI / DX

1. [x] `ci-journey-timings-refresh` — `timings.json` refreshed from green master run 47464068929 (395 tests; evidence in `ci-performance-audit.md` → Timings refresh); wall-time check on the first master run after merge is the only leftover
2. [x] `vitest-isolate-false-leak-hunt` — `ChatReactionBar` clears incoming/sent timeouts on unmount (was `window is not defined` after jsdom teardown under `isolate:false`)
3. [ ] `storybook-play-census-ci`
4. [x] `snap-build-ci-assert` — already asserted: `release-snap.yml` builds on PRs touching `snap/**`; last PR run green 2026-10-20 (run 39347992288); `snap-build-check.md` folded
5. [x] `vitest-shared-testcontext` (org) — `withArtistApi` on main
6. [x] `openapi-zod-one-route` (org) — openApiBody batches through #1185/#1186
7. [x] `openapi-zod-route-gap-audit` (org) — audit script + triage doc on main

## B. Bundle / i18n

8. [~] `i18n-studio-namespace-split` — partial: `studioFans` moved to `studio` namespace; leftover groups in [i18n-studio-namespace-split.md](i18n-studio-namespace-split.md)

## C. Media ops

9. [x] `peaks-row-backfill-ops-wrap` — `tahti-ops recover peaks [--slug] [--enqueue]` wraps org `peaks-gap-audit.mjs`
10. [x] `yaniho-hearthis-artwork-refetch` (org) — org `apps/api/scripts/yaniho-hearthis-artwork-refetch.ts`, dry run by default; run on production still open
11. [x] `yaniho-remaining-title-clean-script` (org) — `yaniho-remaining-title-clean.ts`; prod `--apply` still open
12. [x] `image-originals-multi-slot-cleanup` (org) — worker + `IMAGE_ORIGINALS_MULTI_SLOT` (default dry-run)
13. [x] `backdrop-unused-originals-sweep` (org) — worker `backdrop-originals-sweep` + `BACKDROP_ORIGINALS_SWEEP`
14. [x] `image-originals-cors-assert` (org) — org `scripts/assert-minio-cors.sh`, `tahti-ops check minio-cors`

## D. Waveform

15. [ ] `desktop-peaks-waveform-embed`

## E. Auth / CSRF / HLS

16. [x] `csrf-report-mode-playbook` (org) — org `docs/technical/csrf-and-session-cookies.md` playbook
17. [x] `host-only-cookie-prod-default` (org) — org: host-only is the default, stale `.tahti.live` cookies expired on sign-in/logout
18. [ ] `auth-cookie-session-deprecation-flag` — `VITE_AUTH_DROP_COOKIE_SESSION` shipped (off); rollout in `auth-refresh-tokens.md`
19. [x] `private-hls-signed-get-spike` (org) — spike + signer + `/internal/hls-auth`; edge enforce still open on Next 30d

## F. API hygiene

20. [x] `party-chat-slow-mode-ship` (org) — already on main (`PUT .../chat-slow-mode` + chat refuse)
21. [x] `collection-mgmt-items-take-cap` (org) — org: 2,000-item cap on management views
22. [ ] `listen-event-retention-worker` (org) — windows settled below and in DECISIONS; sweep not built (`Download` rows feed grants, needs a design pass)
23. [x] `worker-cron-manifest` (org) — already existed: `WORKER_CRON_JOBS` in `@tahti/shared`
24. [x] `export-csv-admin-helper` (org) — org `sendCsvText`; ledger export uses it
25. [x] `redis-connection-singleton` (org) — already shipped on earlier next-30/40 work
26. [x] `member-number-allocation-centralise` (org) — already shipped on earlier next-30/40 work
27. [x] `pattern-threshold-env-defaults` (org) — org `readPatternThresholds`, `PATTERN_*` env

## G. Infra asserts

28. [x] `minio-dr-alias-assert` (org) — org `scripts/assert-minio-dr.sh`, `tahti-ops check minio-dr`
29. [x] `minio-mirror-health-check` (org) — same script as 28 (count drift of local mirror and DR copy)
30. [x] `spa-rollback-rehearsal-script` — `packages/tahti-web/deploy/rollback-rehearsal.sh` (dry run default); a real `--apply` run is still to do

## H. SPA e2e + polish

31. [x] `e2e-spa-anonymous-journey` — `e2e/use-cases-spa-roles.spec.ts` (shipped Next 30)
32. [x] `e2e-spa-listener-journey` — same spa-roles + listener role specs
33. [x] `e2e-spa-artist-journey` — same spa-roles artist coverage
34. [x] `e2e-spa-admin-journey` — same spa-roles admin coverage
35. [ ] `e2e-screenshot-capture-spa` (org)
36. [ ] `e2e-screenshot-atlas-html` (org)
37. [x] `green-room-panel-heading-dedupe` — done (closed, no defect): `StudioGoLiveView.test.tsx` asserts the Show info, Recording, Destinations and Green room panels each render exactly one heading equal to their step name, and Credentials/Encoder repeat no heading
38. [x] `nuclear-upstream-sync-policy-doc` — `docs/NUCLEAR-UPSTREAM-SYNC.md`
39. [x] `beta-host-redirect-runbook` — `packages/tahti-web/deploy/BETA-REDIRECT.md` + nginx test
40. [x] `streaming-architecture-live-audit` (org) — org: doc-vs-repo table in `streaming-architecture.md`

## Retention defaults (slice 22)

| Table | Days |
| --- | --- |
| ListenEvent / ListenSession | 90 |
| Download | 180 |
| ChatMessage / Mention | 365 |
| Notification (all) | 90 |
| SmartLinkClick / RadioPlayLog / NewsletterSend | 180 |
| AuditLog | no TTL |
