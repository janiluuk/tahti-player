# Next 50i batch (2026-12-06)

**Status:** partial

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

1. [ ] `fold-next-50e-decision-rows` — mark deferred rows on next-50e map / strip open decision noise
2. [ ] `fold-next-50f-decision-rows` — same for next-50f unchecked decision/e2e-blocked rows
3. [ ] `fold-desktop-peaks-deferred` — wavesurfer desktop leftover stays deferred (DECISIONS pointer)
4. [ ] `fold-listening-party-stats-checkbox` — party heartbeats ignore already settled; sync leaf checkboxes
5. [ ] `fold-e2e-collection-player-blocked` — mark e2e-coverage-gap collection-player lines blocked
6. [ ] `fold-features-radio-programming-deferred` — FEATURES-REMAINING radio programming → deferred pointer
7. [ ] `fold-visualizer-presets-until-pick` — visualizer-new-presets / more-3d stay blocked on owner list
8. [ ] `fold-listen-playlist-seamless-stale` — drop stale seamless-Spotify open if already HISTORY
9. [ ] `admin-languages-honesty-sync` — Languages UI / DECISIONS “not built” wording matches `AdminI18nView`

## B. i18n residual

10. [ ] `i18n-unused-keys-purge` — remove the 23 unused `web.auth.*` / `channelPage.upcomingEmpty` / `admin.adminPlugins.*` keys (or wire if still needed)
11. [ ] `i18n-listen-residual-groups` — move remaining Listen-only `web` groups into `listen`
12. [ ] `i18n-discover-residual-groups` — same for Discover leftovers
13. [ ] `i18n-admin-residual-sweep` — same for Admin leftovers still in `web`
14. [ ] `i18n-fi-parity-residual` — fi covers every moved key

## C. Auth / security (mock/code)

15. [ ] `raw-fetch-allowlist-shrink-batch2` — convert another batch of API modules to shared `requestJson`
16. [ ] `csrf-header-unit-coverage` — unit tests for CSRF header attach when report/enforce flags on
17. [ ] `e2e-csrf-report-mode-mock` — mock journey: report mode does not block mutations
18. [ ] `signup-listener-no-channel-assert` — Join creates listener without channel (mock/unit)
19. [ ] `hcaptcha-env-parity-ci` — wire/keep `check-hcaptcha-env` in CI or document already-covered path

## D. Listen / Studio / channel polish

20. [ ] `studio-releases-filter-chrome` — Releases adopt Tracks `sound-filters` chrome
21. [ ] `studio-collections-filter-chrome` — Collections same pattern
22. [ ] `studio-clips-radio-filter-collapse` — collapse secondary filter noise on Clips/Radio
23. [ ] `studio-dj-set-series-style-default` — owner DJ set series style path clear in Studio (UI only)
24. [ ] `channel-empty-name-pill-fix` — remove empty pill beside channel name
25. [ ] `channel-hide-upcoming-empty` — hide “No upcoming shows” when empty
26. [ ] `channel-player-403-honesty` — friendlier copy than raw HTTP 403 on stage player
27. [ ] `discover-events-gallery-missing-api-story` — Storybook empty when gallery API missing

## E. E2E / Storybook / CI

28. [ ] `ci-journey-walltime-assert` — assert/document journey wall-time budget from timings artifact
29. [ ] `view-catalog-studio-togglechip-note` — VIEW-CATALOG: promote-or-not note for `StudioToggleChip`
30. [ ] `storybook-channel-designer-missing-batch` — close one ChannelDesigner Missing-states cluster with a concrete state
31. [ ] `e2e-channel-empty-blocks-journey` — mock journey: empty sections stay hidden
32. [ ] `e2e-studio-releases-filters-journey` — Studio Releases filter chrome after slice 20
33. [ ] `axe-admin-critical-routes` — axe on Admin Dashboard / Inbox / Users
34. [ ] `storybook-play-disconnect-runbook-fold` — fold storybook-play-runner-disconnect leftovers into TESTING note if closed
35. [ ] `audio-editor-autosave-regression-test` — lock #2281 failed-load / open-no-save

## F. Perf (code only)

36. [ ] `lazy-motion-preload-hint` — preload `domMax` from boot path
37. [ ] `bundle-budget-numbers-refresh` — re-run budget script; update audit numbers
38. [ ] `home-dom-remeasure-guard` — extend DOM guard after Trending Show more
39. [ ] `profile-catalog-client-trim` — client-side trim/paging of oversized profile track lists if still heavy
40. [ ] `public-cover-url-client-prefer` — prefer non-presigned cover URLs when API already returns them

## G. Desktop / Android (fixtures/docs only)

41. [ ] `dj-catalog-fixture-unit-batch` — more unit coverage on DJ import fixtures
42. [ ] `android-unsigned-ci-doc` — short leftover note: unsigned APK CI vs keystore run
43. [ ] `desktop-release-scroll-harness-extend` — extend existing scroll harness coverage

## H. Ops DX (dry only)

44. [ ] `tahti-ops-listen-event-retention-dry` — dry retention report wrap (no prod apply)
45. [ ] `tahti-ops-csrf-mode-report` — report current CSRF mode from env/docs
46. [ ] `tahti-ops-public-covers-dry` — dry list of covers still on presigned URLs
47. [ ] `tahti-ops-grafana-host-probe` — HTTP probe script for grafana.tahti.live (report 502; no fix)

## I. Leaf sync

48. [ ] `sync-stale-batch-checkboxes` — next-50e/50f/50h/40/perf/ci audits match shipped reality
49. [ ] `sync-signup-audit-leftovers` — signup audit INDEX one-liner matches DECISIONS folds
50. [x] `index-next-50i-row` — INDEX row for this map
