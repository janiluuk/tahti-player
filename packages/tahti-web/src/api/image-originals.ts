import type { ImageCropRect } from '@tahti-player/ui';

import { resolveImageUploadContentType } from '../lib/imageUploadContentType';
import { isForceMock } from './mode';
import { requestJson } from './request-json';

/** The full picked image behind a cropped upload (tahti-org
 * `/api/me/image-originals`). `crop` is in pixels of `originalUrl`. */
export type ImageOriginal = {
  originalKey: string;
  originalUrl: string;
  crop: ImageCropRect;
};

const mockOriginals = new Map<string, ImageOriginal>();

/** Mock mode only (Storybook): makes `imageUrl` report a kept original. */
export function setMockImageOriginal(
  imageUrl: string,
  original: ImageOriginal | null,
): void {
  if (original) {
    mockOriginals.set(imageUrl, original);
  } else {
    mockOriginals.delete(imageUrl);
  }
}

/** The kept original behind one of your images, or null when none was kept
 * (uploaded before originals were kept, pasted URL, someone else's). */
export async function fetchImageOriginal(
  imageUrl: string,
): Promise<ImageOriginal | null> {
  if (isForceMock()) {
    return mockOriginals.get(imageUrl) ?? null;
  }
  try {
    const { data } = await requestJson<ImageOriginal>(
      `/api/me/image-originals?imageUrl=${encodeURIComponent(imageUrl)}`,
    );
    return data;
  } catch {
    return null;
  }
}

/** Uploads the full picked image and links it to the stored, cropped
 * `imageKey`. `crop` is in pixels of `original`. */
export async function saveImageOriginal(
  imageKey: string,
  original: File,
  crop: ImageCropRect,
): Promise<ImageOriginal | null> {
  const contentType = resolveImageUploadContentType(original);
  if (isForceMock() || !contentType) {
    return null;
  }
  const { data: prep } = await requestJson<{
    originalKey: string;
    uploadUrl: string;
  }>('/api/me/image-originals/prepare', {
    method: 'POST',
    body: JSON.stringify({ contentType, size: original.size }),
  });
  const put = await fetch(prep.uploadUrl, {
    method: 'PUT',
    body: original,
    headers: { 'Content-Type': contentType },
  });
  if (!put.ok) {
    throw new Error(`Original upload failed (${put.status})`);
  }
  return linkImageOriginal(imageKey, prep.originalKey, crop);
}

/** Links a re-cropped `imageKey` to an original you already kept. `crop` is
 * in pixels of that stored original. */
export async function linkImageOriginal(
  imageKey: string,
  originalKey: string,
  crop: ImageCropRect,
): Promise<ImageOriginal | null> {
  if (isForceMock()) {
    return null;
  }
  const { data } = await requestJson<ImageOriginal>('/api/me/image-originals', {
    method: 'POST',
    body: JSON.stringify({ imageKey, originalKey, crop }),
  });
  return data;
}
