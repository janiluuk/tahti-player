import { ImageIcon, UploadCloudIcon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import { Button, Dialog, FilePicker, MediaArtwork } from '@tahti-player/ui';

import { uploadUserMediaFile } from '../api/user-media';
import { cn } from '../lib/cn';
import type { ImageSlot } from '../lib/imageSlots';
import { IMAGE_UPLOAD_ACCEPT_ATTR } from '../lib/imageUploadContentType';
import { webT } from '../lib/webT';
import { ImageSlotDeleteBadge } from './imageSlot/ImageSlotDeleteBadge';
import { ImageSlotPreviewDialog } from './imageSlot/ImageSlotPreviewDialog';
import { useImageRecrop, type RecropFile } from './imageSlot/useImageRecrop';
import { useImageSlotChrome } from './imageSlot/useImageSlotChrome';

/** With `key` (the stored file's bucket key) the full picked image is kept
 * so it can be re-cropped later. */
type UploadResult =
  | { ok: true; data: { url: string; key?: string } }
  | { ok: false; error: string };

type Props = {
  value?: string | null;
  onChange: (url: string) => void;
  /** Used for aria labels, dialog copy, and the success toast. */
  label: string;
  className?: string;
  /** Overrides the default generic media upload. */
  upload?: (file: File) => Promise<UploadResult>;
  /** Renders as an absolutely-positioned full-bleed layer instead of the
   * default wide aspect-[3/1] banner box — for use as a background behind
   * other content in a `relative` parent. */
  fill?: boolean;
  /** Crop aspect and stored size; a 16:9 background unless set. */
  slot?: ImageSlot;
};

/** A wide, clickable backdrop slot — same click-to-upload-modal idiom as
 * RoundImageUploadButton, but a rectangular banner shape with a plain
 * placeholder when empty instead of a round avatar. */
export function BackdropUploadButton({
  value,
  onChange,
  label,
  className,
  upload = uploadUserMediaFile,
  fill = false,
  slot = 'wide',
}: Props) {
  const { t } = useTranslation('web');
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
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
    setBusy(true);
    const result = await upload(cropped.file);
    if (result.ok) {
      await cropped.keep(result.data.key);
    }
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    onChange(result.data.url);
    toast.success(webT()('uploadToasts30j.updated', { name: label }));
    setOpen(false);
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
    <>
      <div
        className={cn(
          'group overflow-hidden',
          fill
            ? 'absolute inset-0 size-full rounded-none'
            : 'relative aspect-[3/1] w-full rounded-xl',
          className,
        )}
      >
        <Button
          variant="plain"
          size="flexible"
          type="button"
          onClick={() => (value ? chrome.openPreview() : setOpen(true))}
          aria-label={
            value
              ? webT()('strings50n.previewLabel', {
                  label: label.toLowerCase(),
                })
              : webT()('strings50n.changeLabel', { label: label.toLowerCase() })
          }
          title={
            value
              ? webT()('strings50n.previewLabel', {
                  label: label.toLowerCase(),
                })
              : webT()('strings50n.changeLabel', { label: label.toLowerCase() })
          }
          className="border-border bg-background-secondary flex size-full items-center justify-center overflow-hidden rounded-none border whitespace-normal active:scale-100"
        >
          {value ? (
            <MediaArtwork src={value} alt="" size="fill" imageReveal={false} />
          ) : (
            <ImageIcon
              size={28}
              aria-hidden
              className="text-foreground-secondary"
            />
          )}
          {value ? null : (
            <div className="bg-background/80 text-foreground pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 transition-opacity group-hover:opacity-100">
              <UploadCloudIcon size={22} aria-hidden />
            </div>
          )}
        </Button>
        {value ? (
          <ImageSlotDeleteBadge label={label} onClick={chrome.requestDelete} />
        ) : null}
      </div>

      {/* A re-crop starts from the preview, with the upload dialog closed. */}
      {open ? null : cropDialog}
      <ImageSlotPreviewDialog
        isOpen={chrome.previewOpen}
        onClose={chrome.closePreview}
        label={label}
        src={value}
        onChangeClick={() => {
          chrome.closePreview();
          setOpen(true);
        }}
        onRecrop={original ? () => void startRecrop() : undefined}
        recropDisabled={busy || loading}
        confirmOpen={chrome.confirmOpen}
        clearing={chrome.clearing}
        onRequestDelete={chrome.requestDelete}
        onCancelDelete={chrome.cancelDelete}
        onConfirmDelete={chrome.confirmDelete}
      />

      <Dialog.Root
        isOpen={open}
        onClose={() => {
          if (!busy) {
            setOpen(false);
          }
        }}
        className="max-w-md"
      >
        <Dialog.Title>{label}</Dialog.Title>
        <Dialog.Description>
          {t('backdropUploadButtonText.wideJpegPngOrWebp')}
        </Dialog.Description>
        <div className="mt-4">
          <FilePicker
            labels={{
              title: label,
              description: t('backdropUploadButtonFields.wideJpegPngOrWebp'),
              browse: busy
                ? t('backdropUploadButtonStates.uploading')
                : t('backdropUploadButtonStates.chooseImage'),
            }}
            accept={IMAGE_UPLOAD_ACCEPT_ATTR}
            selectedFiles={[]}
            disabled={busy}
            onFiles={(files) => void handleFiles(Array.from(files))}
          />
        </div>
        {open ? cropDialog : null}
      </Dialog.Root>
    </>
  );
}
