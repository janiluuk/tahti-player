import { CropIcon, UploadIcon } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import {
  Button,
  Dialog,
  HiddenFileInput,
  ImageThumbnailPicker,
  InlineLoader,
} from '@tahti-player/ui';

import { fetchArtworkPresets } from '../api/artwork-presets';
import {
  fetchImageOriginal,
  linkImageOriginal,
  saveImageOriginal,
  type ImageOriginal,
} from '../api/image-originals';
import { fetchUserMedia, uploadUserMediaFile } from '../api/user-media';
import { imageFileFromUrl, type ImageSlot } from '../lib/imageSlots';
import { IMAGE_UPLOAD_ACCEPT_ATTR } from '../lib/imageUploadContentType';
import { useImageCrop } from './imageSlot/useImageCrop';

/** `key` is the stored file's bucket key. With it, the full picked image is
 * kept so the cover can be re-cropped later. */
type UploadResult =
  | { ok: true; data: { url: string; key?: string } }
  | { ok: false; error: string };

export type CoverArtPickerDialogProps = {
  isOpen: boolean;
  onClose: () => void;
  label: string;
  value?: string | null;
  onSelect: (
    url: string,
    source: 'upload' | 'gallery',
  ) => Promise<boolean | void> | boolean | void;
  upload?: (file: File) => Promise<UploadResult>;
  accept?: string;
  /** Crop aspect and stored size for an uploaded image; a square cover
   * unless set. */
  slot?: ImageSlot;
  extra?: ReactNode;
};

type GalleryState = { status: 'loading' } | { status: 'ready'; urls: string[] };

async function loadGallery(): Promise<string[]> {
  const [presets, media] = await Promise.all([
    fetchArtworkPresets(),
    fetchUserMedia(),
  ]);
  const own = media.data
    .filter((file) => file.contentType.startsWith('image/'))
    .map((file) => file.url);
  return [...new Set([...own, ...presets.data.map((preset) => preset.url)])];
}

export function CoverArtPickerDialog({
  isOpen,
  onClose,
  label,
  value,
  onSelect,
  upload = uploadUserMediaFile,
  accept = IMAGE_UPLOAD_ACCEPT_ATTR,
  slot = 'cover',
  extra,
}: CoverArtPickerDialogProps) {
  const { t } = useTranslation('web');
  const [gallery, setGallery] = useState<GalleryState>({ status: 'loading' });
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { cropImageArea, cropDialog } = useImageCrop();
  const [original, setOriginal] = useState<ImageOriginal | null>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    let cancelled = false;
    setGallery({ status: 'loading' });
    void loadGallery().then((urls) => {
      if (!cancelled) {
        setGallery({ status: 'ready', urls });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  useEffect(() => {
    setOriginal(null);
    if (!isOpen || !value) {
      return;
    }
    let cancelled = false;
    void fetchImageOriginal(value).then((found) => {
      if (!cancelled) {
        setOriginal(found);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [isOpen, value]);

  const choose = async (url: string) => {
    setBusy(true);
    try {
      if ((await onSelect(url, 'gallery')) !== false) {
        toast.success(t('toasts.imageUpdated', { label }));
        onClose();
      }
    } finally {
      setBusy(false);
    }
  };

  const uploadCropped = async (
    file: File,
    keepOriginal: (key: string) => Promise<unknown>,
  ) => {
    setBusy(true);
    try {
      const result = await upload(file);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      const { key } = result.data;
      if (key) {
        // Re-cropping is a convenience; the new cover is saved either way.
        await keepOriginal(key).catch(() => undefined);
      }
      if ((await onSelect(result.data.url, 'upload')) !== false) {
        toast.success(t('toasts.imageUpdated', { label }));
        onClose();
      }
    } catch {
      toast.error(
        t('toasts.couldNotUploadLabel', { label: label.toLowerCase() }),
      );
    } finally {
      setBusy(false);
    }
  };

  const handleFiles = async (files: File[]) => {
    const picked = files[0];
    if (!picked) {
      return;
    }
    const cropped = await cropImageArea(picked, slot);
    if (!cropped) {
      return;
    }
    const { crop } = cropped;
    await uploadCropped(cropped.file, (key) =>
      crop ? saveImageOriginal(key, picked, crop) : Promise.resolve(),
    );
  };

  const recrop = async () => {
    if (!original) {
      return;
    }
    setBusy(true);
    const file = await imageFileFromUrl(original.originalUrl);
    setBusy(false);
    if (!file) {
      toast.error(t('coverArt.recropFailed'));
      return;
    }
    const cropped = await cropImageArea(file, slot, original.crop);
    if (!cropped) {
      return;
    }
    const { crop } = cropped;
    await uploadCropped(cropped.file, (key) =>
      crop
        ? linkImageOriginal(key, original.originalKey, crop)
        : Promise.resolve(),
    );
  };

  return (
    <Dialog.Root
      isOpen={isOpen}
      onClose={() => !busy && onClose()}
      className="max-w-xl"
    >
      <Dialog.Title>{label}</Dialog.Title>
      <div className="mt-3 flex flex-col gap-4" data-testid="cover-art-picker">
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
          >
            <UploadIcon size={16} aria-hidden />
            {busy ? t('coverArt.saving') : t('coverArt.uploadImage')}
          </Button>
          {original ? (
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => void recrop()}
              data-testid="cover-art-recrop"
            >
              <CropIcon size={16} aria-hidden />
              {t('coverArt.recrop')}
            </Button>
          ) : null}
        </div>
        <HiddenFileInput
          ref={inputRef}
          accept={accept}
          disabled={busy}
          onFiles={(files) => void handleFiles(files)}
        />
        {cropDialog}
        {gallery.status === 'loading' ? (
          <InlineLoader label={t('coverArt.loadingArtwork')} className="py-6" />
        ) : gallery.urls.length > 0 ? (
          <ImageThumbnailPicker
            className="max-h-[50vh] grid-cols-4 gap-2 overflow-y-auto p-0.5 sm:grid-cols-5 lg:grid-cols-5"
            items={gallery.urls.map((url, index) => ({
              id: url,
              imageUrl: url,
              ariaLabel: t('coverArt.useArtwork', { n: index + 1 }),
            }))}
            selected={value ?? null}
            onSelect={(url) => {
              if (!busy) {
                void choose(url);
              }
            }}
          />
        ) : null}
        {extra}
      </div>
      <Dialog.Actions>
        <Dialog.Close>{t('actions.cancel')}</Dialog.Close>
      </Dialog.Actions>
    </Dialog.Root>
  );
}
