import {
  encodeImageRegion,
  fitWithin,
  type ImageCropShape,
} from '@tahti-player/ui';

import { resolveImageUploadContentType } from './imageUploadContentType';

export type ImageSlotPreset = {
  /** Width / height of the crop, matching how the slot displays the image;
   * `source` keeps the picked image's proportions. */
  aspect: number | 'source';
  /** Longest stored edge in pixels. */
  maxEdge: number;
  shape?: ImageCropShape;
};

/** Crop aspect and stored size for every kind of uploaded image. */
export const IMAGE_SLOTS = {
  /** Track, release, playlist, collection, show, episode and artwork covers. */
  cover: { aspect: 1, maxEdge: 1400 },
  /** Profile pictures and member photos, shown in a circle. */
  avatar: { aspect: 1, maxEdge: 800, shape: 'round' },
  /** Square icons and tiles: add-on covers, venue images, station covers. */
  icon: { aspect: 1, maxEdge: 800 },
  /** Logos and wordmarks, which come in any proportion. */
  logo: { aspect: 'source', maxEdge: 1200 },
  /** 3:1 banners: events, profile backdrops. */
  banner: { aspect: 3, maxEdge: 2400 },
  /** 16:9 full-bleed backgrounds, overlays, news and story images. */
  wide: { aspect: 16 / 9, maxEdge: 2400 },
  /** Gallery, press and post photos, which keep their own proportions. */
  photo: { aspect: 'source', maxEdge: 2400 },
} as const satisfies Record<string, ImageSlotPreset>;

export type ImageSlot = keyof typeof IMAGE_SLOTS;

/** Only the types the media API stores are re-encoded; GIF, SVG and HEIC
 * pass through untouched so the upload's own type error explains them. */
export function isCroppableImage(file: File): boolean {
  return resolveImageUploadContentType(file) !== null;
}

const EXTENSIONS: Record<string, string> = {
  'image/webp': 'webp',
  'image/png': 'png',
  'image/jpeg': 'jpg',
};

export function imageFileFromBlob(source: File, blob: Blob): File {
  const type = blob.type || 'image/jpeg';
  const base = source.name.replace(/\.[^.]+$/, '') || 'image';
  return new File([blob], `${base}.${EXTENSIONS[type] ?? 'jpg'}`, {
    type,
  });
}

/** Downloads a stored image so it can be cropped again. Resolves `null` when
 * the file cannot be read (no CORS, offline) or is a type the crop step skips. */
export async function imageFileFromUrl(url: string): Promise<File | null> {
  try {
    const response = await fetch(url, { credentials: 'omit' });
    if (!response.ok) {
      return null;
    }
    const blob = await response.blob();
    const name =
      decodeURIComponent(
        new URL(url, window.location.href).pathname.split('/').pop() ?? '',
      ) || 'image';
    const file = new File([blob], name, { type: blob.type });
    return isCroppableImage(file) ? file : null;
  } catch {
    return null;
  }
}

/** Bytes under which an image already inside the slot's size is kept as is. */
export const KEEP_ORIGINAL_MAX_BYTES = 1_500_000;

/** Scales an image down to the slot's longest-edge cap without cropping,
 * for uploads that skip the crop step (multi-file galleries). */
export async function scaleImageFile(
  file: File,
  slot: ImageSlot,
): Promise<File> {
  if (!isCroppableImage(file) || typeof createImageBitmap !== 'function') {
    return file;
  }
  const { maxEdge } = IMAGE_SLOTS[slot];
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return file;
  }
  try {
    const source = { width: bitmap.width, height: bitmap.height };
    const output = fitWithin(source, { width: maxEdge, height: maxEdge });
    if (output.width === source.width && file.size <= KEEP_ORIGINAL_MAX_BYTES) {
      return file;
    }
    const blob = await encodeImageRegion(
      bitmap,
      { x: 0, y: 0, ...source },
      output,
      file.type,
    );
    return blob ? imageFileFromBlob(file, blob) : file;
  } finally {
    bitmap.close();
  }
}
