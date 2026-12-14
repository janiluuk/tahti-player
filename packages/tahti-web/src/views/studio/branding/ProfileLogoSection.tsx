import { useState } from 'react';
import { toast } from 'sonner';

import { i18n, useTranslation, type TFunction } from '@tahti-player/i18n';
import {
  Button,
  FilePicker,
  ImageReveal,
  SegmentedControl,
} from '@tahti-player/ui';

import {
  removeProfileLogo,
  setProfileLogoPlacement,
  uploadProfileLogo,
} from '../../../api/profile-logo';
import type { LogoPlacement } from '../../../api/studio-extras/profile';
import { RecropButton } from '../../../components/imageSlot/RecropButton';
import {
  useImageRecrop,
  type RecropFile,
} from '../../../components/imageSlot/useImageRecrop';
import { StudioPanel } from '../../../components/StudioPanel';

function placements(t: TFunction<['web', 'studio']>) {
  return [
    { id: 'AVATAR', label: t('studio:profileLogoSectionMore.onAvatar') },
    { id: 'COVER', label: t('studio:profileLogoSectionMore.onCover') },
    { id: 'BOTH', label: t('studio:profileLogoSectionMore.both') },
  ] as const;
}

export function ProfileLogoSection({
  logoUrl,
  logoPlacement,
  onChange,
}: {
  logoUrl: string | null;
  logoPlacement: LogoPlacement | null;
  onChange: (next: {
    logoUrl: string | null;
    logoPlacement: LogoPlacement | null;
  }) => void;
}) {
  const { t } = useTranslation(['web', 'studio', 'channel']);
  const [busy, setBusy] = useState(false);
  const { original, loading, crop, recrop, cropDialog } = useImageRecrop({
    imageUrl: logoUrl,
    enabled: true,
    slot: 'logo',
  });

  const uploadCropped = async (cropped: RecropFile | null) => {
    if (!cropped) {
      return;
    }
    setBusy(true);
    const result = await uploadProfileLogo(cropped.file);
    if (result.ok) {
      await cropped.keep(result.data.logoKey);
    }
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    onChange({
      logoUrl: result.data.logoUrl,
      logoPlacement: logoPlacement ?? 'AVATAR',
    });
    toast.success(i18n.t('studio:toasts.logoSaved'));
  };

  const upload = async (files: readonly File[]) => {
    const picked = files[0];
    if (picked) {
      await uploadCropped(await crop(picked));
    }
  };

  const place = async (next: LogoPlacement) => {
    setBusy(true);
    const result = await setProfileLogoPlacement(next);
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    onChange({ logoUrl, logoPlacement: next });
  };

  const remove = async () => {
    setBusy(true);
    const result = await removeProfileLogo();
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    onChange({ logoUrl: null, logoPlacement });
  };

  return (
    <StudioPanel
      title={t('studio:profileLogoSection.logo')}
      help={t('studio:profileLogoSection.aTransparentLogoDrawnOver')}
    >
      <div className="flex flex-col gap-3">
        {logoUrl ? (
          <div className="flex flex-col gap-3" data-testid="profile-logo">
            <ImageReveal
              src={logoUrl}
              alt={t('studio:studioStringsBatch37.currentLogo')}
              className="bg-background-secondary size-24 rounded-lg object-contain p-2"
            />
            <SegmentedControl
              aria-label={t('studio:profileLogoSection.logoPlacement')}
              options={placements(t)}
              value={logoPlacement ?? 'AVATAR'}
              onChange={(next) => void place(next)}
              className="w-fit"
            />
            <div className="flex flex-wrap gap-2">
              {original ? (
                <RecropButton
                  size="sm"
                  disabled={busy || loading}
                  onClick={() => void recrop().then(uploadCropped)}
                />
              ) : null}
              <Button
                variant="secondary"
                size="sm"
                disabled={busy}
                onClick={() => void remove()}
              >
                {t('studio:profileLogoSection.removeLogo')}
              </Button>
            </div>
          </div>
        ) : null}
        <FilePicker
          labels={{
            title: logoUrl
              ? t('studio:profileLogoSectionStates.replaceLogo')
              : t('studio:profileLogoSectionStates.addALogo'),
            description: t('studio:profileLogoSectionFields.pngOrWebpWithA'),
            browse: busy
              ? t('studio:profileLogoSectionStates.uploading')
              : t('channel:profileLogoSectionStates.chooseImage'),
          }}
          accept="image/png,image/webp"
          disabled={busy}
          onFiles={(files) => void upload(files)}
        />
        {cropDialog}
      </div>
    </StudioPanel>
  );
}
