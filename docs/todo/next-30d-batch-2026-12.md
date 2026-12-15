# Next 30d batch (2026-12)

**Status:** partial

Follow-on after Next 30c (#2244 / tahti-org#1180–#1181). Leftovers from
30b that are still open, plus the next buildable engineering slices from
INDEX. Org half: branch `feat/next-30d-slices` when API work starts.

## A. Private media / security

1. [ ] `private-hls-secure-link-prototype` (org) — signer, hls-auth, hls-playlist rewrite and an edge snippet for the real proxy (NPM host 50 on pi4, not Caddy; tahti-org#1291, tested against stubs); left: apply it on pi4 with the owner's go-ahead, set `PRIVATE_HLS_SIGNING_SECRET`, then the Go live PRIVATE check
2. [x] `private-hls-decision` (org) — option A in `docs/DECISIONS.md` (2026-12-04)
3. [ ] `csrf-report-mode-prod-enable` (org) — **report on prod since 2026-12-15** (web sends `X-CSRF-Token`, api recreated, `stack.env.bak-csrf-report`); left: 7-day Loki watch, then the 72 h gate and `enforce` (earliest 2026-12-22)
4. [x] `csrf-enforce-flag-doc` — short playbook pointer in final-season-hardening

## B. Image / media leftovers

5. [x] `image-recrop-post-images` — post image re-crop UI parity (org + web)
6. [x] `image-originals-cors-assert` (org) — MinIO CE has no bucket CORS; global CORS allows PUT from tahti.live and exposes ETag (live preflight, 2026-12-15); assert script learns the live check in tahti-org#1281
7. [x] `image-replaced-original-cleanup` (org) — nightly `image-originals-cleanup` drops superseded single-slot originals; post unlisted via `IMAGE_ORIGINALS_MULTI_SLOT` (default dry-run)

## C. Live / visual checks (fold the leaf when checked)

8. [x] `track-hero-storybook-check` — layout matches goal (`lg:w-72` artwork + `track-hero-actions`); Storybook `Listener`/`Owner` plays cover the surface (local Storybook blocked by ENOSPC watchers)
9. [ ] `listener-world-map-live-check` — path checked 2026-12-15: the router keeps outside addresses (conntrack shows Googlebot's real IP at pi4), NPM sends `X-Forwarded-For` straight to the api on :15011, and geoip resolves. The 192.168.2.1 clients are LAN hairpin traffic, which correctly gets no country, and the recent listens are mostly from inside the house. tahti-org#1281 also skips private hops. Left: confirm Studio → Stats → Audience after a real outside listen
10. [x] `beta-content-cleanup-run` — done earlier (HISTORY: no test content on the front page)
11. [x] `events-import-prod-run` — prod extract 109 imported, published 12→521 (2026-12-04); leftover nightly fill in events-import-daily

## D. MinIO / ops asserts

12. [x] `minio-cors-prod-assert` (org) — passes on prod with the live check (2026-12-15)
13. [ ] `minio-dr-prod-assert` (org) — ran on prod 2026-12-15: the local mirror missed 340 objects (MinIO refused reads under the nightly full re-copy; fixed in tahti-org#1281 and re-mirrored). Left: offsite `tahti-dr` alias needs a provider and credentials from the user
14. [x] `first-100-leaked-restore-containers` (org) — no leftover containers on prod; drill re-run 2026-12-15 PASS (restore 33 s, 156 tables, 26 users)

## E. OpenAPI / DX follow-ups

15. [x] `openapi-admin-body-batch` (org) — through #1192 (~255 → ~133 gaps; channel/addons/tokens/avatar + parties/imports/jam)
16. [x] `prepare-openapi-body-name` (org) — tahti-org#1183 merged (`PrepareUploadBody` + `withArtistApi` test)
17. [x] `api-routes-allowlist-events-trim` — drop admin events allowlist once OpenAPI release includes #1181 paths

## F. Product / Studio polish

18. [x] `yaniho-dj-set-series-style` — shipped in 50m (Studio collection ⋮ Mark as DJ set series)
19. [ ] `yaniho-sets-public-covers` — public-read covers for set embeds (blocked on product decision)
20. [x] `pattern-detection-grants-notify` (org) — PatternFraudAppeal API + Studio/Admin appeals + board/artist notices (folded `pattern-detection-grants-ui.md`)
21. [x] `selects-rotation-prod-confirm` — rotation was empty; Fill rotation → Replace on prod added 10 tracks from 10 artists (2026-12-15)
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
