import { act, fireEvent, screen } from '@testing-library/react';

import type { ImageCropDialogProps } from '@tahti-player/ui';

/** Stand-in for the ui `ImageCropDialog` (jsdom cannot decode or draw
 * images): "Crop it" hands back a small WebP, "Drop it" cancels. Install
 * with `vi.mock('@tahti-player/ui', ...)` spreading the real module. */
export function MockImageCropDialog({
  isOpen,
  file,
  aspect,
  maxOutputSize,
  shape,
  initialCrop,
  labels,
  onRemove,
  onReplace,
  onCrop,
  onCancel,
}: ImageCropDialogProps) {
  if (!isOpen) {
    return null;
  }
  return (
    <div
      data-testid="crop-dialog"
      data-file={file?.name}
      data-aspect={aspect}
      data-size={maxOutputSize}
      data-shape={shape}
      data-initial-crop={initialCrop ? JSON.stringify(initialCrop) : undefined}
    >
      <button
        type="button"
        onClick={() =>
          onCrop(new Blob(['webp'], { type: 'image/webp' }), {
            x: 10,
            y: 20,
            width: 300,
            height: 300,
          })
        }
      >
        Crop it
      </button>
      <button type="button" onClick={onCancel}>
        Drop it
      </button>
      {onRemove ? (
        <button type="button" aria-label={labels.remove} onClick={onRemove} />
      ) : null}
      {onReplace ? (
        <button type="button" aria-label={labels.replace} onClick={onReplace} />
      ) : null}
    </div>
  );
}

export async function confirmImageCrop() {
  const button = await screen.findByRole('button', { name: 'Crop it' });
  await act(async () => {
    fireEvent.click(button);
  });
}
