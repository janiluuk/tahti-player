# Keep originals for re-cropping

**Status:** open

Slice 14 of [next-40.md](next-40.md). Kind: build. Parent: [server-image-renditions.md](server-image-renditions.md).

Store the capped original and crop rectangle; Re-crop opens the editor on it.

## Scope

- [ ] Needs `../tahti-org`: `originalKey` and crop metadata on the media record (original capped at 4096 px, EXIF stripped).
- [ ] Studio image fields get a Re-crop action that opens `ImageCropDialog` on the original with the saved crop.
- [ ] Today only the cropped, scaled file is stored, so a later edit crops an already cropped image.

## Done when

Re-crop restores the full image with the previous crop selected.
