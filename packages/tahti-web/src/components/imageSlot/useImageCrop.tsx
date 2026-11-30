import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { ImageCropDialog } from '@tahti-player/ui';

import {
  IMAGE_SLOTS,
  imageFileFromBlob,
  isCroppableImage,
  scaleImageFile,
  type ImageSlot,
  type ImageSlotPreset,
} from '../../lib/imageSlots';

type CropRequest = {
  file: File;
  slot: ImageSlot;
  resolve: (file: File | null) => void;
};

export type UseImageCrop = {
  /** Opens the crop step for `file` and resolves with the cropped, scaled
   * file, or `null` when the user cancels. Files the media API does not
   * store (GIF, SVG, HEIC) resolve unchanged. */
  cropImage: (file: File, slot: ImageSlot) => Promise<File | null>;
  /** For multi-file pickers: one file gets the crop step, several are only
   * scaled down. Resolves `[]` when the single crop is cancelled. */
  prepareImages: (files: readonly File[], slot: ImageSlot) => Promise<File[]>;
  /** Render once in the component that calls `cropImage`, inside the same
   * dialog when the picker sits in one. */
  cropDialog: ReactNode;
};

export function useImageCrop(): UseImageCrop {
  const { t } = useTranslation('web');
  const [request, setRequest] = useState<CropRequest | null>(null);
  const [open, setOpen] = useState(false);
  const requestRef = useRef<CropRequest | null>(null);

  const settle = useCallback((file: File | null) => {
    requestRef.current?.resolve(file);
    requestRef.current = null;
    setOpen(false);
  }, []);

  useEffect(() => () => requestRef.current?.resolve(null), []);

  const cropImage = useCallback((file: File, slot: ImageSlot) => {
    if (!isCroppableImage(file)) {
      return Promise.resolve(file);
    }
    requestRef.current?.resolve(null);
    return new Promise<File | null>((resolve) => {
      const next = { file, slot, resolve };
      requestRef.current = next;
      setRequest(next);
      setOpen(true);
    });
  }, []);

  const prepareImages = useCallback(
    async (files: readonly File[], slot: ImageSlot) => {
      const [single] = files;
      if (files.length === 1 && single) {
        const cropped = await cropImage(single, slot);
        return cropped ? [cropped] : [];
      }
      return Promise.all(files.map((file) => scaleImageFile(file, slot)));
    },
    [cropImage],
  );

  const preset: ImageSlotPreset = IMAGE_SLOTS[request?.slot ?? 'cover'];
  const source = request?.file ?? null;

  // Stays mounted and closes through `isOpen` so its exit animation runs.
  const cropDialog = (
    <span className="contents" onClick={(event) => event.stopPropagation()}>
      <ImageCropDialog
        isOpen={open && source !== null}
        file={source}
        aspect={preset.aspect}
        maxOutputSize={preset.maxEdge}
        shape={preset.shape ?? 'rect'}
        labels={{
          title: t('imageCropStringsBatch42.title'),
          description: t('imageCropStringsBatch42.description'),
          smallArea: t('imageCropStringsBatch42.smallArea'),
          reset: t('imageCropStringsBatch42.reset'),
          cancel: t('imageCropStringsBatch42.cancel'),
          confirm: t('imageCropStringsBatch42.confirm'),
        }}
        onCancel={() => settle(null)}
        onLoadError={() => settle(source)}
        onCrop={(blob) => settle(source && imageFileFromBlob(source, blob))}
      />
    </span>
  );

  return { cropImage, prepareImages, cropDialog };
}
