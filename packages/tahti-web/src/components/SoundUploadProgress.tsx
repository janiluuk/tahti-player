import { useTranslation } from '@tahti-player/i18n';
import { Button, Meter } from '@tahti-player/ui';

import {
  uploadPercent,
  type SoundUploadProgress as Progress,
} from '../hooks/useSoundUpload';

export function SoundUploadProgress({
  progress,
  sending,
  onCancel,
}: {
  progress: Progress | null;
  sending: boolean;
  onCancel: () => void;
}) {
  const { t } = useTranslation('web');
  const percent = uploadPercent(progress);

  return (
    <div className="flex flex-col gap-2" data-testid="sound-upload-progress">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span aria-live="polite" className="tabular-nums">
          {sending
            ? t('uploadProgress.sending', { percent })
            : t('uploadProgress.finishing')}
        </span>
        {sending ? (
          <Button variant="text" size="xs" onClick={onCancel}>
            {t('uploadProgress.cancel')}
          </Button>
        ) : null}
      </div>
      <Meter
        role="progressbar"
        aria-label={t('uploadProgress.label')}
        value={sending ? percent : 100}
      />
      {sending ? (
        <p className="text-foreground-secondary text-xs">
          {t('uploadProgress.keepOpen')}
        </p>
      ) : null}
    </div>
  );
}
