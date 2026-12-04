# Next 30d batch (2026-12)

**Status:** open

Follow-on after Next 30c (#2244 / tahti-org#1180–#1181). Leftovers from
30b that are still open, plus the next buildable engineering slices from
INDEX. Org half: branch `feat/next-30d-slices` when API work starts.

## A. Private media / security

1. [ ] `private-hls-secure-link-prototype` (org) — signer + stream-settings + `/internal/hls-auth` + Caddy sketch on #1185; left: uncomment forward_auth + m3u8 rewrite + Go live PRIVATE check
2. [x] `private-hls-decision` (org) — option A in `docs/DECISIONS.md` (2026-12-04)
3. [ ] `csrf-report-mode-prod-enable` (org) — ops: flip report mode after the playbook
4. [x] `csrf-enforce-flag-doc` — short playbook pointer in final-season-hardening

## B. Image / media leftovers

5. [x] `image-recrop-post-images` — post image re-crop UI parity (org + web)
6. [ ] `image-originals-cors-assert` (org) — staging: run `tahti-ops check minio-cors` / assert script, then browser Re-crop check
7. [x] `image-replaced-original-cleanup` (org) — nightly `image-originals-cleanup` drops superseded single-slot originals; post unlisted via `IMAGE_ORIGINALS_MULTI_SLOT` (default dry-run)

## C. Live / visual checks (fold the leaf when checked)

8. [x] `track-hero-storybook-check` — layout matches goal (`lg:w-72` artwork + `track-hero-actions`); Storybook `Listener`/`Owner` plays cover the surface (local Storybook blocked by ENOSPC watchers)
9. [ ] `listener-world-map-live-check` — Studio → Stats → Audience on a real session
10. [ ] `beta-content-cleanup-run` — remove test releases from the front page
11. [ ] `events-import-prod-run` — one production Linked Events import after deploy

## D. MinIO / ops asserts

12. [ ] `minio-cors-prod-assert` (org) — script ready (`tahti-ops check minio-cors`); run on prod
13. [ ] `minio-dr-prod-assert` (org) — script ready (`tahti-ops check minio-dr`); run on prod
14. [ ] `first-100-leaked-restore-containers` (org) — leftover from first-100-users-infra

## E. OpenAPI / DX follow-ups

15. [x] `openapi-admin-body-batch` (org) — admin write routes on #1184/#1185 (programme, files bulk, storage, support, themes, addons, announcements, governance-corrections, …); more remain in the gap audit
16. [x] `prepare-openapi-body-name` (org) — tahti-org#1183 merged (`PrepareUploadBody` + `withArtistApi` test)
17. [x] `api-routes-allowlist-events-trim` — drop admin events allowlist once OpenAPI release includes #1181 paths

## F. Product / Studio polish

18. [ ] `yaniho-dj-set-series-style` — owner collection style for DJ sets
19. [ ] `yaniho-sets-public-covers` — public-read covers for set embeds (blocked on product decision)
20. [x] `pattern-detection-grants-notify` (org) — PatternFraudAppeal API + Studio/Admin appeals + board/artist notices (folded `pattern-detection-grants-ui.md`)
21. [ ] `selects-rotation-prod-confirm` — confirm #1160/#1166 on production; Fill rotation → Replace
22. [x] `radio-admin-playlist-deploy` — tahti-org#1159 merged; folded `radio-admin-playlist-ux.md`

## G. Desktop / player

23. [ ] `desktop-snappy-release-scroll` — release scroll check left on desktop-snappy-playlists
24. [ ] `desktop-rekordbox-master-db` — Rekordbox master.db import path
25. [ ] `library-queue-devtools-trace` — DevTools trace in the desktop app

## H. Docs / hygiene

26. [x] `fold-next-30-family` — delete next-30 / 30b / 30c map files (HISTORY already has entries)
27. [x] `next-30d-batch-map` — this file + INDEX row
28. [x] `user-manual-events-import` — GitBook note for city calendar events if stale
29. [x] `whats-new-30d` — What's new lines as slices ship
30. [x] `next-30d-version-bump` — tahti-web patch when the first user-visible 30d slice ships
