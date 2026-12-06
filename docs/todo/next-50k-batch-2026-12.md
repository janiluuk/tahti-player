# Next 50k batch (2026-12-06)

**Status:** partial

Engineering batch after Next 50j (#2302 / org #1214). Prefer finishing
**partial** INDEX leaves with PR-sized code, DECISIONS/hygiene folds, dry
scripts, and tests. **Cross-repo OK** (player `feat/next-50k-partials` + org
`feat/next-50k-org`). Skip pure ops / live-only / hardware unless dry-run or
deferred-until-owner-picks. One map file; fold rows when a slice ships.

Do not re-open: Grafana 502 live, CDN openresty live apply, retention prod
apply, OAuth secrets, pulseforge / pixi, desktop hardware-only, DECISIONS
owner-pick rows already deferred in 50h–50j.

Carry unfinished landable rows from next-50j into A/B here.

## A. Finish next-50j leftovers

1. [x] `e2e-anonymous-queue-journey` — queue without play + Show queue
2. [x] `storybook-designer-visualizer-missing` — WaveformBars preset story
3. [x] `storybook-right-rail-queue-loading` — docs: loading/error → QueuePanel
4. [x] `bundle-budget-remeasure-post-50i` — note next master `web-dist`; listen residual move
5. [x] `i18n-web-residual-group-sweep` — listenAddons* / ListenBrainz states / newsFeeds30j → listen
6. [x] `i18n-fi-parity-50k` — fi catalogs moved with en
7. [x] `profile-catalog-page-client` — likes + embeds `initialLimit={24}`
8. [x] `hls-prefetch-intent-story` — `hlsLoader.test` prefetchHls cases (hover intent)
9. [x] `dj-catalog-fixture-edge-batch` — empty Traktor playlist NML
10. [x] `beta-content-cleanup-dry-list` — parse `data.releases` shape

## B. Folds / hygiene

11. [x] `fold-next-50j-shipped-rows` — INDEX + map carry
12. [x] `fold-signup-api-channel-done` — signup audit + INDEX
13. [x] `fold-yaniho-public-covers-progress` — yaniho leaf → #1214 migrate
14. [x] `fold-admin-support-mail-code-done` — INDEX ops-only leftover
15. [x] `fold-seo-artist-code-done` — INDEX + curl checklist
16. [x] `sync-next-40-openapi-testcontext` — share events OpenAPI schema (org)

## C. Org (code)

17. [x] `org-public-cover-migrate-unit` — parseArgs / dest key unit tests
18. [x] `org-share-events-test` — create → events list vitest
19. [x] `org-etag-profile-route-assert` — real app `/api/releases/latest` ETag
20. [x] `org-openapi-me-share-events-schema` — SoundShareEventsSchema
21. [x] `org-register-no-channel-journey` — vital-flows assert channel null
22. [x] `org-csrf-report-mode-doc-assert` — stack.env.example triad test

## D. Listen / Studio / Discover polish

23. [x] `studio-collections-filter-url` — Collections `?q=` + `?type=`
24. [x] `discover-events-source-select-e2e` — Calendar source → URL
25. [x] `channel-blocks-story-logo-editor-note` — Missing states wording
26. [x] `admin-storage-usage-story-empty` — docs + unit empty coverage
27. [x] `listen-home-dom-guard-after-show-more` — Trending DOM ceiling already locked

## E. E2E / Storybook / CI

28. [x] `e2e-anonymous-queue-from-row` — covered by anonymous-queue-journey
29. [x] `e2e-studio-releases-url-q` — Releases `?q=` round-trip
30. [x] `storybook-jam-remote-missing-note` — live-search note closed
31. [x] `view-catalog-admin-storage-row` — StorageBackendsPanel on VIEW-CATALOG
32. [x] `ci-journeys-spec-globs-new-files` — `use-cases-*` / `a11y-axe-*` already globs
33. [x] `axe-admin-storage-route` — `/admin/storage` in axe admin suite

## F. Perf / media (code)

34. [x] `raw-fetch-allowlist-shrink-batch4` — `api/discover.ts` → requestJson
35. [x] `motion-shell-remeasure-note` — perf-ux left points at next web-dist
36. [x] `prefer-public-cover-url-helper-test` — both-public primary case
37. [x] `home-trending-show-more-dom-test` — already in HomeHighlights.test

## G. Desktop / Android (fixtures/docs)

38. [x] `android-apk-release-index-sync` — INDEX already matches keystore leftover
39. [x] `dj-catalog-hardening-fixture-note` — leaf ↔ fixture edge
40. [x] `desktop-ui-slowness-scroll-harness-pointer` — measure.md pointer

## H. Ops DX (dry)

41. [x] `tahti-ops-public-cover-migrate-help` — details text helper
42. [x] `tahti-ops-check-prod-readiness-covers` — related public-cover-migrate
43. [x] `seo-live-curl-checklist-index` — WebP/Twitter curl checklist
44. [x] `events-import-daily-dry-wrap` — `tahti-ops check events-import`

## I. Leaf sync + map

45. [x] `sync-perf-ux-50k` — ETag done; client paging; CDN openresty left
46. [x] `sync-ci-perf-50k` — listen residual note (journeys workflow already shipped)
47. [x] `sync-discover-events-tab-leftover` — live post only after gallery deploy
48. [x] `sync-auth-refresh-tokens-raw-fetch` — batch4 discover note
49. [x] `mark-next-50j-partial-carry` — next-50j leftovers moved here
50. [x] `index-next-50k-row` — INDEX row for this map

## Leftovers (not this PR)

- Live/ops: public-cover migrate apply, CDN openresty Cache-Control, SEO deploy curl, support IMAP, gallery API deploy, Android keystore, desktop scroll hardware.
- Bundle budget: numbers update on next master `web-dist` job after merge.
