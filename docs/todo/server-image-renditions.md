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

## Left

- [ ] Push and PR the tahti-org branch; merge and deploy. Watch the first `light-daily` runs and check that `remaining` drains to 0.
- [ ] Presigned images (collection covers, any `*Key` served through `presignedGetUrl`) have no copies on the client: their signature covers the exact key. Add `thumbUrl` (presigned 640 copy) to those DTOs, or switch covers to public-read (see `yaniho-sets-covers.md`).
- [ ] `ImageReveal` / CSS backgrounds that bypass `MediaArtwork` (channel backdrops, profile banners) still load originals. Route them through the same helper.
- [ ] Keep the original upload so the user can re-crop later. Today only the cropped, scaled file is uploaded. Store the original (capped, e.g. 4096 px longest edge, EXIF stripped) next to the cropped key, together with the crop rectangle and slot. Studio image fields get a "Re-crop" action that opens `ImageCropDialog` on the original with the saved crop. Needs tahti-org: an `originalKey` + crop metadata on the media/record, and a prepare route for the original. Web: `useImageCrop` uploads both files and passes the saved crop back in. The dialog now draws a rectangle in image pixels, so the saved crop maps onto an `initialCrop` prop (not added yet). Studio profile picture and backdrop already reopen the stored, already cropped file in the editor (`ImageEditDialog`); a real re-crop needs the original.
