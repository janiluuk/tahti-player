# Next 50h batch (2026-12-06)

**Status:** partial

Engineering batch after Next 50f / 30g–30i. Prefer finishing **partial** INDEX
leaves with PR-sized code or DECISIONS folds. Skip pure ops / live-only /
hardware checks unless the slice is a dry-run script or a “deferred until
owner picks” row. One map file; fold rows when a slice ships.

Do not re-open here: Next 30i layout/string leftovers (#2294), Grafana host
502, CDN openresty live apply, retention prod dry-run, OAuth provider secrets,
pulseforge / pixi spikes, desktop hardware-only checks.

## A. Decisions / fold deferred leftovers

1. [x] `signup-membership-story-fold` — already DECISIONS 2026-12-06 deferred; strip open checkboxes in signup audit / next-50e
2. [x] `collection-player-placement-fold` — already deferred; close next-50f / e2e-coverage gap lines
3. [x] `radio-station-programming-fold` — already deferred; close next-50e/50f open decision rows
4. [x] `backdrop-replaced-originals-fold` — already deferred; close backdrop-video leftover wording
5. [x] `board-track-edit-fold` — already deferred; mark leaf blocked + strip “open product call” noise
6. [x] `embed-downloads-fold` — already deferred; mark leaf blocked
7. [x] `parties-non-artist-host-fold` — already deferred; close listening-parties-discover leftover
8. [x] `multitrack-render-scope-deferred` — DECISIONS: server ffmpeg vs client export deferred
9. [x] `living-backdrop-default-transition-deferred` — DECISIONS: keep `fade` until owner picks
10. [x] `signup-onboarding-steps-deferred` — DECISIONS: guided onboarding after Join deferred
11. [x] `channel-redesign-direction-deferred` — already blocked on mockup pick; record DECISIONS pointer only
12. [x] `navigation-phone-trail-deferred` — DECISIONS: cross-section phone trail deferred

## B. i18n / catalog split (finish partials)

13. [x] `i18n-listen-more-groups` — move more Listen-only `web` groups into `listen` (after beachhead)
14. [x] `i18n-discover-namespace-beachhead` — lazy `discover` catalog for Discover-only groups
15. [x] `i18n-admin-web-leftover-sweep` — move remaining Admin-only `web` keys into `admin`
16. [x] `i18n-fi-parity-listen-discover` — fi catalogs cover every new listen/discover key
17. [x] `hardcoded-strings-allowlist-trim` — clear resolved allowlist entries after 30i

## C. Auth / signup / security

18. [x] `e2e-join-auto-signin-journey` — verify poll → signed-in landing on mock app
19. [x] `signup-audit-index-refresh` — INDEX one-liner matches DECISIONS folds
20. [x] `auth-prefer-tokens-rollback-note` — short What’s-new-safe note in auth-refresh-tokens leftover
21. [x] `invite-readiness-mock-assert` — assert captcha-off path still covered by mock e2e

## D. Listen / Studio / Discover polish

22. [x] `top-list-ranks-wire-ui` — wire `fetchTopListRanks` where charts still omit ranks
23. [x] `admin-i18n-not-available-polish` — Languages UI stays honest on 404 (no fake Add)
24. [x] `listen-home-show-more-parity` — New tracks + Trending share Show-more pattern tests
25. [x] `discover-events-gallery-client-guard` — graceful empty when gallery API missing
26. [x] `studio-sounds-filter-chip-a11y` — FilterChips pressed + names on Studio Tracks
27. [x] `venues-directory-empty-story` — Storybook empty/error for VenuesDirectory
28. [x] `channel-blocks-empty-play-regression` — lock empty PlayableAmbientTrackList empty CTA

## E. E2E / Storybook / CI

29. [x] `e2e-admin-i18n-languages-journey` — Admin → Languages shows not-available
30. [x] `e2e-become-artist-settings-journey` — Settings → Account Become an artist
31. [x] `storybook-missing-states-batch` — close one Missing states cluster (designer/rail)
32. [x] `ci-isolate-false-watch-fold` — fold leaf if `check ci-master` already covers it
33. [x] `ci-journey-timings-drift-note` — document when to refresh timings.json
34. [x] `view-catalog-candidate-flag-sweep` — clear one stale VIEW-CATALOG candidate

## F. Perf / media leftovers (code only)

35. [x] `hls-prefetch-on-intent-test` — unit/e2e lock for hover-to-prefetch
36. [x] `home-dom-show-more-guard-extend` — extend node-count guard after Show more
37. [x] `bundle-budget-listen-namespace` — note listen chunk in budget report
38. [x] `peaks-ambient-row-fallback-test` — ambient rows without peaks still render

## G. Desktop / Android (code gates only)

39. [x] `android-cfg-desktop-gates` — `#[cfg(desktop)]` on desktop-only Rust so APK CI compiles
40. [x] `rekordbox-master-db-story` — Storybook/fixture path for master.db import UI
41. [x] `desktop-snappy-map-refresh` — INDEX/desktop-snappy leftovers match shipped Rekordbox path

## H. Ops DX / scripts (no live apply)

42. [x] `tahti-ops-cdn-assert-dry` — wrap assert-cdn-cache-control as tahti-ops check (dry)
43. [x] `beta-content-cleanup-list-test` — unit test the dry-run list parser
44. [x] `audio-editor-cors-check-script` — script that GETs a CDN media URL and reports CORS headers
45. [x] `seo-live-curl-checklist` — checklist file for post-deploy OG/JSON-LD curls (no live run)

## I. Partial leaf hygiene

46. [x] `fold-ci-isolate-false-watch` — HISTORY + delete leaf if closed
47. [x] `fold-next-30g-discover-leftover` — move Discover/Admin i18n leftover into this map only
48. [x] `perf-ux-audit-checkbox-sync` — mark shipped radio parsers / home DOM / ranks progress
49. [x] `ci-performance-audit-checkbox-sync` — mark isolate watch / timings / listen split progress
50. [x] `index-next-50h-row` — INDEX row for this map
