# Next 30g batch (2026-12-06)

**Status:** partial

Engineering batch after Next 50f. Prefer PR-sized slices that are **not**
already named open leaves only waiting on owner/ops. One map file; fold rows
here when a slice ships. Skip pure ops / product-blocked picks unless the
slice is a DECISIONS “deferred until owner picks” row.

Do not re-open here: channel empty/catalog (#2288), become-artist / raw-fetch /
folder-picker / release-notes CI (#2289), Join auto-signin e2e (#2278).

## A. Auth / e2e / Storybook

1. [x] `e2e-anonymous-queue-journey` — signed-out queue affordance on mock app
2. [x] `storybook-authdialog-fi-parity` — fi Join strings asserted after #2278 lands
3. [x] `e2e-governance-admin-deep` — AGM/board beyond route health on admin
4. [x] `ci-journey-timings-refresh` — refresh journey timing baselines
5. [x] `vitest-isolate-false-leak-hunt` — ChatReactionBar + shuffle + `check ci-master` already folded (next-40 / HISTORY 2026-12-06)

## B. Listen / Studio polish

6. [x] `home-trending-show-more` — Trending row Show more when API returns >12
7. [x] `studio-sounds-url-query-genre` — persist search query + genre in URL
8. [x] `studio-sounds-url-status-visibility` — persist status/visibility/pinned in URL
9. [x] `venues-list-depth` — search/empty/error polish on VenuesDirectory
10. [x] `view-catalog-studio-toggle-chip` — one VIEW-CATALOG FilterChips/toggle gap

## C. Editor / media / desktop

11. [x] `audio-editor-autosave-regression-test` — lock failed-load / open-no-save
12. [x] `desktop-peaks-waveform-embed` — deferred (DECISIONS 2026-10-21 wavesurfer desktop embed; Storybook DesktopPreview already exists)
13. [x] `rekordbox-master-db-import-path` — wire fixture parser into import UI
14. [x] `storybook-orphan-sweep-batch` — close one Missing states cluster

## D. Admin / ops DX (code only)

15. [x] `admin-plugin-panel-phase1-ui` — read-only registry list from phase-1 spec
16. [x] `tahti-ops-storage-usage-dry-run` — MinIO usage snapshot dry-run command
17. [x] `admin-storage-usage-empty-ui` — empty Storage UI when tokens missing (#2287 leftover)
18. [x] `e2e-screenshot-capture-spa` — SPA role screenshot capture path
19. [x] `e2e-screenshot-atlas-html` — atlas HTML for SPA captures

## E. i18n / a11y / docs

20. [x] `i18n-web-namespace-split-listen` — beachhead: lazy `listen` catalog (welcomeStrip, homeNews, listenSection, addons/widget dialogs)
21. [~] `i18n-web-namespace-split-discover-admin` — moved to next-50h discover beachhead — Discover + Admin split
22. [x] `storybook-play-census-ci` — `rank-play-flakes.mjs` + Storybook census workflow ranks
23. [x] `screen-reader-runbook-extend` — next routes after #2288 batch

## F. Decisions (deferred rows only — no inventing the pick)

24. [x] `signup-membership-story-deferred` — DECISIONS: membership pitch deferred
25. [x] `collection-player-placement-deferred` — DECISIONS: widget mount deferred
26. [x] `radio-station-programming-deferred` — DECISIONS: RADIO schedule deferred
27. [x] `backdrop-replaced-originals-deferred` — DECISIONS: keep/delete deferred
28. [x] `board-track-edit-deferred` — DECISIONS: board edit deferred
29. [x] `embed-downloads-deferred` — DECISIONS: embed downloads deferred
30. [x] `parties-non-artist-host-deferred` — DECISIONS: non-artist host deferred
