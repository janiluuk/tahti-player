# Yaniho DJ sets: findability and cover art

**Status:** partial

Studio create dialog includes `DJ_SET_SERIES` with a short hint (next-50i). Org next-50j/#1214: `MINIO_PUBLIC_COLLECTION_COVERS` + dry migrate script (`migrate:public-collection-covers`); next-50k adds arg/unit tests. Left: live flag + migrate apply + ops artwork re-fetch.

Report (2026-11-26): Yaniho's imported DJ sets have no cover art and cannot be found. tahti-web part shipped earlier (see HISTORY); content-type tagging + bulk import shipped 2026-12-04 (tahti-org `feat/yaniho-dj-set-content-type`).

## Where the sets are (production, 2026-12-04)

- **183** `contentType: DJ_SET` / `source: HEARTHIS_EMBED` sounds on channel `yaniho` (was ~15 long embeds wrongly tagged `TRACK`/`EMBED`, plus **168** newly imported from hearthis playlist “Recorded sets from gigs” `378936-9675121`).
- Also on that channel: **72** `TRACK`/`UPLOAD`, **7** short `TRACK`/`HEARTHIS_EMBED`; **0** leftover `contentType: EMBED`.
- Collection `sets` has **174** items (bulk import target); style still `PLAYLIST` until the owner sets `DJ_SET_SERIES`.
- Studio/Library Sounds → Type → DJ set matches `contentType=DJ_SET` via `/api/me/sound` facets/filter (no special EMBED case). Re-verified on prod 2026-12-04.
- Collection `yaniho-2026-sets` and owner style leftovers remain below.

## Root causes

1. **Cards dropped the default artwork (fixed in tahti-web).** `@tahti-player/ui` `Card` always passed a cassette `placeholder` to `MediaArtwork`, which turns off the `MediaArtworkDefaultProvider` fallback. Collection covers on the profile are presigned for 1 hour (`X-Amz-Expires=3600`); once a page or snapshot outlives that, every card cover 403s and showed an empty cassette instead of the default artwork.
2. **"2026 sets" was not a DJ set (fixed in tahti-web).** `collectionKind` only matched names starting with "Set", so "2026 sets" sat in the Playlists grid instead of the DJ sets tab.
3. **Studio "DJ sets" filter showed 0 (fixed in tahti-web).** Studio → Collections bucketed by `style` only; both set collections are `PLAYLIST`. The filter now uses the artist page's `collectionKind` guess for generic playlists, so both surfaces agree.
4. **Link page set cover 403 (tahti-org).** `apps/api/src/lib/link-page.ts` builds `linkPage.sets[].coverUrl` from the raw `Collection.coverUrl` column and only falls back to `publicMediaUrl(coverKey)` (unsigned). `collections/` objects are private, so `yaniho-249276-9675121` returns 403 on `https://tahti.live/u/yaniho` (tahti-web now shows the default artwork there). For `sets` the link page shows preset `artwork-05.webp` while the profile shows the uploaded `coverKey` PNG.
5. **Imported sets without their own artwork (data).** Three set sounds have preset banners (`artwork-03`, `-05`, `-15`) although hearthis.at has artwork for them; the hearthis import did not copy it. Code fix on tahti-org#1159: the full-audio import (`apps/worker/src/jobs/hearthis-import.ts`) now sets `bannerUrl`, and both import paths use `hearthisTrackArtworkUrl` (`artwork_url_retina`, `artwork_url`, `thumb_hires`, `thumb`). Existing rows still need the ops step below.
6. **Sounds Type → DJ set empty (fixed 2026-12-04, tahti-org).** Hearthis add wrote `contentType: EMBED` (and many rows later sat as `TRACK`). Type filter only matches `DJ_SET`. Import now uses `durationSec >= 15*60 → DJ_SET` else `TRACK`; localize preserves that tag; ops backfill retagged legacy rows; bulk import filled the hearthis “Recorded sets from gigs” gap (181 on hearthis, 13 already on Tahti, 168 imported).

## Left to do

- [ ] Owner (Yaniho, in Studio, no ops needed): set style "DJ set" on `sets` and `yaniho-2026-sets` (`PATCH /api/me/collections/:slug` `{ "style": "DJ_SET_SERIES" }`), and tidy any remaining loose sets if desired.
- [x] (tahti-org#1159) tahti-org `apps/api/src/lib/link-page.ts`: resolve set covers like the profile does - `coverKey` first, presigned (`presignedGetUrl(coverKey, 3600)`), then `coverUrl`. Add a link-page test with a `coverKey` collection.
- [ ] tahti-org (decision): serve collection covers (`collections/*/cover-*`) from a public-read prefix like `sound/*/banner-*`, so cover URLs stop expiring after 1 hour in cached pages, OG images and RSS.
- [x] (tahti-org#1159, `publicCollectionItemCountSelect`) tahti-org (optional): `2026 sets` reports `itemCount` 7 but lists 6 public items; `_count.items` counts a private or withdrawn sound. Count only items the public route returns.
- [ ] Ops (after review): re-fetch hearthis.at artwork for the three preset-banner sets (`cmsxkpd4u0007h67mzeu0dlbl`, `cmsxkpflq000bh67m59fobaha`, `cmt4xu6l40020oyp6kc1iglxl`), or let the owner pick covers in Studio.
- [x] (2026-12-04) Import/backfill: tag long hearthis embeds as `DJ_SET`; bulk-import remaining “Recorded sets from gigs” into `sets`.
- [ ] Replace embeds with original hearthis downloads via `tahti hearthis import-embeds --content-type DJ_SET` (see [hearthis-import-embeds-originals.md](hearthis-import-embeds-originals.md); needs org localize preserve deploy).
