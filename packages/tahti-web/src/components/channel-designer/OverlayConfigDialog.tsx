import { useTranslation } from '@tahti-player/i18n';
import { Dialog, Slider } from '@tahti-player/ui';

import type { NowPlayingOverlaySettings } from '../../content/nowPlayingOverlayPresets';
import { webT } from '../../lib/webT';

type Props = {
  isOpen: boolean;
  overlaySettings: NowPlayingOverlaySettings;
  onClose: () => void;
  onSettingChange: <SettingKey extends keyof NowPlayingOverlaySettings>(
    key: SettingKey,
    value: NowPlayingOverlaySettings[SettingKey],
  ) => void;
};

export function OverlayConfigDialog({
  isOpen,
  overlaySettings,
  onClose,
  onSettingChange,
}: Props) {
  const { t } = useTranslation(['web', 'channel']);
  if (!isOpen) {
    return null;
  }
  return (
    <Dialog.Root isOpen onClose={onClose} className="max-w-lg">
      <Dialog.Title>
        {t('channel:overlayConfigDialog.configureTextOverlay')}
      </Dialog.Title>
      <Dialog.Description>
        {t('channel:overlayConfigDialog.fineTuneTheNowPlaying')}
      </Dialog.Description>
      <div className="flex flex-col gap-4">
        <Slider
          label={t('channel:overlayConfigDialog.textSize', {
            percent: Math.round(overlaySettings.textScale * 100),
          })}
          min={0.6}
          max={1.6}
          step={0.05}
          value={overlaySettings.textScale}
          onValueChange={(value) => onSettingChange('textScale', value)}
        />
        <Slider
          label={t(
            'channel:overlayConfigDialogLabels.horizontalPositionOffsetxpx',
            {
              offsetX: overlaySettings.offsetX,
            },
          )}
          min={-120}
          max={120}
          step={4}
          value={overlaySettings.offsetX}
          onValueChange={(value) => onSettingChange('offsetX', value)}
        />
        <Slider
          label={t(
            'channel:overlayConfigDialogLabels.verticalPositionOffsetypx',
            {
              offsetY: overlaySettings.offsetY,
            },
          )}
          min={-120}
          max={120}
          step={4}
          value={overlaySettings.offsetY}
          onValueChange={(value) => onSettingChange('offsetY', value)}
        />
        <Slider
          label={webT()('strings50n.opacityPercent', {
            percent: Math.round(overlaySettings.opacity * 100),
          })}
          min={0.2}
          max={1}
          step={0.05}
          value={overlaySettings.opacity}
          onValueChange={(value) => onSettingChange('opacity', value)}
        />
      </div>
    </Dialog.Root>
  );
}
