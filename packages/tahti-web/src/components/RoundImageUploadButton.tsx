import { ImageIcon, UploadCloudIcon } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';

import { i18n } from '@tahti-player/i18n';
import { Button, HiddenFileInput, MediaArtwork } from '@tahti-player/ui';

import { uploadUserMediaFile } from '../api/user-media';
import { cn } from '../lib/cn';
import type { ImageSlot } from '../lib/imageSlots';
import { IMAGE_UPLOAD_ACCEPT_ATTR } from '../lib/imageUploadContentType';
import { webT } from '../lib/webT';
import { CoverArtPickerDialog } from './CoverArtPickerDialog';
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
  /** Used for aria labels and the success toast. */
  label: string;
  /** Tailwind size classes for the circle — defaults to a compact form-field size. */
  sizeClassName?: string;
  className?: string;
  /** Overrides the default generic media upload — e.g. a track's own
   * banner-upload endpoint instead of the shared user-media bucket. */
  upload?: (file: File) => Promise<UploadResult>;
  /** Crop aspect and stored size; a round avatar unless set. */
  slot?: ImageSlot;
  /** File input `accept`; defaults to the user-media image types. */
  accept?: string;
  /** Opens the cover picker (upload, presets and the user's own artwork)
   * instead of the OS file picker or the preview. */
  gallery?: boolean;
  /** Saves an image picked from the gallery when it is not already stored
   * for this slot (the default passes it to `onChange`). */
  onPick?: (url: string) => Promise<boolean>;
  /** Extra content at the bottom of the gallery picker dialog; `close`
   * dismisses the dialog, e.g. after an image link is saved. */
  pickerExtra?: (close: () => void) => ReactNode;
};

/** A single round, clickable image slot — shows the uploaded image (or a
 * placeholder icon when none is set). An empty slot opens the OS file
 * picker directly on click (no intermediate "choose image" modal — one
 * click, not two, and no dialog-in-dialog conflict when used inside
 * another modal). A set slot opens a large preview instead, with hover
 * delete (X) and Change/Delete actions in the preview. */
export function RoundImageUploadButton({
  value,
  onChange,
  label,
  sizeClassName = 'h-16 w-16',
  className,
  upload = uploadUserMediaFile,
  accept = IMAGE_UPLOAD_ACCEPT_ATTR,
  slot = 'avatar',
  gallery = false,
  onPick,
  pickerExtra,
}: Props) {
  const [busy, setBusy] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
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
    try {
      const result = await upload(cropped.file);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      await cropped.keep(result.data.key);
      onChange(result.data.url);
      toast.success(webT()('uploadToasts30j.updated', { name: label }));
    } catch {
      toast.error(
        i18n.t('web:toasts.couldNotUploadLabel', {
          label: label.toLowerCase(),
        }),
      );
    } finally {
      setBusy(false);
    }
  };

  const handleFiles = async (files: File[]) => {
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
    <div className={cn('group relative inline-flex', className)}>
      <Button
        variant="text"
        size="flexible"
        onClick={() =>
          !busy &&
          (gallery
            ? setPickerOpen(true)
            : value
              ? chrome.openPreview()
              : inputRef.current?.click())
        }
        disabled={busy}
        aria-label={
          value && !gallery
            ? webT()('strings50n.previewLabel', { label: label.toLowerCase() })
            : webT()('strings50n.changeLabel', { label: label.toLowerCase() })
        }
        title={
          value && !gallery
            ? webT()('strings50n.previewLabel', { label: label.toLowerCase() })
            : webT()('strings50n.changeLabel', { label: label.toLowerCase() })
        }
        className={cn(
          'border-border bg-background-secondary hover:bg-background-secondary relative justify-center overflow-hidden rounded-full border-2 p-0',
          sizeClassName,
        )}
      >
        {value ? (
          <MediaArtwork src={value} imageReveal={false} />
        ) : (
          <ImageIcon
            size={20}
            aria-hidden
            className="text-foreground-secondary"
          />
        )}
      </Button>
      {value ? (
        <ImageSlotDeleteBadge label={label} onClick={chrome.requestDelete} />
      ) : (
        <div className="bg-background/80 text-foreground pointer-events-none absolute inset-0 flex items-center justify-center rounded-full opacity-0 transition-opacity group-hover:opacity-100">
          <UploadCloudIcon size={18} aria-hidden />
        </div>
      )}
      <HiddenFileInput
        ref={inputRef}
        accept={accept}
        disabled={busy}
        onFiles={(files) => void handleFiles(files)}
      />
      {gallery ? (
        <CoverArtPickerDialog
          isOpen={pickerOpen}
          onClose={() => setPickerOpen(false)}
          label={label}
          value={value}
          upload={upload}
          accept={accept}
          slot={slot}
          onSelect={(url, source) =>
            source === 'gallery' && onPick ? onPick(url) : onChange(url)
          }
          extra={pickerExtra?.(() => setPickerOpen(false))}
        />
      ) : null}
      {cropDialog}
      <ImageSlotPreviewDialog
        isOpen={chrome.previewOpen}
        onClose={chrome.closePreview}
        label={label}
        src={value}
        onChangeClick={() => {
          chrome.closePreview();
          inputRef.current?.click();
        }}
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
