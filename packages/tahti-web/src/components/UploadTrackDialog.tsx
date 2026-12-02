import { useNavigate } from '@tanstack/react-router';
import { UploadIcon } from 'lucide-react';
import { useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  Button,
  ButtonLink,
  Dialog,
  FilePicker,
  InlineError,
  Input,
} from '@tahti-player/ui';

import { useSoundUpload } from '../hooks/useSoundUpload';
import { UPLOAD_AUDIO_ACCEPT } from '../lib/uploadAudioFormats';
import { SoundUploadLeaveGuard } from './SoundUploadLeaveGuard';
import { SoundUploadProgress } from './SoundUploadProgress';
import { UploadVisibilityControl } from './UploadVisibilityControl';

type Props = {
  isOpen: boolean;
  onClose: () => void;
  onUploaded?: (itemId: string) => void;
};

export function UploadTrackDialog({ isOpen, onClose, onUploaded }: Props) {
  const { t } = useTranslation('web');
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [isPublic, setIsPublic] = useState(true);
  const upload = useSoundUpload();
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setTitle('');
    setFile(null);
    setIsPublic(true);
    setError(null);
  };

  const handleClose = () => {
    upload.cancel();
    reset();
    onClose();
  };

  const submit = async () => {
    if (!file) {
      setError(t('library.chooseAudioFile'));
      return;
    }
    setError(null);
    const result = await upload.start({
      file,
      title: title.trim() || undefined,
      isPublic,
    });
    if (!result.ok) {
      if (!result.cancelled) {
        setError(result.error);
      }
      return;
    }
    onUploaded?.(result.itemId);
    reset();
    onClose();
    void navigate({
      to: '/studio/sounds/$id',
      params: { id: result.itemId },
      search: { uploaded: true },
    });
  };

  return (
    <>
      <Dialog.Root isOpen={isOpen} onClose={handleClose}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <Dialog.Title>
            <span className="inline-flex items-center gap-2">
              <UploadIcon size={18} aria-hidden />
              {t('library.uploadTrackDialogTitle')}
            </span>
          </Dialog.Title>
          <Dialog.Description>
            {t('library.uploadTrackDialogDescription')}
          </Dialog.Description>
          <div className="mt-4 flex flex-col gap-3">
            <Input
              label={t('library.collectionTitle')}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('library.titleOptionalPlaceholder')}
              autoFocus
            />
            <FilePicker
              labels={{
                title: t('library.audioFile'),
                description: t('library.audioFormatsLabel'),
                browse: file
                  ? t('library.chooseAnotherFile')
                  : t('library.chooseAudio'),
              }}
              accept={UPLOAD_AUDIO_ACCEPT}
              selectedFiles={file ? [file] : []}
              onFiles={(files) => setFile(files[0] ?? null)}
            />
            <UploadVisibilityControl
              isPublic={isPublic}
              onChange={setIsPublic}
            />
            {error && <InlineError>{error}</InlineError>}
            {upload.busy ? (
              <SoundUploadProgress
                progress={upload.progress}
                sending={upload.sending}
                onCancel={upload.cancel}
              />
            ) : null}
          </div>
          <Dialog.Actions>
            <ButtonLink
              to="/studio/upload"
              variant="text"
              size="sm"
              className="mr-auto"
              onClick={handleClose}
            >
              {t('library.openFullUploadPage')}
            </ButtonLink>
            <Dialog.Close>{t('actions.cancel')}</Dialog.Close>
            <Button type="submit" disabled={upload.busy || !file}>
              <UploadIcon size={16} aria-hidden className="mr-1.5" />
              {upload.busy ? t('library.uploading') : t('actions.upload')}
            </Button>
          </Dialog.Actions>
        </form>
      </Dialog.Root>
      <SoundUploadLeaveGuard isSending={upload.isSending} />
    </>
  );
}
