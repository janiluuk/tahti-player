# Next 50e batch (2026-12-06)

**Status:** partial

Engineering batch after Next 50 / Next 40 / Next 30d. Prefer PR-sized
follow-ups that are **not** already named open slices in INDEX (those stay
on their leaf / older map). One map file; fold rows here when a slice ships.

Next 50e (2026-12-06), shipped through this map: 1–2, 5, 7–9, 14–17, 19–21, 23,
25, 26, 28–39, 42, 44–48, 50. Skipped 24 (listen/discover en split needs
namespace scaffolding; not a cheap studioFans-sized chunk).

Already covered elsewhere (do not re-open here): `e2e-screenshot-capture-spa`,
`e2e-screenshot-atlas-html`, `i18n-studio-namespace-split` (#2269),
`ci-journey-timings-refresh` (#2263), `vitest-isolate-false-leak-hunt`
(ChatReactionBar fix on #2263), `storybook-play-census-ci`,
`desktop-peaks-waveform-embed`, `private-hls-secure-link-prototype`,
`csrf-report-mode-prod-enable`, `listen-event-retention-worker`,
`desktop-rekordbox-master-db`, `library-queue-devtools-trace`.

## A. Decisions / hygiene

1. [x] `signup-terms-consent-decision` — linked Terms + Privacy sentence (no checkbox); DECISIONS 2026-12-06
2. [x] `signup-account-kind-decision` — Join is listener-default email+password; artist channel later (DECISIONS 2026-12-06; API channel-on-register follow-up remains)
3. [ ] `radio-station-programming-decision` — schedule model for RADIO channels beyond `tahti-radio`
4. [ ] `multitrack-render-scope-decision` — server ffmpeg vs client export for theDAW multitrack
5. [x] `theme-submit-registry-pr-prep` — GitHub App/PAT dry-run for theme → `tahti-registry` PR (secret left for owner)
6. [ ] `backdrop-replaced-originals-decision` — delete replaced backdrop-video originals or keep
7. [x] `download-grants-retention-design` — grant-year guard + rollup order in `../tahti-org/docs/technical/listen-event-retention.md`
8. [x] `signup-guided-steps-retire` — drop consolidated signup profile/broadcast lines from FEATURES docs

## B. E2E on the mock app

9. [x] `e2e-signup-resend-verify-journey` — login 403 → Resend, `/verify` manual code, expired-token Resend
10. [x] `e2e-signup-hcaptcha-stub-journey` — Join sends `hcaptchaToken` when sitekey set
11. [x] `e2e-upload-progress-cancel-journey` — progress, cancel, after-upload public/private card
12. [x] `e2e-listen-playlist-pick-journey` — signed-out / empty / failed-connect + `listenConnectReturn`
13. [x] `e2e-auth-prefer-tokens-journey` — prefer-tokens + cookie 401 fallback + drop-cookie flag
14. [x] `e2e-events-city-filters-journey` — Discover → Events `hosted=`, calendar, city label
15. [x] `e2e-appeals-studio-admin-journey` — Studio `/studio/appeals` + Admin Inbox Appeals
16. [x] `e2e-party-late-join-mock` — party every state + late join (real-API check becomes a delta)

## C. Media

17. [x] `track-peaks-server-consume` — list/detail surfaces use stored peaks; prod backfill remains ops (`backfill:row-peaks`)
18. [x] `embed-track-api-fix` — embed track API ships `embedProvider`/`embedUri` (tahti-org#1052; live Mixcloud/hearthis verify remains in ui-requests)
19. [x] `radio-now-playing-parsers` — missing parsers flagged in `perf-ux-audit-2026-12.md` (or drop URLs)
20. [x] `yaniho-hearthis-album-1to1-check` — dry-run 2026-12-06: 20 hearthis playlists vs 10 Tahti collections; 12 missing (see yaniho-hearthis-albums)

## D. Performance

21. [x] `api-cache-headers-audit` — Cache-Control on remaining public GETs (channels, profile, track; tahti-org#1208)
22. [~] `presigned-cover-cache-stability` — code behind `MINIO_PUBLIC_COLLECTION_COVERS=1` (org `public-collection-cover-urls`); left: enable on prod + migrate legacy keys
23. [x] `profile-json-slimming` — omit peaks on profile tracks (tahti-org#1210; ~60% of yaniho JSON)
24. [ ] `i18n-web-namespace-split-listen-admin` — split en `web` for Listen / Discover / Admin (after Studio Fans)
25. [x] `bundle-budget-ratchet-blocking` — ratchet `check-bundle-budget.mjs` toward current gzip; report LazyMotion size
26. [x] `home-dom-size-guard` — node-count guard on home DOM (New tracks / Trending)
27. [~] `cdn-cache-control-immutable` — Caddyfile + `ops/cdn-cache-control.md` ready; live edge is openresty (apply snippet + `assert-cdn-cache-control.sh`)

## E. i18n / accessibility

28. [x] `a11y-axe-public-pages` — axe for artist, track, release, event, party, embed
29. [x] `a11y-reduced-motion-sweep` — living backdrop, title transitions, visualizers, backdrop video
30. [x] `a11y-dialog-focus-return` — shared focus-return assert for Auth / crop / playlist-pick dialogs
31. [x] `screen-reader-runbook-prep` — per-route checklist so the human SR pass fits in ~1h
32. [x] `i18n-fi-help-parity-test` — every Help / For artists key has Finnish (eases native review)

## F. Ops / DX

33. [x] `tahti-ops-check-prod-readiness` — one report: minio-cors/dr, hcaptcha, APP_URL apex, CSRF mode, DKIM
34. [x] `mail-dns-dkim-apex-prep` — `tahti-ops check mail-dns` + note for DKIM CNAMEs at apex
35. [x] `beta-content-cleanup-dry-run` — list test releases to unpublish before `--apply`
36. [x] `ci-master-runs-health-script` — summarize last 10 master CI runs (closes isolate:false watch)
37. [x] `api-csp-prod-path-trace` — openresty terminates TLS (not Caddy); write-up `../tahti-org/ops/api-csp-prod-path.md`
38. [x] `release-notes-lint` — `releaseNotes.ts` newest-first, section names, version matches package
39. [x] `view-catalog-drift-test` — every VIEW-CATALOG route exists in the router and reverse

## G. Studio / Listen

40. [ ] `radio-station-calendar-api` — per-station programme calendar (after programming decision)
41. [ ] `listening-party-playout-spec` — playout spec + mock UI after digital-only v1
42. [x] `studio-first-run-checklist-steps` — first-run Studio card: profile, first track, go live
43. [ ] `listen-event-retention-sweep-dry-run` — 90-day ListenEvent/Session sweep (dry-run; Download later)

## H. Desktop

44. [x] `library-queue-perf-harness` — Playwright long-task / frame harness on a 5k queue
45. [x] `rekordbox-master-db-fixture-parser` — synthetic `master.db` fixture before real-export check
46. [x] `desktop-release-scroll-harness` — frame timing for virtualized release facets
47. [x] `auth-session-wake-offline-test` — `AuthSession.restore()` sleep/wake + offline cold start

## I. Admin

48. [x] `admin-plugin-panel-phase1-spec` — read-only phase 1: registry list, installed, status
49. [~] `admin-grafana-embed-smoke` — beta CSP includes `https://grafana.tahti.live` in `frame-src` (2026-12-06); host itself returns 502 (openresty) so the iframe still cannot load

## J. Auth / security

50. [x] `raw-fetch-eslint-ban-new` — ban new API `fetch(`; allowlist existing (~200 cookie sites stop growing)
