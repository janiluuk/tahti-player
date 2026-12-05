# Download, caching and DOM audit (2026-12-04)

**Status:** partial

Requested 2026-12-04: look for oversized downloads, cacheable items, how the
DOM loads, and unwired items. Measured on production (`tahti.live`, signed
out, 1440×900, Chromium, cold cache) with `/`, `/discover`, `/channel/yaniho`,
`/library`, `/radio`, plus a production build of this branch
(`node scripts/check-bundle-budget.mjs`, source-map breakdown of the shell).

## Measured before

| Page              | Requests | Transfer | Notes                                                                                                                                                                         |
| ----------------- | -------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`               | 236      | 2.3 MB   | 1.0 MB images (default covers 800 px shown at 64–160 px), hls.js 181 KB gz, Library + charts 150 KB gz from idle prefetch, 2,768 DOM elements, 24 eager images below the fold |
| `/discover`       | 97       | 2.7 MB   | 1.8 MB images; artist avatars 800 px shown at 16 px                                                                                                                           |
| `/channel/yaniho` | 164      | 1.8 MB   | profile JSON 98.6 KB gz; collection covers presigned (no cache, no small copy)                                                                                                |
| `/library`        | 135      | 1.1 MB   | recharts (93 KB gz) loaded for the Favorites tab                                                                                                                              |

Initial JS for `/`: 538 KB gz of a 560 KB budget (shell 371, en catalog 165).

## Done (tahti-web 0.0.520)

- [x] Default covers ship 256 and 640 px copies (`public/artwork-presets/*.w256|w640.webp`); `imageRenditionUrl` maps the bundled presets, and `MediaArtwork` runs its default artwork through the rendition mapper too. Home page presets 768 KB → 97 KB (rows) / 428 KB (cards).
- [x] Radio logos 256 px WebP (Radio Helsinki 773 KB → 17 KB); the old `.png`/`.jpg` paths stay, downsized, for the API preset rows that still point at them.
- [x] `MediaArtwork`'s plain `<img>` path is `loading="lazy" decoding="async"` (track tables loaded every cover up front).
- [x] Discover track rows: the artist avatar goes through `MediaArtwork` (256 px copy, not the 800 px original), and the hard-coded English "plays" uses `ambientTrackRow.plays`.
- [x] Library loads History, Media, Stash and Local with their tab: Library route 150 → 11 KB gz before the tab's own chunk.
- [x] Idle prefetch: Studio Home only for signed-in visitors; route and hls.js prefetch skipped on Save-Data and 2G/3G (`lib/networkHints.ts`).
- [x] One `/api/auth/me` on boot instead of two (rehydrate and AppShell share the in-flight refresh).
- [x] Radio "now playing": a 404 (no parser for that programme page) is remembered for the session instead of re-asked every 20 s.
- [x] `/events` redirects to Discover → Events (was a 404).
- [x] nginx: unhashed images (and `.ico`) `max-age=86400, stale-while-revalidate=604800` (was 3600); `theme-boot.js` `max-age=600, stale-while-revalidate=86400` (had none); gzip for XML and plain text.

## Flagged: tahti-org / infra

- [x] **API GETs Cache-Control** for the main Listen anonymous reads (`discover/latest-tracks`, selects gallery, top-lists, releases/latest, radio presets, homepage addons) via tahti-org#1199 (`public, max-age=30, stale-while-revalidate=300` + `Vary`). Left: ETag, live `v1/channels`, profile and `channels/:slug/*`.
- [ ] **`cdn.tahti.live` sends no `Cache-Control`.** Originals and `.wNNN.webp` copies have content-hashed names, so `public, max-age=31536000, immutable` is safe (Caddy/openresty on vimage).
- [ ] **Public collection covers are presigned** (`?X-Amz-…`): a new URL on every response, so the browser never reuses them and no small copy can be derived. Public covers should be plain public URLs like avatars and track art.
- [ ] **`/api/v1/u/:username/profile` is 98.6 KB gzipped** for yaniho on the channel page. Find what it inlines (whole catalog?) and page it.
- [ ] **Now-playing has no parser** for YleX (`areena.yle.fi`), Suomipop (`supla.fi`) and Radio Rock (`radiorock.fi`); add parsers or drop their `programmingUrl`.
- [ ] **Unwired:** `/api/top-lists/ranks` + web `fetchTopListRanks` have had no UI since the rank badges were removed in #1789. Bring the badges back or delete both.
- [ ] **Unwired:** admin languages API + web `fetchAdminLanguages` / `createAdminLanguage` / `importAdminLanguageCsv` have had no UI since 0.0.510 pulled the Languages page (DECISIONS 2026-08-17: not built). Build or delete.

## Flagged: tahti-web, left

- [ ] English `web` catalog is 165 KB gz of the 538 KB first load (31%); same item as "split the en `web` namespace" in [ci-performance-audit.md](ci-performance-audit.md).
- [ ] `motion` is ~40 KB gz of the shell. `LazyMotion` + `m.*` with `domMax` loaded async would move it off first load, but `m` without features renders the initial state (opacity 0), so the provider must wrap the app, every Storybook story and the test wrappers first (19 files use `motion`; `CardsRowItemMotion` needs `layout`).
- [ ] hls.js (181 KB gz) is still idle-prefetched for every MSE-browser visitor on a fast connection; could wait for a live channel on screen or a hover (`RadioListItem` and `ChannelStagePlayer` already prefetch on intent).
- [~] Home is 2,768 DOM elements (New tracks ~1,050, Trending ~470). `content-visibility` was rejected: paint containment clips the offset card shadows. Shipped in 0.0.523: New tracks renders 12 rows with Show more (`PlayableAmbientTrackList` `initialLimit`; the filter still searches all). Trending shipped in 0.0.526: opens with 6 of its 12 cards and a Show more button. Left: re-measure the DOM count.
- [ ] Cards (160 CSS px) load the 640 px copy; a 320/384 px rendition from `@tahti/images` would roughly halve card image bytes.
- [ ] `theme-boot.js` blocks first paint; inlining it needs a CSP hash in `nginx.conf` and `index.html`.
