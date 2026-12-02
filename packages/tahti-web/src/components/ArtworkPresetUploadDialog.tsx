import { UploadIcon } from 'lucide-react';
import { useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, Dialog, FilePicker, InlineError } from '@tahti-player/ui';

import { uploadUserMediaFile } from '../api/user-media';
import { useImageCrop } from './imageSlot/useImageCrop';

type Props = {
  isOpen: boolean;
  onClose: () => void;
  onUploaded: (url: string) => void;
};

export function ArtworkPresetUploadDialog({
  isOpen,
  onClose,
  onUploaded,
}: Props) {
  const { t } = useTranslation(['web', 'admin']);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { cropImage, cropDialog } = useImageCrop();

  const handleClose = () => {
    setFile(null);
    setBusy(false);
    setError(null);
    onClose();
  };

  const submit = async () => {
    if (!file) {
      return;
    }
    setBusy(true);
    setError(null);
    const result = await uploadUserMediaFile(file);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onUploaded(result.data.url);
    handleClose();
  };

  return (
    <Dialog.Root isOpen={isOpen} onClose={handleClose}>
      <Dialog.Title>
        <span className="inline-flex items-center gap-2">
          <UploadIcon size={18} aria-hidden />
          {t('admin:artworkPresetUploadDialog.addArtwork')}
        </span>
      </Dialog.Title>
      <Dialog.Description>
        {t('admin:artworkPresetUploadDialog.uploadASquareJpgPng')}
      </Dialog.Description>
      <div className="mt-4">
        <FilePicker
          labels={{
            title: t('admin:artworkPresetUploadDialogFields.image'),
            description: t(
              'admin:artworkPresetUploadDialogFields.jpgPngWebpOrGif',
            ),
            browse: file
              ? t('admin:artworkPresetUploadDialogStates.chooseAnotherImage')
              : t('admin:artworkPresetUploadDialogStates.chooseImage'),
          }}
          accept="image/jpeg,image/png,image/webp,image/gif"
          selectedFiles={file ? [file] : []}
          disabled={busy}
          onFiles={(files) => {
            const [picked] = files;
            if (picked) {
              void cropImage(picked, 'cover').then((cropped) => {
                if (cropped) {
                  setFile(cropped);
                }
              });
            }
          }}
        />
        {cropDialog}
        {error && <InlineError className="mt-2">{error}</InlineError>}
      </div>
      <Dialog.Actions>
        <Dialog.Close>{t('actions.cancel')}</Dialog.Close>
        <Button onClick={() => void submit()} disabled={busy || !file}>
          <UploadIcon size={16} aria-hidden className="mr-1.5" />
          {busy
            ? t('admin:artworkPresetUploadDialogStates.uploading')
            : t('admin:artworkPresetUploadDialogStates.upload')}
        </Button>
      </Dialog.Actions>
    </Dialog.Root>
  );
}
