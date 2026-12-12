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

## Done (tahti-web 0.0.520 – 0.0.524)

- [x] Default covers ship 256 and 640 px copies (`public/artwork-presets/*.w256|w640.webp`); `imageRenditionUrl` maps the bundled presets, and `MediaArtwork` runs its default artwork through the rendition mapper too. Home page presets 768 KB → 97 KB (rows) / 428 KB (cards).
- [x] Radio logos 256 px WebP (Radio Helsinki 773 KB → 17 KB); the old `.png`/`.jpg` paths stay, downsized, for the API preset rows that still point at them.
- [x] `MediaArtwork`'s plain `<img>` path is `loading="lazy" decoding="async"` (track tables loaded every cover up front).
- [x] Discover track rows: the artist avatar goes through `MediaArtwork` (256 px copy, not the 800 px original), and the hard-coded English "plays" uses `ambientTrackRow.plays`.
- [x] Library loads History, Media, Stash and Local with their tab: Library route 150 → 11 KB gz before the tab's own chunk.
- [x] Idle prefetch: Studio Home only for signed-in visitors; route and hls.js prefetch skipped on Save-Data and 2G/3G (`lib/networkHints.ts`).
- [x] One `/api/auth/me` on boot instead of two (rehydrate and AppShell share the in-flight refresh).
- [x] Radio "now playing": a 404 (no parser for that programme page) is remembered for the session instead of re-asked every 20 s.
- [x] hls.js (181 KB gz) is no longer idle-prefetched: it loads on hover/focus of a radio item or the channel stage play button (`RadioListItem`, `ChannelStagePlayer`), or when the queue's current track is HLS (`AudioEngine`). `scheduleIdleHlsPrefetch` removed (0.0.521).
- [x] `/events` redirects to Discover → Events (was a 404).
- [x] nginx: unhashed images (and `.ico`) `max-age=86400, stale-while-revalidate=604800` (was 3600); `theme-boot.js` `max-age=600, stale-while-revalidate=86400` (had none); gzip for XML and plain text.
- [x] `theme-boot.js` no longer blocks first paint (0.0.524): a Vite `transformIndexHtml` plugin (`src/lib/themeBootInline.ts`) inlines `public/theme-boot.js` into `index.html`, and `$tahti_csp` in `deploy/nginx.conf` allows it by `'sha256-…'` (no `'unsafe-inline'`). `themeBootInline.test.ts` fails when the file and the hash drift apart. The file stays in `public/` and keeps its nginx location for documents cached from before the inline.

## Flagged: tahti-org / infra

- [x] **API GETs Cache-Control** for Listen anonymous reads (`discover/latest-tracks`, selects gallery, top-lists, releases/latest, radio presets, homepage addons, channels list/directory, channel page payloads, profile, track detail) via tahti-org#1199 + #1208 (`public, max-age=30, stale-while-revalidate=300` + `Vary`). Weak ETag + If-None-Match on the same plugin (next-50j org).
- [x] (2026-12-12: applied as NPM host 51 advanced config on pi4, an image-only `location` with `proxy_hide_header` + `add_header Cache-Control "public, max-age=31536000, immutable"`; checked from outside, CORS and HSTS unchanged; backups `*.bak-20261212113835`) **`cdn.tahti.live` sends no `Cache-Control`.** Originals and `.wNNN.webp` copies have content-hashed names, so `public, max-age=31536000, immutable` is safe (Caddy/openresty on vimage).
- [~] **Public collection covers** — new uploads under `public-collection-covers/` when `MINIO_PUBLIC_COLLECTION_COVERS=1`; resolve paths pass `isPublic` (embed/smartlink/groups/subscriptions). Left: prod flag + migrate `--apply` for legacy `collections/` keys.
- [x] **`/api/v1/u/:username/profile` was 98.6 KB gzipped** for yaniho — peaks on every track were ~60% of the JSON; tahti-org#1210 omits them. Client: Popular / likes / embeds lists use `initialLimit={24}` + Show more (next-50k). CDN openresty Cache-Control still open.
- [x] **Now-playing has no parser** for YleX (`areena.yle.fi`), Suomipop (`supla.fi`) and Radio Rock (`radiorock.fi`); dropped their `programmingUrl` (stream ICY only).
- [x] **Top-list ranks on artist Popular tracks** — `TopListRankBadges` wired again (next-50h).
- [x] **Admin languages honesty:** web clients restored; `AdminI18nView` stays read-only / not-available when the API is missing (DECISIONS 2026-08-17 — no fake Add/CRUD until product rebuilds Languages).

## Flagged: tahti-web, left

- [~] English `web` catalog split: listen/discover/admin beachheads shipped (next-50h/50i); unused-key purge clean. Next-50o: 103 more Studio-only `web` groups (by module reachability from the `withStudioStrings` chunks) moved to `studio`; `web` 120.3 → 112.3 KB gzip. Left: groups shared by Studio and admin (`multicastSection*`) and anything the shell still imports.
- [~] `motion` is ~40 KB gz of the shell. Done (`feat/lazy-motion-prep`): `MotionProvider` (`@tahti-player/ui`, `LazyMotion` + `domMax` loaded async, non-strict) wraps `TahtiApp`, every Storybook story (`preview.ts`, sync `domMax`) and both test setups (`m` aliased to `motion` in tahti-web, `m` added to the ui motion mock); all 16 component files moved from `motion.*` to `m.*`, so the `domMax` chunk (27.6 KB gz, includes `layout` for `CardsRowItemMotion`) is off the first load. Next-50i: `TahtiApp` module preloads `loadMotionFeatures()` (named import — not the `@tahti-player/ui` barrel dynamic import, which blew the initial JS budget). Left: `AnimatePresence` / `useReducedMotion` / `useIsPresent` / `MotionConfig` still in the shell (small); re-measure first-paint on slow 3G on the next master `web-dist` budget run (next-50k).
- [x] Home is 2,768 DOM elements (New tracks ~1,050, Trending ~470). `content-visibility` was rejected: paint containment clips the offset card shadows. Shipped in 0.0.523: New tracks renders 12 rows with Show more (`PlayableAmbientTrackList` `initialLimit`; the filter still searches all). Trending capped at 12 + Show more; DOM ceiling asserted after expand (next-50i).
- [x] Cards (160 CSS px) load a 384 px copy: `@tahti/images` adds `w384` (tahti-org#1204, nightly backfill fills existing images), `Card` tiles ask `MediaArtwork` for 384 and fall back to 640 then the original while a copy is missing, bundled presets ship `w384`.
