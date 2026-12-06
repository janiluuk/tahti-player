import { useState } from 'react';
import { toast } from 'sonner';

import { i18n, useTranslation } from '@tahti-player/i18n';
import { Dialog, FilePicker } from '@tahti-player/ui';

import {
  removeProfileBackdrop,
  uploadProfileBackdrop,
} from '../../../api/profile-backdrop';
import { ConfirmDialog } from '../../../components/ConfirmDialog';
import { ImageEditDialog } from '../../../components/imageSlot/ImageEditDialog';
import { useImageCrop } from '../../../components/imageSlot/useImageCrop';
import {
  keepPickedOriginal,
  type RecropFile,
} from '../../../components/imageSlot/useImageRecrop';
import { IMAGE_UPLOAD_ACCEPT_ATTR } from '../../../lib/imageUploadContentType';

/** Edit, replace or remove the wide image behind the artist page header. A
 * backdrop that is set opens in the crop editor first (trash icon removes
 * it, upload icon picks a new one); with none, the upload widget opens. */
export function ProfileBackdropDialog({
  isOpen,
  onClose,
  backdropUrl,
  onChange,
}: {
  isOpen: boolean;
  onClose: () => void;
  backdropUrl: string | null;
  onChange: (url: string | null) => void;
}) {
  const { t } = useTranslation(['web', 'studio']);
  const [busy, setBusy] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const { cropImageArea, cropDialog } = useImageCrop();

  const close = () => {
    setUploadOpen(false);
    setConfirmRemove(false);
    onClose();
  };

  const save = async ({ file, keep }: RecropFile) => {
    setBusy(true);
    const result = await uploadProfileBackdrop(file);
    if (result.ok) {
      await keep(result.data.backdropKey);
    }
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    onChange(result.data.backdropUrl);
    toast.success(i18n.t('studio:toasts.backdropSaved'));
    close();
  };

  const upload = async (files: readonly File[]) => {
    const picked = files[0];
    if (!picked) {
      return;
    }
    const cropped = await cropImageArea(picked, 'banner');
    if (cropped) {
      await save({
        file: cropped.file,
        keep: keepPickedOriginal(picked, cropped.crop),
      });
    }
  };

  const remove = async () => {
    setBusy(true);
    const result = await removeProfileBackdrop();
    setBusy(false);
    setConfirmRemove(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setUploadOpen(false);
    onChange(null);
  };

  const showUpload = isOpen && (!backdropUrl || uploadOpen);

  return (
    <>
      {backdropUrl ? (
        <ImageEditDialog
          isOpen={isOpen && !uploadOpen}
          suspended={confirmRemove}
          url={backdropUrl}
          slot="banner"
          busy={busy}
          onSave={(file, keep) => void save({ file, keep })}
          onRemove={() => setConfirmRemove(true)}
          onReplace={() => setUploadOpen(true)}
          onClose={close}
          onUnavailable={() => setUploadOpen(true)}
        />
      ) : null}
      <ConfirmDialog
        destructive
        isOpen={isOpen && confirmRemove}
        title={t('studio:profileBackdropSection.removeBackdrop')}
        description={t('imageSlotPreviewDialog.thisCanTBeUndone')}
        confirmLabel={
          busy
            ? t('imageSlotPreviewDialogStates.removing')
            : t('imageSlotPreviewDialogStates.remove')
        }
        onCancel={() => setConfirmRemove(false)}
        onConfirm={() => void remove()}
      />
      <Dialog.Root
        isOpen={showUpload}
        onClose={() => !busy && close()}
        className="max-w-xl"
      >
        <Dialog.Title>
          {t('studio:profileBackdropSection.profileBackdrop')}
        </Dialog.Title>
        <Dialog.Description>
          {t('studio:profileBackdropSection.aWideImageBehindYour')}
        </Dialog.Description>
        <div className="mt-4 flex flex-col gap-3">
          <FilePicker
            labels={{
              title: backdropUrl
                ? t('studio:profileBackdropSectionStates.replaceBackdrop')
                : t('studio:profileBackdropSectionStates.addABackdrop'),
              description: t(
                'studio:profileBackdropSectionFields.jpegPngOrWebpWide',
              ),
              browse: busy
                ? t('studio:profileBackdropSectionStates.uploading')
                : t('studio:profileBackdropSectionStates.chooseImage'),
            }}
            accept={IMAGE_UPLOAD_ACCEPT_ATTR}
            disabled={busy}
            onFiles={(files) => void upload(Array.from(files))}
          />
          {cropDialog}
        </div>
        <Dialog.Actions>
          <Dialog.Close>{t('actions.cancel')}</Dialog.Close>
        </Dialog.Actions>
      </Dialog.Root>
    </>
  );
}
