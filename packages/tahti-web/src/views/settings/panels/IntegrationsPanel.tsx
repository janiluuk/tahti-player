import { useTranslation } from '@tahti-player/i18n';
import { SectionShell } from '@tahti-player/ui';

import { DesktopDiagnosticsRow } from '../../../components/DesktopDiagnosticsRow';
import { DesktopTrayRow } from '../../../components/DesktopTrayRow';
import { DesktopUpdatesRow } from '../../../components/DesktopUpdatesRow';
import { DiscordIntegrationRow } from '../../../components/DiscordIntegrationRow';
import { JamIntegrationRow } from '../../../components/JamIntegrationRow';
import { McpIntegrationRow } from '../../../components/McpIntegrationRow';
import { MpdIntegrationRow } from '../../../components/MpdIntegrationRow';
import { getNativeDiagnostics } from '../../../lib/diagnostics/desktopDiagnostics';
import { getNativeDiscord } from '../../../lib/discord/presence';
import { getNativeJam } from '../../../lib/jam/desktop';
import { getNativeMcp } from '../../../lib/mcp/desktop';
import { getNativeMpd } from '../../../lib/mpd/desktop';
import { getNativeTray } from '../../../lib/tray/desktop';
import { getNativeUpdater } from '../../../lib/updates/desktopUpdates';
import { LastFmIntegrationRow } from '../../../plugins/scrobble/LastFmIntegrationRow';
import { ListenBrainzIntegrationRow } from '../../../plugins/scrobble/ListenBrainzIntegrationRow';

export function IntegrationsPanel() {
  const { t } = useTranslation(['web', 'settings']);
  const nativeMcp = getNativeMcp() !== null;
  const nativeMpd = getNativeMpd() !== null;
  const nativeDiscord = getNativeDiscord() !== null;
  const nativeJam = getNativeJam() !== null;
  const nativeUpdater = getNativeUpdater() !== null;
  const nativeDiagnostics = getNativeDiagnostics() !== null;
  const nativeTray = getNativeTray() !== null;
  const hasDesktopIntegrations =
    nativeUpdater ||
    nativeTray ||
    nativeJam ||
    nativeMcp ||
    nativeMpd ||
    nativeDiscord ||
    nativeDiagnostics;
  return (
    <div
      className="flex w-full max-w-xl flex-col"
      data-testid="integrations-panel"
    >
      <SectionShell title={t('settings:settingsIntegrations.scrobbling')}>
        <div className="flex flex-col gap-6">
          <ListenBrainzIntegrationRow />
          <LastFmIntegrationRow />
        </div>
      </SectionShell>
      {hasDesktopIntegrations ? (
        <SectionShell
          title={t('settings:settingsIntegrations.desktopApp')}
          className="border-border border-t pt-6"
          data-testid="integrations-desktop-only"
        >
          <div className="flex flex-col gap-6">
            {nativeUpdater ? <DesktopUpdatesRow /> : null}
            {nativeTray ? <DesktopTrayRow /> : null}
            {nativeJam ? <JamIntegrationRow /> : null}
            {nativeMcp ? <McpIntegrationRow /> : null}
            {nativeMpd ? <MpdIntegrationRow /> : null}
            {nativeDiscord ? <DiscordIntegrationRow /> : null}
            {nativeDiagnostics ? <DesktopDiagnosticsRow /> : null}
          </div>
        </SectionShell>
      ) : null}
    </div>
  );
}
