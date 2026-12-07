import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { i18n, useTranslation } from '@tahti-player/i18n';
import { Button, Dialog, Input, SaveButton } from '@tahti-player/ui';

import {
  fetchMeIntegrations,
  installMeIntegration,
  uninstallMeIntegration,
} from '../../api/integrations';
import { SettingsToggle } from '../../views/settings/SettingsFields';
import { ScrobbleSetupDialog } from './ScrobbleSetupDialog';

/** Settings → Integrations row: toggle on opens the token dialog, off disconnects. */
export function ListenBrainzIntegrationRow() {
  const { t } = useTranslation(['web', 'listen']);
  const [open, setOpen] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);

  const refresh = async () => {
    try {
      const { data } = await fetchMeIntegrations();
      const row = data.find((entry) => entry.slug === 'listenbrainz');
      setInstalled(Boolean(row?.installed));
    } catch {
      setInstalled(false);
    }
  };

  useEffect(() => {
    void refresh();
  }, []);

  const saveAndEnable = async () => {
    const trimmed = token.trim();
    if (!trimmed) {
      toast.error(i18n.t('web:toasts.listenBrainzTokenRequired'));
      return;
    }
    setBusy(true);
    const result = await installMeIntegration('listenbrainz', {
      userToken: trimmed,
    });
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setInstalled(true);
    setOpen(false);
    setToken('');
    toast.success(i18n.t('web:toasts.listenBrainzEnabled'));
    void refresh();
  };

  const remove = async () => {
    setBusy(true);
    const result = await uninstallMeIntegration('listenbrainz');
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setInstalled(false);
    setToken('');
    toast.success(i18n.t('web:toasts.listenBrainzDisconnected'));
  };

  return (
    <>
      <div
        className="flex flex-col gap-2"
        data-testid="integration-listenbrainz"
      >
        <SettingsToggle
          label={t('listen:listenBrainzRow.listenbrainzScrobbling')}
          description={t('listen:listenBrainzRow.whenATahtiTrackCounts')}
          value={installed}
          onChange={(next) => {
            if (busy) {
              return;
            }
            if (next) {
              setOpen(true);
            } else {
              void remove();
            }
          }}
        />
        {installed ? (
          <Button
            size="sm"
            variant="text"
            className="self-start"
            onClick={() => setOpen(true)}
          >
            {t('listen:listenBrainzRow.updateToken')}
          </Button>
        ) : null}
      </div>
      <ScrobbleSetupDialog
        isOpen={open}
        onClose={() => setOpen(false)}
        service="ListenBrainz"
        brandClassName="bg-[#353070]"
        title={t('listen:listenBrainzRow.configureListenbrainz')}
        lead={t('listen:listenBrainzRow.pasteTheUserTokenFrom')}
        steps={[
          {
            text: t('listen:listenBrainzRow.stepSignIn'),
            link: {
              href: 'https://listenbrainz.org/login/',
              label: t('listen:listenBrainzRow.stepSignInLink'),
            },
          },
          {
            text: t('listen:listenBrainzRow.stepCopy'),
            link: {
              href: 'https://listenbrainz.org/settings/',
              label: t('listen:listenBrainzRow.stepCopyLink'),
            },
          },
          { text: t('listen:listenBrainzRow.stepPaste') },
        ]}
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void saveAndEnable();
          }}
        >
          <div className="flex flex-col gap-3">
            <Input
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              label={t('listen:listenBrainzRow.userToken')}
              type="password"
              autoComplete="off"
              value={token}
              onChange={(event) => setToken(event.target.value)}
            />
            {installed ? (
              <p className="text-foreground-secondary text-sm">
                {t('listen:listenBrainzRow.alreadyConnectedSavingANew')}
              </p>
            ) : null}
          </div>
          <Dialog.Actions>
            <Dialog.Close>{t('listen:listenBrainzRow.cancel')}</Dialog.Close>
            <SaveButton
              size="sm"
              saving={busy}
              disabled={busy || !token.trim()}
              type="submit"
              label={
                installed
                  ? t('listen:listenBrainzIntegrationRowStates.updateToken')
                  : t('listen:listenBrainzIntegrationRowStates.saveAndEnable')
              }
              savingLabel={t('actions.saving')}
            />
          </Dialog.Actions>
        </form>
      </ScrobbleSetupDialog>
    </>
  );
}
