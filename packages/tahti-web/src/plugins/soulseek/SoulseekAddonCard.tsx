import { SearchIcon, SettingsIcon } from 'lucide-react';
import { useEffect, useReducer, useState } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import {
  Badge,
  Button,
  Dialog,
  Input,
  PluginStoreItem,
  Toggle,
  Tooltip,
} from '@tahti-player/ui';

import { ColorfulAddonIcon } from '../../components/plugin-store/ColorfulAddonIcon';
import {
  canEnable,
  canSave,
  canTest,
  configureReducer,
  initialConfigureState,
} from '../../lib/configureLifecycle';
import type {
  NativeSoulseek,
  NativeSoulseekSettings,
} from '../../lib/native-library/soulseek';
import { getNativeLibrary } from '../../lib/nativeLibrary';
import { usePluginInstallStore } from '../../stores/pluginInstallStore';
import {
  parseSoulseekListenPort,
  SOULSEEK_ADDON_ID,
  SOULSEEK_DEFAULT_LISTEN_PORT,
  soulseekTestError,
  validateSoulseekUsername,
} from './index';
import { SoulseekSearchDialog } from './SoulseekSearchDialog';

const errorText = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

type Props = {
  /** Defaults to the desktop bridge; missing on the web and older builds. */
  soulseek?: NativeSoulseek | null;
};

