import { useEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';

import { getNativeTray } from '../lib/tray/desktop';
import { usePlaybackPrefsStore } from '../stores/playbackPrefsStore';
import { SettingsToggle } from '../views/settings/SettingsFields';

export function DesktopTrayRow() {
  const { t } = useTranslation(['settings']);
  const [available, setAvailable] = useState(false);
  const closeToTray = usePlaybackPrefsStore((s) => s.closeToTray);
  const setCloseToTray = usePlaybackPrefsStore((s) => s.setCloseToTray);
  useEffect(() => {
    let active = true;
    void getNativeTray()
      ?.available()
      .then((value) => {
        if (active) {
          setAvailable(value);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);
  if (!available) {
    return null;
  }
  return (
    <div data-testid="integration-tray">
      <SettingsToggle
        label={t('settings:trayRow.label')}
        description={t('settings:trayRow.description')}
        value={closeToTray}
        onChange={setCloseToTray}
      />
    </div>
  );
}
