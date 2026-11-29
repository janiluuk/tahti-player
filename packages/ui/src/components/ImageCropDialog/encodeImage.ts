import type { Rect, Size } from './cropMath';

export const IMAGE_OUTPUT_QUALITY = 0.85;

export type EncodedImageType = 'image/webp' | 'image/png' | 'image/jpeg';

/**
 * Type used when the browser cannot encode WebP (it hands back a PNG
 * instead): PNG for sources that may carry transparency, JPEG otherwise.
 */
export const fallbackImageType = (sourceType: string): EncodedImageType =>
  sourceType === 'image/png' || sourceType === 'image/webp'
    ? 'image/png'
    : 'image/jpeg';

const canvasToBlob = (canvas: HTMLCanvasElement, type: EncodedImageType) =>
  new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, type, IMAGE_OUTPUT_QUALITY),
  );

/** Draws `rect` of `source` into an `output`-sized canvas and encodes it as
 * WebP, falling back to `fallbackImageType(sourceType)`. */
export const encodeImageRegion = async (
  source: CanvasImageSource,
  rect: Rect,
  output: Size,
  sourceType: string,
): Promise<Blob | null> => {
  const canvas = document.createElement('canvas');
  canvas.width = output.width;
  canvas.height = output.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return null;
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(
    source,
    rect.x,
    rect.y,
    rect.width,
    rect.height,
    0,
    0,
    output.width,
    output.height,
  );
  const webp = await canvasToBlob(canvas, 'image/webp');
  if (webp?.type === 'image/webp') {
    return webp;
  }
  return canvasToBlob(canvas, fallbackImageType(sourceType));
};
