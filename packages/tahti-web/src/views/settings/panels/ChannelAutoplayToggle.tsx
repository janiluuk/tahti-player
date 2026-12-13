import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';

import {
  fetchChannelAutoplay,
  setChannelAutoplay,
} from '../../../api/channel-autoplay';
import { SettingsToggle } from '../SettingsFields';

/** The artist's switch for their channel page starting playback on its own
 * when a listener opens it. Hidden until the setting has been read. */
export function ChannelAutoplayToggle() {
  const { t } = useTranslation(['web', 'settings']);
  const [enabled, setEnabled] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetchChannelAutoplay().then((value) => {
      if (!cancelled) {
        setEnabled(value);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (enabled === null) {
    return null;
  }

  return (
    <SettingsToggle
      label={t('settings:toggles.channelAutoplay.label')}
      help={t('settings:toggles.channelAutoplay.description')}
      value={enabled}
      onChange={(value) => {
        const previous = enabled;
        setEnabled(value);
        void setChannelAutoplay(value).then((result) => {
          if (!result.ok) {
            setEnabled(previous);
            toast.error(result.error);
            return;
          }
          toast.success(t('settings:toggles.channelAutoplay.saved'));
        });
      }}
    />
  );
}
