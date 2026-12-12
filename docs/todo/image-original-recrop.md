# Keep originals for re-cropping

**Status:** partial

Slice 14 of [next-40.md](next-40.md). Kind: build. Parent: server-image-renditions (folded 2026-12-12, see HISTORY).

Store the capped original and crop rectangle; Re-crop opens the editor on it.

## Done (branch `feat/s30-images` in both repos, not merged)

- tahti-org: `media.ImageOriginal` (migration `20261202120000_image_originals`) links a stored, cropped `imageKey` to `originalKey` plus the crop in pixels of the stored original. `@tahti/images` `normalizeOriginal` turns the upload upright, caps it at 4096 px and strips EXIF; the crop is scaled to match.
- API: `POST /api/me/image-originals/prepare` (presigned PUT under `originals/<username>/`), `POST /api/me/image-originals` (`{ imageKey, originalKey, crop }`; the image must sit under one of the caller's own prefixes; reusing a kept `originalKey` skips processing), `GET /api/me/image-originals?imageUrl=` (presigned original + crop, caller's own rows only).
- ui: `ImageCropDialog` takes `initialCrop` and passes the crop rectangle to `onCrop`.
- web: `useImageCrop().cropImageArea` resolves the file and its crop. `CoverArtPickerDialog` keeps the original when its `upload` returns the stored `key`, and shows **Re-crop** when the current cover has a kept original. Release artwork (`uploadReleaseArtwork`) returns its key, so the Studio release cover keeps originals and re-crops.
- web, other fields (branch `feat/n50-recrop`): `imageSlot/useImageRecrop` (crop, re-crop, `keep(storedKey)`) and `RecropButton` are shared. Upload helpers return the stored key: collection cover, sound banner, avatar, profile backdrop, logo, channel member picture, generic user media. Re-crop shows in `CoverArtPickerDialog`, the playlist editor cover dialog, the `ImageSlotPreviewDialog` of `RoundImageUploadButton` / `BackdropUploadButton` / `ImageUploadField`, and `ProfileLogoSection`. `ImageEditDialog` (profile picture and backdrop) opens the kept original at its saved crop; with none, it keeps the stored image as the original on save.
- Post images: `uploadArtistPostImage` returns the stored key and `PostDialog` keeps the picked original and crop; edit shows **Re-crop** via `useImageRecrop` when a kept original exists (#2246). Tests in `posts.test.ts` / `PostDialog.test.tsx`.
- Worker `image-originals-cleanup` also drops the row of an image whose single-image field (avatar, backdrop, logo, channel backdrop, member picture, collection cover, release artwork, sound banner; keyed by `imageSlotOf`) now has a newer row, then deletes its original when nothing else points at it. Unlisted post images are cleaned when `IMAGE_ORIGINALS_MULTI_SLOT=apply` (default dry-run).
- API key prefixes: every field above stores under a prefix `ownsImageKey` already allows; no tahti-org change. Images whose owner is not the caller (another account's channel) get a 403 on keep, which the web ignores.

## Left

- [x] Post images Re-crop (`PostDialog` + `useImageRecrop`, #2246).
- [ ] Check on staging that the presigned original loads in the browser (bucket CORS for `originals/`), then that Re-crop restores the full image with the previous crop. Assert script: org `scripts/assert-minio-cors.sh` / `tahti-ops check minio-cors`.
