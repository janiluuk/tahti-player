import { useState } from 'react';
import { toast } from 'sonner';

import { i18n, useTranslation } from '@tahti-player/i18n';
import { Button } from '@tahti-player/ui';

import {
  AVATAR_UPLOAD_ACCEPT,
  uploadProfileAvatar,
} from '../../../api/artist-settings';
import { setProfileAvatarFromUrl } from '../../../api/image-from-url';
import { ConfirmDialog } from '../../../components/ConfirmDialog';
import { CoverArtPickerDialog } from '../../../components/CoverArtPickerDialog';
import { ImageEditDialog } from '../../../components/imageSlot/ImageEditDialog';
import type { RecropFile } from '../../../components/imageSlot/useImageRecrop';
import { ImageUrlForm } from '../../../components/ImageUrlForm';
import { readAvatarTheme, type AvatarTheme } from '../../../lib/avatarTheme';
import { AvatarThemePicker } from './AvatarThemePicker';

const uploadAvatar = (file: File) =>
  uploadProfileAvatar(file).then((r) =>
    r.ok
      ? { ok: true as const, data: { url: r.avatarUrl, key: r.avatarKey } }
      : r,
  );

/** Profile picture picker: upload, pick from presets or the artist's own
 * images, paste an image link, remove the picture, and (with no picture)
 * choose the avatar colour drawn in its place. */
export function ProfilePictureDialog({
  isOpen,
  onClose,
  avatarUrl,
  avatarTheme,
  onAvatarChange,
  onAvatarThemeChange,
  onRemove,
}: {
  isOpen: boolean;
  onClose: () => void;
  avatarUrl: string | null;
  avatarTheme: unknown;
  onAvatarChange: (url: string) => void;
  onAvatarThemeChange: (theme: AvatarTheme | null) => void;
  onRemove: () => Promise<boolean>;
}) {
  const { t } = useTranslation(['web', 'studio']);
  const [fetching, setFetching] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const close = () => {
    setPickerOpen(false);
    onClose();
  };

  const saveEdited = async (file: File, keep: RecropFile['keep']) => {
    setSaving(true);
    const result = await uploadAvatar(file);
    if (result.ok) {
      await keep(result.data.key);
    }
    setSaving(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    onAvatarChange(result.data.url);
    toast.success(i18n.t('studio:toasts.profilePictureSaved'));
    close();
  };

  const storeImageUrl = async (sourceUrl: string) => {
    setFetching(true);
    const result = await setProfileAvatarFromUrl(sourceUrl);
    setFetching(false);
    if (!result.ok) {
      toast.error(result.error);
      return false;
    }
    onAvatarChange(result.url);
    return true;
  };

  const showPicker = isOpen && (!avatarUrl || pickerOpen);

  return (
    <>
      {avatarUrl ? (
        <ImageEditDialog
          isOpen={isOpen && !pickerOpen}
          suspended={confirmRemove}
          url={avatarUrl}
          slot="avatar"
          busy={saving}
          onSave={(file, keep) => void saveEdited(file, keep)}
          onRemove={() => setConfirmRemove(true)}
          onReplace={() => setPickerOpen(true)}
          onClose={close}
          onUnavailable={() => setPickerOpen(true)}
        />
      ) : null}
      <CoverArtPickerDialog
        isOpen={showPicker}
        onClose={close}
        label={t('studio:profilePicture.profilePicture')}
        value={avatarUrl}
        upload={uploadAvatar}
        accept={AVATAR_UPLOAD_ACCEPT}
        slot="avatar"
        onSelect={(url, source) =>
          source === 'gallery' ? storeImageUrl(url) : onAvatarChange(url)
        }
        extra={
          <div className="border-border flex flex-col gap-4 border-t pt-4">
            <p className="text-foreground-secondary text-xs">
              {t('studio:profilePicture.jpegPngWebpOrGif')}
            </p>
            <ImageUrlForm
              busy={fetching}
              onSubmit={async (url) => {
                const saved = await storeImageUrl(url);
                if (saved) {
                  toast.success(i18n.t('studio:toasts.profilePictureSaved'));
                  close();
                }
                return saved;
              }}
            />
            {avatarUrl ? (
              <>
                <p
                  className="text-foreground-secondary text-xs"
                  data-testid="avatar-theme-hint"
                >
                  {t('studio:profilePicture.theAvatarColourShowsOnly')}
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  className="self-start"
                  onClick={() => {
                    close();
                    setConfirmRemove(true);
                  }}
                >
                  {t('studio:profileHeader.removeProfilePicture')}
                </Button>
              </>
            ) : (
              <AvatarThemePicker
                value={readAvatarTheme(avatarTheme)}
                onChange={onAvatarThemeChange}
              />
            )}
          </div>
        }
      />
      <ConfirmDialog
        destructive
        isOpen={confirmRemove}
        title={t('studio:profileHeader.removeProfilePicture')}
        description={t('studio:profileHeader.removeProfilePictureDescription')}
        confirmLabel={t('studio:profileHeader.remove')}
        onCancel={() => setConfirmRemove(false)}
        onConfirm={() => {
          if (removing) {
            return;
          }
          setRemoving(true);
          void onRemove().finally(() => {
            setRemoving(false);
            setConfirmRemove(false);
          });
        }}
      />
    </>
  );
}
