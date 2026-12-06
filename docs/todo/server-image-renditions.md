# Server-side image renditions (tahti-org)

**Status:** partial

Since 0.0.501, tahti-web crops and scales every new image upload in the browser (`src/lib/imageSlots.ts`). The server now checks every image upload and keeps WebP copies next to it.

## Done (branch `feat/image-renditions`, tahti-org worktree `../tahti-org-renditions`, not merged)

- New package `@tahti/images` (sharp). `inspectImage` rejects files over 25 MB, files that are not images, and decompression bombs (over 50 MP per frame or 600 frames). `renderRenditions` writes WebP copies at 256 / 640 / 1280 px wide, never upscaled and keeping animation. SVG and HEIC are kept as uploaded, with no copies.
- Copies are stored at `<original key>.w<width>.webp`, so a client derives them from the public URL.
- API `lib/image-renditions.ts`:
  - `processStoredImage` runs on every image `complete` route (avatar, poster, backdrop, logo, sound banner, release artwork, collection cover, post images, press-kit images, generic media, channel member picture). On failure it deletes the file and returns 413 / 415.
  - `storeFetchedImage` runs on the pasted-URL routes.
  - Media list and purge hide and delete the copies.
- Worker `image-renditions-backfill` runs as a `light-daily` subtask. Each run makes copies for up to 200 stored images under the image prefixes (including legacy `archive/`) that lack them.
- tahti-web: `MediaArtworkRenditionProvider` (ui) plus `src/lib/imageRenditions.ts` load the copy sized for each `MediaArtwork` preset (`renditionWidth`, 1280 on heroes and the full-screen player). A copy that fails to load falls back to the original, then to the default artwork. Only plain public URLs on `VITE_MEDIA_ORIGIN` (default `https://cdn.tahti.live`) are rewritten.

- `coverThumbUrl` (presigned 640 px copy) on groups (`groupSummary`, `GET /api/me/sound/:id/group-membership`) and the sound audience collections tab, which also presigns `coverUrl` now (tahti-org `feat/n37-images3`). Track page In collections already reads the public profile's `coverThumbUrl`. tahti-web passes it as `thumbSrc` on the track page, audience, groups directory/detail and the add-to-group list. Favourites needs none: liked tracks use public sound banners, which the web derives copies for.

## Left

- [ ] Push and PR the tahti-org branch; merge and deploy. Watch the first `light-daily` runs and check that `remaining` drains to 0.
- [ ] Keep the original upload so the user can re-crop later: API and every Studio image field except post images done; post images, cleanup and the staging check in [image-original-recrop.md](image-original-recrop.md).

## 2026-12-05 check

Already merged: tahti-org#1161 (WebP renditions + nightly backfill, 2026-11-20) and #1204 (384 px copy). Nothing left to push. Keys are `<original>.w{256,384,640,1280}.webp`. The CDN answers 403 to direct requests (originals too), so the drain can't be confirmed from outside: read the worker log for `image-renditions-backfill` `remaining` on vimage (no prod ssh from this machine).
