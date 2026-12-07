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
  const { t } = useTranslation('web');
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
          ? t('lastFmIntegrationRowBatch31.noServerKey')
          : status === 'login'
            ? t('lastFmIntegrationRowStates.signInAgainThenReconnect')
            : t('lastFmIntegrationRowStates.couldNotConnectLastFm'),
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
        label={t('lastFmRow.lastFmScrobbling')}
        description={t('lastFmRow.whenATahtiTrackCounts')}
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
          {t('lastFmRow.useYourOwnLastFm')}
        </Button>
      ) : null}
      <ScrobbleSetupDialog
        isOpen={ownKeyOpen}
        onClose={() => setOwnKeyOpen(false)}
        service="Last.fm"
        brandClassName="bg-[#d51007]"
        title={t('lastFmRow.dialogTitle')}
        lead={t('lastFmRow.dialogLead')}
        steps={[
          {
            text: t('lastFmRow.stepCreate'),
            link: {
              href: 'https://www.last.fm/api/account/create',
              label: t('lastFmRow.stepCreateLink'),
            },
          },
          {
            text: t('lastFmRow.stepCopy'),
            link: {
              href: 'https://www.last.fm/api/accounts',
              label: t('lastFmRow.stepCopyLink'),
            },
          },
          { text: t('lastFmRow.stepConnect') },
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
            label={t('lastFmRow.lastFmApiKey')}
            autoComplete="off"
            value={apiKey}
            onChange={(event) => setApiKey(event.target.value)}
          />
          <Input
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            label={t('lastFmRow.sharedSecret')}
            type="password"
            variant="password"
            autoComplete="off"
            value={apiSecret}
            onChange={(event) => setApiSecret(event.target.value)}
          />
          <Dialog.Actions>
            <Dialog.Close>{t('lastFmRow.cancel')}</Dialog.Close>
            <Button
              type="submit"
              size="sm"
              disabled={busy || !apiKey.trim() || !apiSecret.trim()}
            >
              {busy
                ? t('lastFmIntegrationRowStates.openingLastFm')
                : t('lastFmIntegrationRowStates.connectWithMyKey')}
            </Button>
          </Dialog.Actions>
        </form>
      </ScrobbleSetupDialog>
    </div>
  );
}
