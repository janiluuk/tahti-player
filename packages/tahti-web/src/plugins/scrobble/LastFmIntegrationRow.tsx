import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';

import { i18n, useTranslation } from '@tahti-player/i18n';
import { Button, Dialog, Input } from '@tahti-player/ui';

import {
  fetchMeIntegrations,
  installMeIntegration,
  lastFmOauthStartUrl,
  prepareLastFmWithOwnKey,
  uninstallMeIntegration,
} from '../../api/integrations';
import { isForceMock } from '../../api/mode';
import { SettingsToggle } from '../../views/settings/SettingsFields';
import { ScrobbleSetupDialog } from './ScrobbleSetupDialog';

/** Settings → Integrations row: toggle on starts the Last.fm OAuth redirect,
 * off disconnects. The OAuth callback lands back here with `?lastfm=`. */
export function LastFmIntegrationRow() {
  const { t } = useTranslation(['web', 'settings']);
  const [connected, setConnected] = useState(false);
  const [busy, setBusy] = useState(false);
  const [ownKeyOpen, setOwnKeyOpen] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [apiSecret, setApiSecret] = useState('');

  const refresh = async () => {
    try {
      const { data } = await fetchMeIntegrations();
      const row = data.find((entry) => entry.slug === 'lastfm');
      setConnected(Boolean(row?.connected || row?.installed));
    } catch {
      setConnected(false);
    }
  };

  useEffect(() => {
    void refresh();
    const params = new URLSearchParams(window.location.search);
    const status = params.get('lastfm');
    if (!status) {
      return;
    }

    if (status === 'unconfigured') {
      setOwnKeyOpen(true);
    }
    if (status === 'ok') {
      toast.success(i18n.t('web:toasts.lastFmConnected'));
      void refresh();
    } else {
      toast.error(
        status === 'unconfigured'
          ? t('settings:lastFmIntegrationRowBatch31.noServerKey')
          : status === 'login'
            ? t('settings:lastFmIntegrationRowStates.signInAgainThenReconnect')
            : t('settings:lastFmIntegrationRowStates.couldNotConnectLastFm'),
      );
    }
    params.delete('lastfm');
    const next = `${window.location.pathname}${params.toString() ? `?${params}` : ''}`;
    window.history.replaceState({}, '', next);
  }, []);

  const connect = () => {
    if (isForceMock()) {
      setBusy(true);
      void installMeIntegration('lastfm', {}).then((result) => {
        setBusy(false);
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        setConnected(true);
        toast.success(i18n.t('web:toasts.lastFmConnectedMock'));
      });
      return;
    }
    const returnTo = `${window.location.origin}/settings/integrations`;
    window.location.assign(lastFmOauthStartUrl(returnTo));
  };

  const connectWithOwnKey = async (event: FormEvent) => {
    event.preventDefault();
    if (!apiKey.trim() || !apiSecret.trim()) {
      return;
    }
    setBusy(true);
    const result = await prepareLastFmWithOwnKey({
      apiKey,
      apiSecret,
      returnTo: `${window.location.origin}/settings/integrations`,
    });
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    window.location.assign(result.authUrl);
  };

  const remove = async () => {
    setBusy(true);
    const result = await uninstallMeIntegration('lastfm');
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setConnected(false);
    toast.success(i18n.t('web:toasts.lastFmDisconnected'));
  };

  return (
    <div data-testid="integration-lastfm">
      <SettingsToggle
        label={t('settings:lastFmRow.lastFmScrobbling')}
        description={t('settings:lastFmRow.whenATahtiTrackCounts')}
        value={connected}
        onChange={(next) => {
          if (busy) {
            return;
          }
          if (next) {
            connect();
          } else {
            void remove();
          }
        }}
      />
      {!connected && !isForceMock() ? (
        <Button
          variant="secondary"
          size="sm"
          className="mt-2 self-start"
          onClick={() => setOwnKeyOpen(true)}
        >
          {t('settings:lastFmRow.useYourOwnLastFm')}
        </Button>
      ) : null}
      <ScrobbleSetupDialog
        isOpen={ownKeyOpen}
        onClose={() => setOwnKeyOpen(false)}
        service="Last.fm"
        brandClassName="bg-[#d51007]"
        title={t('settings:lastFmRow.dialogTitle')}
        lead={t('settings:lastFmRow.dialogLead')}
        steps={[
          {
            text: t('settings:lastFmRow.stepCreate'),
            link: {
              href: 'https://www.last.fm/api/account/create',
              label: t('settings:lastFmRow.stepCreateLink'),
            },
          },
          {
            text: t('settings:lastFmRow.stepCopy'),
            link: {
              href: 'https://www.last.fm/api/accounts',
              label: t('settings:lastFmRow.stepCopyLink'),
            },
          },
          { text: t('settings:lastFmRow.stepConnect') },
        ]}
      >
        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => void connectWithOwnKey(event)}
        >
          <Input
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            label={t('settings:lastFmRow.lastFmApiKey')}
            autoComplete="off"
            value={apiKey}
            onChange={(event) => setApiKey(event.target.value)}
          />
          <Input
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            label={t('settings:lastFmRow.sharedSecret')}
            type="password"
            variant="password"
            autoComplete="off"
            value={apiSecret}
            onChange={(event) => setApiSecret(event.target.value)}
          />
          <Dialog.Actions>
            <Dialog.Close>{t('settings:lastFmRow.cancel')}</Dialog.Close>
            <Button
              type="submit"
              size="sm"
              disabled={busy || !apiKey.trim() || !apiSecret.trim()}
            >
              {busy
                ? t('settings:lastFmIntegrationRowStates.openingLastFm')
                : t('settings:lastFmIntegrationRowStates.connectWithMyKey')}
            </Button>
          </Dialog.Actions>
        </form>
      </ScrobbleSetupDialog>
    </div>
  );
}
