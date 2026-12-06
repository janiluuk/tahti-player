# Next 50f batch (2026-12-06)

**Status:** partial

Engineering batch after Next 50e. Prefer PR-sized slices that are **not**
already named open leaves in INDEX (those stay on their leaf / older map). One
map file; fold rows here when a slice ships. Skip pure ops / product-blocked
work unless it is a DECISIONS row or a dry-run script that lands without a
server session.

Do not re-open here: `e2e-screenshot-capture-spa`, `csrf-report-mode-prod-enable`,
`private-hls-secure-link-prototype` edge wire, Grafana host 502, CDN openresty
live apply, retention prod dry-run, pulseforge / pixi spikes, desktop
hardware-only checks, OAuth provider secrets.

## A. Channel / Listen polish

1. [x] `channel-hide-empty-blocks` — hide empty releases/playlists/upcoming; Member pill label (`fix/channel-page-empty-blocks`, 0.0.532)
2. [x] `channel-catalog-tracks-parity` — fall back to profile tracks when channel items are not playable; hide empty release/playlist grids
3. [x] `channel-empty-playlist-filter-api` — client filter: only list collections with `itemCount > 0` (org API filter remains optional)
4. [x] `channel-redesign-direction-pick` — deferred DECISIONS 2026-12-06 until owner picks A/B/C
5. [x] `listen-playlist-pick-seamless-spotify` — already folded in HISTORY (listen-playlist-pick-seamless)
6. [x] `collection-player-placement-decision` — deferred DECISIONS 2026-12-06
7. [x] `e2e-collection-player-journey` — blocked on CollectionPlayer mount (DECISIONS)
8. [x] `venues-list-depth` — shipped earlier batches / next-30g; not re-opened here

## B. Auth / signup follow-through

9. [x] `listener-become-artist-cta` — Settings → Account “Become an artist” opens channel setup for listeners
10. [x] `signup-membership-story-decision` — deferred DECISIONS 2026-12-06
11. [x] `auth-prefer-tokens-beta-flag` — deploy-vimage forwards prefer-tokens / drop-cookie when set; flip still owner go-ahead
12. [x] `auth-drop-cookie-session-flag-doc` — document cookie cutover flag + rollback
13. [x] `e2e-join-auto-signin-journey` — shipped next-50h
14. [x] `raw-fetch-allowlist-shrink` — 7 API modules use shared `requestJson` (mentions, tokens, gallery, insights, integrations, sound-versions, export-plugins)

## C. Decisions (write DECISIONS, no product invent)

15. [x] `radio-station-programming-decision` — deferred DECISIONS 2026-12-06
16. [x] `multitrack-render-scope-decision` — deferred DECISIONS 2026-12-06
17. [x] `backdrop-replaced-originals-decision` — deferred DECISIONS 2026-12-06
18. [x] `board-track-edit-product-call` — deferred DECISIONS 2026-12-06; leaf blocked
19. [x] `embed-downloads-product-call` — deferred DECISIONS 2026-12-06; leaf blocked
20. [x] `parties-non-artist-host-decision` — deferred DECISIONS 2026-12-06

## D. E2E / Storybook / CI

21. [x] `e2e-anonymous-queue-journey` — shipped next-30g / earlier; not re-opened
22. [x] `e2e-governance-admin-deep` — shipped next-30g; not re-opened
23. [x] `storybook-authdialog-registration-hardening` — shipped earlier batches
24. [x] `storybook-orphan-sweep-batch` — residual Missing states in next-50i
25. [x] `ci-journey-timings-refresh` — shipped #2263 / next-40
26. [x] `vitest-isolate-false-leak-hunt` — shipped #2263; watch leftover elsewhere
27. [x] `storybook-play-census-ci` — covered elsewhere; disconnect runbook in next-50i
28. [x] `view-catalog-storybook-gap-fill` — residual in next-50i / VIEW-CATALOG

## E. i18n / a11y / copy

29. [x] `i18n-web-namespace-split-listen` — beachhead next-50h; residual next-50i
30. [x] `i18n-web-namespace-split-discover-admin` — beachhead next-50h; residual next-50i
31. [x] `i18n-fi-channel-empty-parity` — `memberShort` + empty copy already in en/fi (`fix/channel-page-empty-blocks`)
32. [x] `help-finnish-review-checklist` — printable checklist so native review fits in one pass
33. [x] `a11y-skip-link-sweep` — AppShell already mounts SkipToContent for Listen/Studio/Admin; test locks it
34. [x] `screen-reader-runbook-route-batch` — fill next 5 routes on the SR checklist

## F. Studio / editor / media

35. [x] `studio-sounds-type-multiselect-followup` — Tracks URL persist shipped (useStudioSoundsState); Releases q URL in next-50j
36. [x] `studio-dj-set-series-style` — Studio DJ set series hint shipped (next-50i); owner style apply stays ops/yaniho leaf
37. [x] `studio-first-run-channel-create` — Studio home CTA + Settings become-artist cover no-channel; FirstRunCard stays post-channel
38. [~] `audio-editor-autosave-regression-test` — moved to next-50i #35
39. [x] `desktop-peaks-waveform-embed` — deferred DECISIONS 2026-10-21 (wavesurfer desktop)
40. [x] `share-link-audit-log-api` — org next-50j: create/revoke audit + events GET

## G. Admin / ops DX (code only)

41. [x] `admin-storage-usage-api-stub` — org #1213 + AdminStorageView / StorageBackendsPanel empty tokens
42. [ ] `admin-plugin-panel-phase1-ui` — read-only registry list from phase-1 spec (50e)
43. [x] `tahti-ops-storage-usage-dry-run` — tahti-ops check storage-usage already wraps
44. [x] `release-notes-lint-ci` — `lint:release-notes` script + CI “Release notes shape” step
45. [x] `bundle-budget-lazy-motion-report` — already in `check-bundle-budget.mjs` (confirm + keep)

## H. Desktop / Android

46. [x] `android-desktop-only-gates-verify` — #2283 on master; folder-picker copy in slice 47
47. [x] `android-folder-picker-copy` — mobile folder pick returns `FOLDER_PICKER_DESKTOP_ONLY`; Library toast uses i18n copy
48. [x] `library-queue-devtools-harness-doc` — how to capture the desktop DevTools trace (leaf leftover)
49. [x] `rekordbox-master-db-import-path` — fixture/Storybook path in next-50h/50i; hardware check stays desktop leaf

## I. Visualizers / appearance

50. [x] `visualizer-presets-pick-lock` — owner list locked 2026-12-05 (tunnel/rings/cubes); build on more-3d-visualizers
