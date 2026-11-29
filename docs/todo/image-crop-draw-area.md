# Image crop: draw the crop area instead of a zoom slider

**Status:** open

Requested 2026-11-30. Applies to every upload that goes through `useImageCrop` → ui `ImageCropDialog` (`packages/ui/src/components/ImageCropDialog/`).

## Today

- The crop window is fixed at the dialog size. Zooming happens with a `Slider` (`MIN_ZOOM` 1 to `MAX_ZOOM` 3 in `cropMath.ts`) or with the +/- keys.
- Dragging moves the image under the window (`center`, `clampCenter`).
- `cropSize` / `sourceRect` turn zoom and center into the source rectangle that `encodeImageRegion` writes.

## Wanted

- [ ] Remove the zoom slider. The user draws the crop shape directly on the image: drag on an empty area to draw a new rectangle, and use corner/edge handles to resize it. The slot aspect stays locked (`1:1`, `3:1`, `16:9`); `source` is free-form, and the avatar mask stays round.
- [ ] Dragging inside the crop shape still moves the image under it (current pan behaviour).
- [ ] Smaller default crop area: start at roughly 60-70 % of the shown image instead of filling it, so there is room to grab handles.
- [ ] More zoom: raise the maximum (today 3×) so a small part of a large photo can be picked. A small crop shape on the full image already gives a high effective zoom. Keep wheel / pinch zoom for the image view, and +/- for keyboard users.
- [ ] Keyboard: arrows move the crop, Shift+arrows resize it, and Reset restores the default.
- [ ] Keep the output contract: same `sourceRect` → `encodeImageRegion`, never upscale past the slot's `maxOutputSize`. Warn when the picked area is smaller than the slot needs (the result will look soft).
- [ ] Tests: ui crop math for drawn rectangles and clamping, Storybook play (draw, resize, pan), and the existing `e2e/helpers/imageCrop.ts` journeys updated for the new controls.

Related: the re-crop action in [server-image-renditions.md](server-image-renditions.md) reopens this dialog on the stored original with the saved crop rectangle.
