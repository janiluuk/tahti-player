# Server-side image renditions (tahti-org)

**Status:** open

Since 0.0.501, tahti-web crops and scales every new image upload in the browser (`src/lib/imageSlots.ts`). The server still keeps and serves whatever arrives. Images uploaded before 0.0.501, and uploads from other clients (CLI, desktop, direct API), can be any size.

## What exists (tahti-org, checked 2026-11-29)

- `/api/me/media/prepare` and the avatar, backdrop, logo, release-artwork and sound-banner prepare routes hand out presigned PUT URLs to MinIO.
- `complete` only records the client-reported `sizeBytes`.
- There is no sharp, imgproxy or rendition step, and no size or dimension check.

## To do

- [ ] On `complete` (or in a worker job), read the metadata with sharp. Reject oversized files and decompression bombs, and write WebP renditions (e.g. 256, 640 and the slot maximum) next to the key.
- [ ] Return thumbnail URLs or a `srcset` in the DTOs, or put imgproxy in front of MinIO. Use them in `MediaArtwork` / `ImageReveal`.
- [ ] Backfill renditions for existing media.
