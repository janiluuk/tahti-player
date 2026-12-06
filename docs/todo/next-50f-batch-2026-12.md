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
4. [ ] `channel-redesign-direction-pick` — DECISIONS row once user picks A/B/C mockup
5. [ ] `listen-playlist-pick-seamless-spotify` — one-tap Spotify playlist pick (leaf `listen-playlist-pick-seamless`)
6. [ ] `collection-player-placement-decision` — DECISIONS: where `CollectionPlayerWidget` mounts
7. [ ] `e2e-collection-player-journey` — after placement: listener plays a collection, row highlights
8. [ ] `venues-list-depth` — venues list beyond stub (`FEATURES` partial)

## B. Auth / signup follow-through

9. [x] `listener-become-artist-cta` — Settings → Account “Become an artist” opens channel setup for listeners
10. [ ] `signup-membership-story-decision` — DECISIONS: membership pitch after Join (signup-to-first-upload leftover)
11. [x] `auth-prefer-tokens-beta-flag` — deploy-vimage forwards prefer-tokens / drop-cookie when set; flip still owner go-ahead
12. [x] `auth-drop-cookie-session-flag-doc` — document cookie cutover flag + rollback
13. [ ] `e2e-join-auto-signin-journey` — assert verify poll → signed-in landing (extends #2278)
14. [x] `raw-fetch-allowlist-shrink` — 7 API modules use shared `requestJson` (mentions, tokens, gallery, insights, integrations, sound-versions, export-plugins)

## C. Decisions (write DECISIONS, no product invent)

15. [ ] `radio-station-programming-decision` — schedule model for RADIO channels beyond `tahti-radio`
16. [ ] `multitrack-render-scope-decision` — server ffmpeg vs client export for theDAW
17. [ ] `backdrop-replaced-originals-decision` — delete replaced backdrop-video originals or keep
18. [ ] `board-track-edit-product-call` — fold leaf into DECISIONS once settled
19. [ ] `embed-downloads-product-call` — fold leaf into DECISIONS once settled
20. [ ] `parties-non-artist-host-decision` — non-artist hosting + Studio filter (listening-parties-discover)

## D. E2E / Storybook / CI

21. [ ] `e2e-anonymous-queue-journey` — signed-out queue affordance (matrix ❌)
22. [ ] `e2e-governance-admin-deep` — AGM/board beyond ◐ on admin
23. [ ] `storybook-authdialog-registration-hardening` — keep RegistrationSuccess play minimal + fi parity asserts
24. [ ] `storybook-orphan-sweep-batch` — close one STORYBOOK-SURFACES `Orphan:` / `Missing states:` cluster
25. [ ] `ci-journey-timings-refresh` — refresh journey timing baselines (next-40 leftover)
26. [ ] `vitest-isolate-false-leak-hunt` — finish shuffle/isolate hunt leftovers
27. [ ] `storybook-play-census-ci` — census job / flake ranking
28. [ ] `view-catalog-storybook-gap-fill` — one VIEW-CATALOG candidate → story + route check

## E. i18n / a11y / copy

29. [ ] `i18n-web-namespace-split-listen` — split en `web` Listen keys (after Studio Fans)
30. [ ] `i18n-web-namespace-split-discover-admin` — Discover + Admin split follow-up
31. [x] `i18n-fi-channel-empty-parity` — `memberShort` + empty copy already in en/fi (`fix/channel-page-empty-blocks`)
32. [x] `help-finnish-review-checklist` — printable checklist so native review fits in one pass
33. [x] `a11y-skip-link-sweep` — AppShell already mounts SkipToContent for Listen/Studio/Admin; test locks it
34. [x] `screen-reader-runbook-route-batch` — fill next 5 routes on the SR checklist

## F. Studio / editor / media

35. [ ] `studio-sounds-type-multiselect-followup` — after #2280: persist filter prefs / URL
36. [ ] `studio-dj-set-series-style` — owner collection style for DJ sets (yaniho-sets)
37. [x] `studio-first-run-channel-create` — Studio home CTA + Settings become-artist cover no-channel; FirstRunCard stays post-channel
38. [ ] `audio-editor-autosave-regression-test` — lock #2281 failed-load / open-no-save behaviour
39. [ ] `desktop-peaks-waveform-embed` — embed stored peaks in desktop waveform (next-40)
40. [ ] `share-link-audit-log-api` — per-share audit (FEATURES sound share links leftover; org)

## G. Admin / ops DX (code only)

41. [ ] `admin-storage-usage-api-stub` — `GET /api/admin/storage/usage` shape + empty UI when tokens missing (leaf admin-storage-traffic-usage)
42. [ ] `admin-plugin-panel-phase1-ui` — read-only registry list from phase-1 spec (50e)
43. [ ] `tahti-ops-storage-usage-dry-run` — wrap MinIO prometheus snapshot script (no prod apply)
44. [x] `release-notes-lint-ci` — `lint:release-notes` script + CI “Release notes shape” step
45. [x] `bundle-budget-lazy-motion-report` — already in `check-bundle-budget.mjs` (confirm + keep)

## H. Desktop / Android

46. [x] `android-desktop-only-gates-verify` — #2283 on master; folder-picker copy in slice 47
47. [x] `android-folder-picker-copy` — mobile folder pick returns `FOLDER_PICKER_DESKTOP_ONLY`; Library toast uses i18n copy
48. [x] `library-queue-devtools-harness-doc` — how to capture the desktop DevTools trace (leaf leftover)
49. [ ] `rekordbox-master-db-import-path` — wire fixture parser into import UI (after 50e parser)

## I. Visualizers / appearance

50. [ ] `visualizer-presets-pick-lock` — DECISIONS + unlock first-new-preset after user list (or fold #2282 presets into more-3d-visualizers)
