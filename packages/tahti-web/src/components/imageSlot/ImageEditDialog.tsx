import { useEffect, useRef, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { ImageCropDialog } from '@tahti-player/ui';

import {
  IMAGE_SLOTS,
  imageFileFromBlob,
  imageFileFromUrl,
  type ImageSlot,
  type ImageSlotPreset,
} from '../../lib/imageSlots';

type Props = {
  isOpen: boolean;
  /** Hides the editor without dropping the loaded image, e.g. behind a
   * remove confirmation. */
  suspended?: boolean;
  /** The stored image to edit. */
  url: string;
  slot: ImageSlot;
  busy?: boolean;
  onSave: (file: File) => void;
  onRemove: () => void;
  onReplace: () => void;
  onClose: () => void;
  /** The stored image cannot be read for cropping; offer a new upload. */
  onUnavailable: () => void;
};

/** Opens a slot's current image in the crop editor first, with a trash icon
 * to remove it and an upload icon to pick a new one. */
export function ImageEditDialog({
  isOpen,
  suspended = false,
  url,
  slot,
  busy = false,
  onSave,
  onRemove,
  onReplace,
  onClose,
  onUnavailable,
}: Props) {
  const { t } = useTranslation('web');
  const [file, setFile] = useState<File | null>(null);
  const unavailable = useRef(onUnavailable);

  useEffect(() => {
    unavailable.current = onUnavailable;
  });

  useEffect(() => {
    if (!isOpen) {
      setFile(null);
      return;
    }
    let live = true;
    void imageFileFromUrl(url).then((next) => {
      if (!live) {
        return;
      }
      if (next) {
        setFile(next);
      } else {
        unavailable.current();
      }
    });
    return () => {
      live = false;
    };
  }, [isOpen, url]);

  const preset: ImageSlotPreset = IMAGE_SLOTS[slot];

  return (
    <span className="contents" onClick={(event) => event.stopPropagation()}>
      <ImageCropDialog
        isOpen={isOpen && !suspended && file !== null}
        file={file}
        aspect={preset.aspect}
        maxOutputSize={preset.maxEdge}
        shape={preset.shape ?? 'rect'}
        initialCoverage={1}
        busy={busy}
        labels={{
          title: t('imageCropStringsBatch42.title'),
          description: t('imageCropStringsBatch42.description'),
          smallArea: t('imageCropStringsBatch42.smallArea'),
          reset: t('imageCropStringsBatch42.reset'),
          remove: t('imageCropStringsBatch42.remove'),
          replace: t('imageCropStringsBatch42.replace'),
          cancel: t('imageCropStringsBatch42.cancel'),
          confirm: t('imageCropStringsBatch42.confirm'),
        }}
        onCancel={onClose}
        onLoadError={onUnavailable}
        onRemove={onRemove}
        onReplace={onReplace}
        onCrop={(blob) => file && onSave(imageFileFromBlob(file, blob))}
      />
    </span>
  );
}
