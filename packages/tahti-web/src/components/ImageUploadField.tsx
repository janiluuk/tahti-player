import { useState } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import {
  Button,
  FilePicker,
  InlineError,
  MediaArtwork,
  Tooltip,
} from '@tahti-player/ui';

import { uploadUserMediaFile } from '../api/user-media';
import type { ImageSlot } from '../lib/imageSlots';
import { IMAGE_UPLOAD_ACCEPT_ATTR } from '../lib/imageUploadContentType';
import { webT } from '../lib/webT';
import { ImageSlotDeleteBadge } from './imageSlot/ImageSlotDeleteBadge';
import { ImageSlotPreviewDialog } from './imageSlot/ImageSlotPreviewDialog';
import { useImageRecrop, type RecropFile } from './imageSlot/useImageRecrop';
import { useImageSlotChrome } from './imageSlot/useImageSlotChrome';

type Props = {
  label: string;
  description: string;
  value: string;
  onChange: (value: string) => void;
  /** Crop aspect and stored size, matching where the image is shown. */
  slot: ImageSlot;
  className?: string;
};

export function ImageUploadField({
  label,
  description,
  value,
  onChange,
  slot,
  className,
}: Props) {
  const { t } = useTranslation('web');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const chrome = useImageSlotChrome({ onClear: () => onChange('') });
  const { original, loading, crop, recrop, cropDialog } = useImageRecrop({
    imageUrl: value,
    enabled: chrome.previewOpen,
    slot,
  });

  const uploadCropped = async (cropped: RecropFile | null) => {
    if (!cropped) {
      return;
    }
    setFile(cropped.file);
    setError(null);
    setBusy(true);
    const result = await uploadUserMediaFile(cropped.file);
    if (result.ok) {
      await cropped.keep(result.data.key);
    }
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      toast.error(result.error);
      return;
    }
    onChange(result.data.url);
    toast.success(t('toasts.imageUpdated', { label }));
  };

  const handleFiles = async (files: readonly File[]) => {
    const picked = files[0];
    if (picked) {
      await uploadCropped(await crop(picked));
    }
  };

  const startRecrop = async () => {
    chrome.closePreview();
    await uploadCropped(await recrop());
  };

  return (
    <div className={className}>
      <FilePicker
        labels={{
          title: label,
          description,
          browse: file
            ? t('imageUploadFieldStates.chooseAnotherImage')
            : t('imageUploadFieldStates.chooseImage'),
        }}
        accept={IMAGE_UPLOAD_ACCEPT_ATTR}
        selectedFiles={file ? [file] : []}
        disabled={busy}
        onFiles={handleFiles}
      />
      {value ? (
        <div className="group relative mt-2 inline-block">
          <Tooltip
            content={t('tooltips.previewNamed', { name: label })}
            side="top"
            wrapperClassName="inline-flex"
          >
            <Button
              variant="plain"
              size="flexible"
              type="button"
              onClick={chrome.openPreview}
              aria-label={t('tooltips.previewNamed', { name: label })}
              className="block rounded-none whitespace-normal active:scale-100"
            >
              <MediaArtwork
                src={value}
                alt={webT()('imageAlts30j.preview', { name: label })}
                imageReveal={false}
                className="relative h-20 w-20 rounded-md"
              />
            </Button>
          </Tooltip>
          <ImageSlotDeleteBadge label={label} onClick={chrome.requestDelete} />
        </div>
      ) : null}
      {error ? (
        <InlineError textSize="xs" className="mt-1">
          {error}
        </InlineError>
      ) : null}
      {cropDialog}
      <ImageSlotPreviewDialog
        isOpen={chrome.previewOpen}
        onClose={chrome.closePreview}
        label={label}
        src={value}
        onChangeClick={chrome.closePreview}
        onRecrop={original ? () => void startRecrop() : undefined}
        recropDisabled={busy || loading}
        confirmOpen={chrome.confirmOpen}
        clearing={chrome.clearing}
        onRequestDelete={chrome.requestDelete}
        onCancelDelete={chrome.cancelDelete}
        onConfirmDelete={chrome.confirmDelete}
      />
    </div>
  );
}
