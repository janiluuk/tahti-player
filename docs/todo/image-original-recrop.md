# Keep originals for re-cropping

**Status:** partial

Slice 14 of [next-40.md](next-40.md). Kind: build. Parent: [server-image-renditions.md](server-image-renditions.md).

Store the capped original and crop rectangle; Re-crop opens the editor on it.

## Done (branch `feat/s30-images` in both repos, not merged)

- tahti-org: `media.ImageOriginal` (migration `20261202120000_image_originals`) links a stored, cropped `imageKey` to `originalKey` plus the crop in pixels of the stored original. `@tahti/images` `normalizeOriginal` turns the upload upright, caps it at 4096 px and strips EXIF; the crop is scaled to match.
- API: `POST /api/me/image-originals/prepare` (presigned PUT under `originals/<username>/`), `POST /api/me/image-originals` (`{ imageKey, originalKey, crop }`; the image must sit under one of the caller's own prefixes; reusing a kept `originalKey` skips processing), `GET /api/me/image-originals?imageUrl=` (presigned original + crop, caller's own rows only).
- ui: `ImageCropDialog` takes `initialCrop` and passes the crop rectangle to `onCrop`.
- web: `useImageCrop().cropImageArea` resolves the file and its crop. `CoverArtPickerDialog` keeps the original when its `upload` returns the stored `key`, and shows **Re-crop** when the current cover has a kept original. Release artwork (`uploadReleaseArtwork`) returns its key, so the Studio release cover keeps originals and re-crops.

## Left

- [ ] Other Studio image fields: return the stored key from their upload helpers (collection cover, sound banner, profile picture / backdrop / logo, channel member picture, post images) and add Re-crop where they use their own dialog (`ImageUploadField`, `RoundImageUploadButton`, `ProfileBackdropDialog`, `BackdropUploadButton`).
- [ ] Clean up: delete the original and its row when no `ImageOriginal` row references it any more (image replaced or removed), e.g. in the `light-daily` worker.
- [ ] Check on staging that the presigned original loads in the browser (bucket CORS for `originals/`), then that Re-crop restores the full image with the previous crop.
