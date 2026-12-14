import { i18n, useTranslation } from '@tahti-player/i18n';

import { useDesktopDiscordStore } from '../lib/discord/presence';
import { DesktopServiceRow } from './DesktopServiceRow';

/** Settings → Integrations in the desktop app: Discord Rich Presence. */
export function DiscordIntegrationRow() {
  const { t } = useTranslation(['web', 'settings']);
  return (
    <DesktopServiceRow
      store={useDesktopDiscordStore}
      testId="integration-discord"
      label={t('settings:discordIntegrationRow.discordRichPresence')}
      description={t('settings:discordIntegrationRow.showsWhatYouReListening')}
      failure={i18n.t('web:batch51.couldNotConnectDiscord')}
    />
  );
}
