# Next 50i batch (2026-12-06)

**Status:** partial

Shipped through this map on `feat/next-50i-partials` (0.0.543). Leftover live/ops
checks stay on their INDEX leaves.

Engineering batch after Next 50h. Prefer finishing **partial** INDEX leaves
with PR-sized code or DECISIONS folds. Skip pure ops / live-only / hardware
checks unless the slice is a dry-run script or a “deferred until owner picks”
row. One map file; fold rows when a slice ships.

Do not re-open here: Next 50h leftovers, Grafana host 502, CDN openresty live
apply, retention prod dry-run, OAuth provider secrets, pulseforge / pixi
spikes, desktop hardware-only checks, DECISIONS owner-pick rows
(membership/onboarding, CollectionPlayer mount, RADIO schedule, multitrack,
backdrop originals, board edit, embed downloads, non-artist parties, channel
A/B/C, phone trail, fade default).

Stale-map trap: many `next-50f` `[ ]` rows were already `[x]` in `next-30g` /
`next-50h` — A/I are hygiene only; do not rebuild those.

## A. Folds / hygiene

1. [x] `fold-next-50e-decision-rows` — mark deferred rows on next-50e map / strip open decision noise
2. [x] `fold-next-50f-decision-rows` — same for next-50f unchecked decision/e2e-blocked rows
3. [x] `fold-desktop-peaks-deferred` — wavesurfer desktop leftover stays deferred (DECISIONS pointer)
4. [x] `fold-listening-party-stats-checkbox` — party heartbeats ignore already settled; sync leaf checkboxes
5. [x] `fold-e2e-collection-player-blocked` — mark e2e-coverage-gap collection-player lines blocked
6. [x] `fold-features-radio-programming-deferred` — FEATURES-REMAINING radio programming → deferred pointer
7. [x] `fold-visualizer-presets-until-pick` — visualizer-new-presets / more-3d stay blocked on owner list
8. [x] `fold-listen-playlist-seamless-stale` — drop stale seamless-Spotify open if already HISTORY
9. [x] `admin-languages-honesty-sync` — Languages UI / DECISIONS “not built” wording matches `AdminI18nView`

## B. i18n residual

10. [x] `i18n-unused-keys-purge` — remove the 23 unused `web.auth.*` / `channelPage.upcomingEmpty` / `admin.adminPlugins.*` keys (or wire if still needed)
11. [x] `i18n-listen-residual-groups` — move remaining Listen-only `web` groups into `listen`
12. [x] `i18n-discover-residual-groups` — same for Discover leftovers
13. [x] `i18n-admin-residual-sweep` — same for Admin leftovers still in `web`
14. [x] `i18n-fi-parity-residual` — fi covers every moved key

## C. Auth / security (mock/code)

15. [x] `raw-fetch-allowlist-shrink-batch2` — convert another batch of API modules to shared `requestJson`
16. [x] `csrf-header-unit-coverage` — unit tests for CSRF header attach when report/enforce flags on
17. [x] `e2e-csrf-report-mode-mock` — mock journey: report mode does not block mutations
18. [x] `signup-listener-no-channel-assert` — Join creates listener without channel (mock/unit)
19. [x] `hcaptcha-env-parity-ci` — wire/keep `check-hcaptcha-env` in CI or document already-covered path

## D. Listen / Studio / channel polish

20. [x] `studio-releases-filter-chrome` — Releases adopt Tracks `sound-filters` chrome
21. [x] `studio-collections-filter-chrome` — Collections same pattern
22. [x] `studio-clips-radio-filter-collapse` — collapse secondary filter noise on Clips/Radio
23. [x] `studio-dj-set-series-style-default` — owner DJ set series style path clear in Studio (UI only)
24. [x] `channel-empty-name-pill-fix` — remove empty pill beside channel name
25. [x] `channel-hide-upcoming-empty` — hide “No upcoming shows” when empty
26. [x] `channel-player-403-honesty` — friendlier copy than raw HTTP 403 on stage player
27. [x] `discover-events-gallery-missing-api-story` — Storybook empty when gallery API missing

## E. E2E / Storybook / CI

28. [x] `ci-journey-walltime-assert` — assert/document journey wall-time budget from timings artifact
29. [x] `view-catalog-studio-togglechip-note` — VIEW-CATALOG: promote-or-not note for `StudioToggleChip`
30. [x] `storybook-channel-designer-missing-batch` — close one ChannelDesigner Missing-states cluster with a concrete state
31. [x] `e2e-channel-empty-blocks-journey` — mock journey: empty sections stay hidden
32. [x] `e2e-studio-releases-filters-journey` — Studio Releases filter chrome after slice 20
33. [x] `axe-admin-critical-routes` — axe on Admin Dashboard / Inbox / Users
34. [x] `storybook-play-disconnect-runbook-fold` — fold storybook-play-runner-disconnect leftovers into TESTING note if closed
35. [x] `audio-editor-autosave-regression-test` — lock #2281 failed-load / open-no-save

## F. Perf (code only)

36. [x] `lazy-motion-preload-hint` — deferred: entry `import(ui)` blew the / budget (754→counted TrackProcessing); MotionProvider still lazy-loads domMax
37. [x] `bundle-budget-numbers-refresh` — re-run budget script; update audit numbers
38. [x] `home-dom-remeasure-guard` — extend DOM guard after Trending Show more
39. [x] `profile-catalog-client-trim` — client-side trim/paging of oversized profile track lists if still heavy
40. [x] `public-cover-url-client-prefer` — prefer non-presigned cover URLs when API already returns them

## G. Desktop / Android (fixtures/docs only)

41. [x] `dj-catalog-fixture-unit-batch` — more unit coverage on DJ import fixtures
42. [x] `android-unsigned-ci-doc` — short leftover note: unsigned APK CI vs keystore run
43. [x] `desktop-release-scroll-harness-extend` — extend existing scroll harness coverage

## H. Ops DX (dry only)

44. [x] `tahti-ops-listen-event-retention-dry` — dry retention report wrap (no prod apply)
45. [x] `tahti-ops-csrf-mode-report` — report current CSRF mode from env/docs
46. [x] `tahti-ops-public-covers-dry` — dry list of covers still on presigned URLs
47. [x] `tahti-ops-grafana-host-probe` — HTTP probe script for grafana.tahti.live (report 502; no fix)

## I. Leaf sync

48. [x] `sync-stale-batch-checkboxes` — next-50e/50f/50h/40/perf/ci audits match shipped reality
49. [x] `sync-signup-audit-leftovers` — signup audit INDEX one-liner matches DECISIONS folds
50. [x] `index-next-50i-row` — INDEX row for this map
