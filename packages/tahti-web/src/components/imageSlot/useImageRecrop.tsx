import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import type { ImageCropRect } from '@tahti-player/ui';

import {
  fetchImageOriginal,
  linkImageOriginal,
  saveImageOriginal,
  type ImageOriginal,
} from '../../api/image-originals';
import { imageFileFromUrl, type ImageSlot } from '../../lib/imageSlots';
import { useImageCrop } from './useImageCrop';

/** A cropped file ready to upload. After the upload, `keep` links the
 * stored file to the full image it was cut from so it can be re-cropped
 * later. `keep` never throws: re-cropping is a convenience and the new
 * image is saved either way. */
export type RecropFile = {
  file: File;
  keep: (storedKey: string | null | undefined) => Promise<void>;
};

const noKeep = async () => undefined;

/** `keep` for a file cropped from `picked`, a file the user just chose. */
export function keepPickedOriginal(
  picked: File,
  crop: ImageCropRect | null,
): RecropFile['keep'] {
  if (!crop) {
    return noKeep;
  }
  return async (key) => {
    if (key) {
      await saveImageOriginal(key, picked, crop).catch(() => undefined);
    }
  };
}

/** `keep` for a file re-cropped from an original that is already stored. */
export function keepStoredOriginal(
  original: ImageOriginal,
  crop: ImageCropRect | null,
): RecropFile['keep'] {
  if (!crop) {
    return noKeep;
  }
  return async (key) => {
    if (key) {
      await linkImageOriginal(key, original.originalKey, crop).catch(
        () => undefined,
      );
    }
  };
}

/** The kept original behind `imageUrl`, looked up while `enabled`. */
export function useImageOriginal(
  imageUrl: string | null | undefined,
  enabled: boolean,
): ImageOriginal | null {
  const [original, setOriginal] = useState<ImageOriginal | null>(null);

  useEffect(() => {
    setOriginal(null);
    if (!enabled || !imageUrl) {
      return;
    }
    let cancelled = false;
    void fetchImageOriginal(imageUrl).then((found) => {
      if (!cancelled) {
        setOriginal(found);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [enabled, imageUrl]);

  return original;
}

export type UseImageRecrop = {
  /** The kept original behind the current image; show Re-crop when set. */
  original: ImageOriginal | null;
  /** True while the original downloads for a re-crop. */
  loading: boolean;
  /** Crops a newly picked file; null when cancelled. */
  crop: (picked: File) => Promise<RecropFile | null>;
  /** Opens the kept original on its saved crop; null when cancelled or the
   * original cannot be loaded (with an error toast). */
  recrop: () => Promise<RecropFile | null>;
  /** Render once, inside the dialog that hosts the picker when it has one. */
  cropDialog: ReactNode;
};

/** Crop and re-crop for one image field. `imageUrl` is the field's current
 * image; its original is looked up while `enabled`. */
export function useImageRecrop({
  imageUrl,
  enabled,
  slot,
}: {
  imageUrl: string | null | undefined;
  enabled: boolean;
  slot: ImageSlot;
}): UseImageRecrop {
  const { t } = useTranslation('web');
  const { cropImageArea, cropDialog } = useImageCrop();
  const original = useImageOriginal(imageUrl, enabled);
  const [loading, setLoading] = useState(false);

  const crop = useCallback(
    async (picked: File) => {
      const cropped = await cropImageArea(picked, slot);
      return cropped
        ? { file: cropped.file, keep: keepPickedOriginal(picked, cropped.crop) }
        : null;
    },
    [cropImageArea, slot],
  );

  const recrop = useCallback(async () => {
    if (!original) {
      return null;
    }
    setLoading(true);
    const file = await imageFileFromUrl(original.originalUrl);
    setLoading(false);
    if (!file) {
      toast.error(t('coverArt.recropFailed'));
      return null;
    }
    const cropped = await cropImageArea(file, slot, original.crop);
    return cropped
      ? {
          file: cropped.file,
          keep: keepStoredOriginal(original, cropped.crop),
        }
      : null;
  }, [cropImageArea, original, slot, t]);

  return { original, loading, crop, recrop, cropDialog };
}
