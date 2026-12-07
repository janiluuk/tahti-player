import { BlocksIcon, UploadIcon } from 'lucide-react';
import { useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, ButtonLink, Tooltip } from '@tahti-player/ui';

import { ImportWizard } from '../views/studio/upload/ImportWizard';
import { UploadTrackDialog } from './UploadTrackDialog';

type Props = {
  size?: 'sm' | 'default';
  /** Center actions (e.g. empty state). */
  align?: 'start' | 'center';
  onUploaded?: () => void;
  /** When set, Upload navigates here instead of opening the quick dialog. */
  uploadTo?: '/studio/upload';
};

/** Upload + Import — entry points for adding tracks to the Music archive.
 * "Import" opens the import wizard on its choose-a-service step. */
export function AddToMusicActions({
  size = 'sm',
  align = 'start',
  onUploaded,
  uploadTo,
}: Props) {
  const { t } = useTranslation(['web', 'studio']);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  return (
    <>
      <div
        className={`flex flex-wrap gap-2 ${align === 'center' ? 'justify-center' : ''}`}
      >
        {uploadTo ? (
          <ButtonLink
            to={uploadTo}
            size={size}
            aria-label={t('studio:addToMusicActions.upload')}
          >
            <UploadIcon size={16} aria-hidden className="mr-1.5" />
            {t('studio:addToMusicActions.upload')}
          </ButtonLink>
        ) : (
          <Tooltip content={t('batch51.quickUploadHint')} side="top">
            <Button
              size={size}
              onClick={() => setUploadOpen(true)}
              aria-label={t('studio:addToMusicActions.upload')}
            >
              <UploadIcon size={16} aria-hidden className="mr-1.5" />
              {t('studio:addToMusicActions.upload')}
            </Button>
          </Tooltip>
        )}
        <Button
          size={size}
          variant="secondary"
          onClick={() => setImportOpen(true)}
        >
          <BlocksIcon size={16} aria-hidden className="mr-1.5" />
          {t('studio:addToMusicActions.import')}
        </Button>
      </div>
      <ImportWizard
        start={importOpen ? 'pick' : null}
        onClose={() => {
          setImportOpen(false);
          onUploaded?.();
        }}
      />
      {uploadTo ? null : (
        <UploadTrackDialog
          isOpen={uploadOpen}
          onClose={() => setUploadOpen(false)}
          onUploaded={() => onUploaded?.()}
        />
      )}
    </>
  );
}
