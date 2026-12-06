# Next 50j batch (2026-12-06)

**Status:** partial

Engineering batch after Next 50i / Events music-source filters (#2301). Prefer
finishing **partial** INDEX leaves with PR-sized code, DECISIONS/hygiene folds,
dry scripts, and tests. **Cross-repo OK** (player `feat/next-50j-partials` +
org `feat/next-50j-org`). Skip pure ops / live-only / hardware checks unless
the slice is a dry-run script or a “deferred until owner picks” row. One map
file; fold rows when a slice ships.

Do not re-open here: Grafana host 502 live fix, CDN openresty live apply,
retention prod apply, OAuth provider secrets, pulseforge / pixi spikes,
desktop hardware-only checks, DECISIONS owner-pick rows (membership/onboarding,
CollectionPlayer mount, RADIO schedule, multitrack, backdrop originals, board
edit, embed downloads, non-artist parties, channel A/B/C, phone trail, fade
default).

Stale-map trap: many older `next-50*` / `next-40*` `[ ]` rows were already
`[x]` in later maps — A/I are hygiene only; do not rebuild those.

## A. Folds / hygiene

1. [ ] `fold-events-music-source-filters` — #2301 shipped; fold leaf → HISTORY or slim leftover (live post check only)
2. [ ] `fold-studio-sounds-optional-home` — Tracks/Releases/Collections chrome done; mark home unify deferred
3. [ ] `fold-next-50f-unchecked-stale` — mark shipped/deferred rows on next-50f (storage API, dj-set style, rekordbox)
4. [ ] `fold-next-50e-ops-leftovers` — keep ~ only for live covers flag / CDN / grafana / retention; strip reinvented code rows
5. [ ] `fold-ci-perf-stale-checkboxes` — journeys own workflow + isolate watch already shipped; sync leaf
6. [ ] `fold-listening-party-slow-mode-api` — org chat-slow-mode already on main; sync player leaf leftover
7. [ ] `fold-admin-storage-api-shipped` — org #1213 + AdminStorageView exist; close next-50f stub rows
8. [ ] `fold-pattern-anomalies-ui-shipped` — grant cycle already shows anomalies; sync pattern-detection leaf
9. [ ] `sync-signup-audit-api-leftover` — listener-no-channel assert shipped; leave API channel-on-register only

## B. Org — public covers / media (code)

10. [ ] `org-public-cover-migrate-dry` — dry migration script: copy public collection covers → `public-collection-covers/` (no apply)
11. [ ] `org-public-cover-group-resolve` — resolve group covers via public prefix when collection public + flag on
12. [ ] `org-public-cover-embed-smartlink` — same for embed / smartlink / link-page cover URLs
13. [ ] `org-public-cover-subscriptions` — subscriptions list prefer public URLs when applicable
14. [ ] `org-etag-listen-gets` — weak ETag (or If-None-Match) on one Cache-Control’d Listen GET family
15. [ ] `org-openapi-gap-triage-batch` — triage + fix or mark intentional for one admin/public gap cluster
16. [ ] `org-share-link-audit-log` — per-share audit events API (FEATURES sound share leftover)
17. [ ] `org-private-hls-wire-docs` — extend private-HLS spike doc with Caddy forward_auth snippet + checklist (no prod enable)

## C. Auth / security (code)

18. [ ] `raw-fetch-allowlist-shrink-batch3` — convert another API module batch to `requestJson` (player)
19. [ ] `csrf-report-mode-playbook-assert` — unit/doc assert: report mode headers documented + client attaches when flag on
20. [ ] `auth-prefer-tokens-env-example` — stack/env example + leftover note for prefer-tokens rollout (off)
21. [ ] `signup-no-channel-api-guard` — org: register listener path must not auto-create channel (assert + fix if still does)

## D. Listen / Studio / Discover polish

22. [ ] `studio-sounds-filter-url-persist` — Tracks type/search filters in URL (next-50f follow-up)
23. [ ] `studio-releases-filter-url-persist` — same for Releases after 50i chrome
24. [ ] `events-filters-url-roundtrip-test` — lock `allEvents`/`source`/music URL ↔ state
25. [ ] `discover-events-import-empty-story` — Storybook: empty after music-only + source filter
26. [ ] `admin-storage-usage-empty-tokens` — honest empty/error when usage tokens missing (UI)
27. [ ] `admin-storage-e2e-journey` — mock Admin → Storage renders usage/empty
28. [ ] `studio-home-filter-chrome-note` — VIEW-CATALOG / leaf note: home unify deferred (no invent UI)

## E. E2E / Storybook / CI

29. [ ] `e2e-anonymous-queue-journey` — anonymous queue gap from e2e-coverage-gap matrix
30. [ ] `e2e-events-music-source-journey` — Discover Events: music default + Filters + source
31. [ ] `e2e-studio-tracks-url-filters` — Studio Tracks filter URL after slice 22
32. [ ] `storybook-designer-visualizer-missing` — close one ChannelDesignerPlayerVisualizer Missing-states
33. [ ] `storybook-right-rail-queue-loading` — RightRail/Queue loading-or-error state story
34. [ ] `view-catalog-events-filters-row` — VIEW-CATALOG: Discover Events filter bar after #2301
35. [ ] `axe-discover-events-route` — axe on Discover → Events (filters collapsed + open)

## F. Perf / media (code only)

36. [ ] `bundle-budget-remeasure-post-50i` — re-run web-dist budget; update ci/perf audit numbers
37. [ ] `i18n-web-residual-group-sweep` — move one more residual `web` group cluster → listen/discover/admin
38. [ ] `i18n-fi-parity-50j` — fi covers every moved key
39. [ ] `profile-catalog-page-client` — client paging/trim for oversized profile track lists if still heavy
40. [ ] `hls-prefetch-intent-story` — Storybook/unit surface for hover-prefetch helper

## G. Desktop / Android (fixtures/docs only)

41. [ ] `android-keystore-check-doc-sync` — sync android-apk leaf with 30k/50i fail-fast check wording
42. [ ] `dj-catalog-fixture-edge-batch` — more DJ import fixture edge unit tests
43. [ ] `desktop-snappy-index-sync` — INDEX leftover matches shipped Rekordbox/master.db path

## H. Ops DX (dry only) + org scripts

44. [ ] `tahti-ops-public-cover-migrate-dry` — wrap org migrate script as tahti-ops check (dry)
45. [ ] `tahti-ops-peaks-backfill-dry` — wrap `backfill:row-peaks --dry-run` hint/check
46. [ ] `tahti-ops-openapi-gap-report` — report openapi gap-audit summary (no invent fixes)
47. [ ] `beta-content-cleanup-dry-list` — extend dry-run list parser / unit if gaps remain

## I. Leaf sync

48. [ ] `sync-perf-ux-cover-etag-progress` — mark public-cover + ETag progress on perf-ux-audit
49. [ ] `sync-org-player-map-crosslinks` — next-50j ↔ org next-30b/40 + public-collection-cover leaves
50. [x] `index-next-50j-row` — INDEX row for this map
