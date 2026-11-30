# Presigned images: thumbUrl

**Status:** open

Slice 12 of [next-40.md](next-40.md). Kind: build. Parent: [server-image-renditions.md](server-image-renditions.md).

Collection covers and other presigned images get a presigned 640 copy.

## Scope

- [ ] Presigned images (`*Key` served through `presignedGetUrl`) have no client-side size copies because the signature covers the exact key.
- [ ] Add `thumbUrl` (presigned 640 copy) to those DTOs in `../tahti-org` and use it in `MediaArtwork`, or switch collection covers to public-read (see `yaniho-sets-covers.md`).

## Done when

A collection grid loads 640 px images instead of originals; DTO and client tests added.
