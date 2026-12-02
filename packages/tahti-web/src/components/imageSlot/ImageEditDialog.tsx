import { useEffect, useRef, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { ImageCropDialog } from '@tahti-player/ui';

import {
  fetchImageOriginal,
  type ImageOriginal,
} from '../../api/image-originals';
import {
  IMAGE_SLOTS,
  imageFileFromBlob,
  imageFileFromUrl,
  type ImageSlot,
  type ImageSlotPreset,
} from '../../lib/imageSlots';
import {
  keepPickedOriginal,
  keepStoredOriginal,
  type RecropFile,
} from './useImageRecrop';

async function loadSource(
  url: string,
): Promise<{ file: File; original: ImageOriginal | null } | null> {
  const original = await fetchImageOriginal(url);
  const full = original ? await imageFileFromUrl(original.originalUrl) : null;
  if (original && full) {
    return { file: full, original };
  }
  const stored = await imageFileFromUrl(url);
  return stored ? { file: stored, original: null } : null;
}

type Props = {
  isOpen: boolean;
  /** Hides the editor without dropping the loaded image, e.g. behind a
   * remove confirmation. */
  suspended?: boolean;
  /** The stored image to edit. */
  url: string;
  slot: ImageSlot;
  busy?: boolean;
  /** `keep` links the stored upload to the full image it was cut from. */
  onSave: (file: File, keep: RecropFile['keep']) => void;
  onRemove: () => void;
  onReplace: () => void;
  onClose: () => void;
  /** The stored image cannot be read for cropping; offer a new upload. */
  onUnavailable: () => void;
};

/** Opens a slot's current image in the crop editor first, with a trash icon
 * to remove it and an upload icon to pick a new one. When the full original
 * behind the image was kept, the editor opens on it at the saved crop. */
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
  const [source, setSource] = useState<{
    file: File;
    original: ImageOriginal | null;
  } | null>(null);
  const unavailable = useRef(onUnavailable);

  useEffect(() => {
    unavailable.current = onUnavailable;
  });

  useEffect(() => {
    if (!isOpen) {
      setSource(null);
      return;
    }
    let live = true;
    void loadSource(url).then((next) => {
      if (!live) {
        return;
      }
      if (next) {
        setSource(next);
      } else {
        unavailable.current();
      }
    });
    return () => {
      live = false;
    };
  }, [isOpen, url]);

  const preset: ImageSlotPreset = IMAGE_SLOTS[slot];
  const file = source?.file ?? null;
  const original = source?.original ?? null;

  return (
    <span className="contents" onClick={(event) => event.stopPropagation()}>
      <ImageCropDialog
        isOpen={isOpen && !suspended && file !== null}
        file={file}
        aspect={preset.aspect}
        maxOutputSize={preset.maxEdge}
        shape={preset.shape ?? 'rect'}
        initialCoverage={1}
        initialCrop={original?.crop}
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
        onCrop={(blob, crop) =>
          file &&
          onSave(
            imageFileFromBlob(file, blob),
            original
              ? keepStoredOriginal(original, crop)
              : keepPickedOriginal(file, crop),
          )
        }
      />
    </span>
  );
}