export function SoulseekAddonCard({
  soulseek = getNativeLibrary()?.soulseek ?? null,
}: Props) {
  const { t } = useTranslation(['web', 'settings']);
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [settings, setSettings] = useState<NativeSoulseekSettings | null>(null);

  useEffect(() => {
    if (!soulseek) {
      return;
    }
    let cancelled = false;
    soulseek.getSettings().then(
      (loaded) => {
        if (!cancelled) {
          setSettings(loaded);
        }
      },
      (error: unknown) => {
        if (!cancelled) {
          toast.error(errorText(error));
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [soulseek]);

  const configured = Boolean(settings?.username && settings.passwordSaved);
  const enabled = Boolean(settings?.enabled);

  useEffect(() => {
    usePluginInstallStore.getState().setInstalled(SOULSEEK_ADDON_ID, enabled);
  }, [enabled]);

  return (
    <div className="flex flex-col gap-2">
      <PluginStoreItem
        icon={
          <ColorfulAddonIcon tone="purple">
            <SearchIcon size={22} />
          </ColorfulAddonIcon>
        }
        name="Soulseek"
        author={t('settings:soulseekAddonCardBatch33.author')}
        description={t('settings:soulseekAddonCardBatch33.description')}
        categories={[
          t('settings:soulseekAddonCardBatch33.categoryDesktop'),
          t('settings:soulseekAddonCardBatch33.categoryLibrary'),
        ]}
        isInstalled={configured}
        onInstall={() => setOpen(true)}
        labels={{
          install: t('settings:soulseekAddonCardBatch33.configure'),
          installed: t('settings:soulseekCard.configured'),
        }}
        accessory={
          configured ? (
            <>
              {enabled && soulseek?.search ? (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setSearchOpen(true)}
                >
                  {t('settings:soulseekCard.search.open')}
                </Button>
              ) : null}
              <Badge variant="pill" color={enabled ? 'green' : 'secondary'}>
                {enabled
                  ? t('settings:soulseekCard.statusOn')
                  : t('settings:soulseekCard.statusOff')}
              </Badge>
              <Tooltip
                content={t('settings:soulseekCard.configureSoulseek')}
                side="top"
              >
                <Button
                  size="icon-sm"
                  variant="secondary"
                  onClick={() => setOpen(true)}
                  aria-label={t('settings:soulseekCard.configureSoulseek')}
                >
                  <SettingsIcon size={15} aria-hidden />
                </Button>
              </Tooltip>
            </>
          ) : null
        }
      />
      {open ? (
        <SoulseekConfigureDialog
          soulseek={soulseek}
          settings={settings}
          onSettings={setSettings}
          onClose={() => setOpen(false)}
        />
      ) : null}
      {searchOpen && soulseek ? (
        <SoulseekSearchDialog
          soulseek={soulseek}
          onClose={() => setSearchOpen(false)}
        />
      ) : null}
    </div>
  );
}

type DialogProps = {
  soulseek: NativeSoulseek | null;
  settings: NativeSoulseekSettings | null;
  onSettings: (settings: NativeSoulseekSettings) => void;
  onClose: () => void;
};

function SoulseekConfigureDialog({
  soulseek,
  settings,
  onSettings,
  onClose,
}: DialogProps) {
  const { t } = useTranslation(['web', 'settings']);
  const passwordSaved = Boolean(settings?.passwordSaved);
  const [username, setUsername] = useState(settings?.username ?? '');
  const [password, setPassword] = useState('');
  const [port, setPort] = useState(
    String(settings?.listenPort ?? SOULSEEK_DEFAULT_LISTEN_PORT),
  );
  const [lifecycle, dispatch] = useReducer(
    configureReducer,
    Boolean(settings?.username && passwordSaved),
    initialConfigureState,
  );
  const [toggling, setToggling] = useState(false);

  const usernameError = validateSoulseekUsername(username);
  const listenPort = parseSoulseekListenPort(port);
  const valid =
    !usernameError && listenPort !== null && (passwordSaved || password !== '');
  const gate = { state: lifecycle, hasConnectionTest: true, valid };

  const onTest = () => {
    if (!soulseek || !canTest(gate)) {
      return;
    }
    dispatch({ type: 'testStart' });
    soulseek
      .testConnection({ username: username.trim(), password: password || null })
      .then(
        (result) => dispatch({ type: 'testDone', result }),
        (error: unknown) =>
          dispatch({
            type: 'testDone',
            result: { ok: false, error: errorText(error) },
          }),
      );
  };

  const onSave = () => {
    if (!soulseek || listenPort === null || !canSave(gate)) {
      return;
    }
    dispatch({ type: 'saveStart' });
    soulseek
      .saveSettings({
        username: username.trim(),
        password: password || null,
        listenPort,
      })
      .then(
        (saved) => {
          dispatch({ type: 'saveDone', ok: true });
          setPassword('');
          onSettings(saved);
          toast.success(t('settings:soulseekCard.saved'));
        },
        (error: unknown) => {
          dispatch({ type: 'saveDone', ok: false });
          toast.error(errorText(error));
        },
      );
  };

  const onToggle = (enabled: boolean) => {
    if (!soulseek) {
      return;
    }
    setToggling(true);
    soulseek
      .setEnabled(enabled)
      .then(onSettings, (error: unknown) => toast.error(errorText(error)))
      .finally(() => setToggling(false));
  };

  const enabled = Boolean(settings?.enabled);
  const enableAllowed =
    enabled || canEnable({ state: lifecycle, hasConnectionTest: true });
  const testError =
    lifecycle.test.status === 'failed'
      ? soulseekTestError(lifecycle.test.error)
      : null;

  return (
    <Dialog.Root isOpen onClose={onClose} className="max-w-lg">
      <Dialog.Title>
        {t('settings:soulseekCard.configureSoulseek')}
      </Dialog.Title>
      <Dialog.Description>
        {t('settings:soulseekCard.soulseekIsPeerToPeer')}
      </Dialog.Description>
      {soulseek ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            onSave();
          }}
        >
          <div className="mt-4 flex flex-col gap-4">
            <Input
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              autoComplete="off"
              label={t('settings:soulseekCard.soulseekUsername')}
              description={t('settings:soulseekCard.usernameHelp')}
              value={username}
              onChange={(event) => {
                setUsername(event.target.value);
                dispatch({ type: 'edit' });
              }}
              error={
                username && usernameError === 'usernameTooLong'
                  ? t('settings:soulseekCard.usernameTooLong')
                  : undefined
              }
              data-testid="soulseek-username"
            />
            <Input
              type="password"
              variant="password"
              autoComplete="off"
              label={t('settings:soulseekCard.password')}
              description={
                passwordSaved
                  ? t('settings:soulseekCard.passwordSavedHelp')
                  : t('settings:soulseekCard.passwordHelp')
              }
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                dispatch({ type: 'edit' });
              }}
              data-testid="soulseek-password"
            />
            <Input
              inputMode="numeric"
              label={t('settings:soulseekCard.listenPort')}
              description={t('settings:soulseekCard.listenPortHelp')}
              value={port}
              onChange={(event) => {
                setPort(event.target.value);
                dispatch({ type: 'edit' });
              }}
              error={
                listenPort === null
                  ? t('settings:soulseekCard.listenPortInvalid')
                  : undefined
              }
              data-testid="soulseek-listen-port"
            />
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={!canTest(gate)}
                  onClick={onTest}
                >
                  {lifecycle.test.status === 'testing'
                    ? t('settings:soulseekCard.testing')
                    : t('settings:soulseekCard.testConnection')}
                </Button>
                <p
                  role="status"
                  className={
                    testError ? 'text-accent-red-strong text-sm' : 'text-sm'
                  }
                >
                  {lifecycle.test.status === 'passed'
                    ? t('settings:soulseekCard.testPassed')
                    : testError
                      ? t(`settings:soulseekCard.testErrors.${testError.key}`, {
                          detail: testError.detail ?? '',
                        })
                      : null}
                </p>
              </div>
              <p className="text-foreground-secondary text-xs">
                {t('settings:soulseekCard.testNote')}
              </p>
            </div>
            <Toggle
              label={t('settings:soulseekCard.enable')}
              description={
                enableAllowed
                  ? t('settings:soulseekCard.enableHelp')
                  : t('settings:soulseekCard.enableNeedsTest')
              }
              checked={enabled}
              disabled={toggling || !enableAllowed}
              onChange={onToggle}
            />
          </div>
          <Dialog.Actions>
            <Dialog.Close>{t('settings:soulseekCard.close')}</Dialog.Close>
            <Button size="sm" type="submit" disabled={!canSave(gate)}>
              {lifecycle.saving
                ? t('settings:soulseekCard.saving')
                : t('settings:soulseekCard.save')}
            </Button>
          </Dialog.Actions>
        </form>
      ) : (
        <>
          <p className="text-foreground-secondary mt-4 text-sm">
            {t('settings:soulseekCard.updateDesktopApp')}
          </p>
          <Dialog.Actions>
            <Dialog.Close>{t('settings:soulseekCard.close')}</Dialog.Close>
          </Dialog.Actions>
        </>
      )}
    </Dialog.Root>
  );
}
