import { Trash2Icon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import {
  Button,
  FilePicker,
  InlineError,
  Loader,
  MediaArtwork,
} from '@tahti-player/ui';

import { uploadUserMediaFile } from '../../api/user-media';
import { IMAGE_UPLOAD_ACCEPT_ATTR } from '../../lib/imageUploadContentType';
import { useImageCrop } from '../imageSlot/useImageCrop';

/** Event banner: pick an image, crop it to a wide 3:1 banner, upload it to
 * the viewer's media and hand back its URL. */
export function EventBannerField({
  value,
  onChange,
  seed,
}: {
  value: string;
  onChange: (url: string) => void;
  seed: string;
}) {
  const { t } = useTranslation('web');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { cropImage, cropDialog } = useImageCrop();

  const upload = async (source: File) => {
    setError(null);
    const file = await cropImage(source, 'banner');
    if (!file) {
      return;
    }
    setUploading(true);
    const result = await uploadUserMediaFile(file);
    setUploading(false);
    if (!result.ok) {
      setError(result.error);
      toast.error(result.error);
      return;
    }
    onChange(result.data.url);
  };

  return (
    <div className="flex flex-col gap-2" data-testid="event-banner-field">
      <FilePicker
        labels={{
          title: t('eventForm.bannerTitle'),
          description: t('eventForm.bannerDescription'),
          browse: value
            ? t('eventForm.bannerReplace')
            : t('eventForm.bannerChoose'),
        }}
        accept={IMAGE_UPLOAD_ACCEPT_ATTR}
        disabled={uploading}
        onFiles={(files) => {
          const [file] = files;
          if (file) {
            void upload(file);
          }
        }}
      />
      {uploading ? (
        <p
          role="status"
          className="text-foreground-secondary flex items-center gap-2 text-xs"
        >
          <Loader size="sm" shape="circle" />
          {t('eventForm.bannerUploading')}
        </p>
      ) : null}
      {value ? (
        <div className="flex flex-col items-start gap-2">
          <div className="relative aspect-[3/1] w-full overflow-hidden rounded-lg">
            <MediaArtwork
              src={value}
              alt={t('eventForm.bannerPreview')}
              seed={seed}
              imageReveal={false}
            />
          </div>
          <Button
            size="sm"
            variant="secondary"
            type="button"
            onClick={() => onChange('')}
          >
            <Trash2Icon size={14} aria-hidden className="mr-1.5" />
            {t('eventForm.bannerRemove')}
          </Button>
        </div>
      ) : null}
      {error ? <InlineError textSize="xs">{error}</InlineError> : null}
      {cropDialog}
    </div>
  );
}
