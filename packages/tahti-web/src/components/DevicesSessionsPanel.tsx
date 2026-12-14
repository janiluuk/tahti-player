import { LogOutIcon, MonitorIcon, SmartphoneIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { toBcp47, useTranslation } from '@tahti-player/i18n';
import { Badge, Box, Button, Tooltip } from '@tahti-player/ui';

import {
  fetchDeviceSessions,
  revokeAllDeviceSessions,
  revokeDeviceSession,
  type DeviceSession,
} from '../api/sessions';
import { describeDevice } from '../lib/deviceLabel';
import { currentLocale } from '../lib/locale';
import { ConfirmDialog } from './ConfirmDialog';
import { ListingDate } from './ListingDate';
import {
  PageEmpty,
  PageError,
  PageErrorBanner,
  PageLoading,
} from './PageStates';

const PHONE_LABEL = /iphone|android|mobile|phone|ipad/i;

function countryName(code: string | null | undefined): string | null {
  if (!code) {
    return null;
  }
  try {
    return (
      new Intl.DisplayNames([toBcp47(currentLocale())], {
        type: 'region',
      }).of(code) ?? code
    );
  } catch {
    return code;
  }
}

export function DevicesSessionsPanel() {
  const { t } = useTranslation(['web', 'settings']);
  const [sessions, setSessions] = useState<DeviceSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [pending, setPending] = useState<DeviceSession | null>(null);
  const [signOutAll, setSignOutAll] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setLoading(true);
    void fetchDeviceSessions().then((result) => {
      setSessions(result.data);
      setLoadError(
        result.meta.source === 'api' ? (result.meta.reason ?? null) : null,
      );
      setLoading(false);
    });
  }, [attempt]);

  if (loading) {
    return (
      <PageLoading label={t('settings:settingsBody.account.devicesLoading')} />
    );
  }

  if (loadError && sessions.length === 0) {
    return (
      <PageError
        title={t('settings:settingsBody.account.devicesLoadError')}
        description={loadError}
        onRetry={() => setAttempt((n) => n + 1)}
      />
    );
  }

  if (sessions.length === 0) {
    return (
      <PageEmpty
        title={t('settings:settingsBody.account.devicesEmptyTitle')}
        description={t('settings:settingsBody.account.devicesEmptyDescription')}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {loadError ? (
        <PageErrorBanner
          title={t('settings:settingsBody.account.devicesRefreshError')}
          description={loadError}
          onRetry={() => setAttempt((n) => n + 1)}
        />
      ) : null}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="text-foreground/80 text-sm">
          {t('settings:settingsBody.account.devicesIntro')}
        </p>
        <Button
          size="sm"
          intent="danger"
          disabled={busy}
          onClick={() => setSignOutAll(true)}
        >
          {t('settings:authToasts.signOutEverywhere')}
        </Button>
      </div>

      <ul className="flex flex-col gap-2" data-testid="device-sessions">
        {sessions.map((session) => {
          const rawLabel = session.deviceLabel?.trim() ?? '';
          const device = rawLabel ? describeDevice(rawLabel) : null;
          const label = !device
            ? t('settings:settingsBody.account.unknownDevice')
            : device.kind === 'commandLine'
              ? t('settings:settingsBody.account.commandLineDevice')
              : device.kind === 'browser'
                ? device.os
                  ? t('settings:settingsBody.account.browserOnSystem', {
                      browser: device.browser,
                      os: device.os,
                    })
                  : device.browser
                : device.label;
          const country = countryName(session.countryCode);
          const DeviceIcon = PHONE_LABEL.test(rawLabel || label)
            ? SmartphoneIcon
            : MonitorIcon;
          return (
            <li key={session.id}>
              <Box
                variant="tertiary"
                data-testid="device-session"
                className="h-auto w-auto flex-row items-center gap-3 p-2"
              >
                <Box
                  variant="tertiary"
                  className="h-8 w-8 shrink-0 items-center justify-center p-0"
                >
                  <DeviceIcon size={16} aria-hidden />
                </Box>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <div className="flex min-w-0 items-center gap-2">
                    <p
                      className="truncate text-sm leading-tight font-bold"
                      title={
                        rawLabel && rawLabel !== label ? rawLabel : undefined
                      }
                    >
                      {label}
                    </p>
                    {session.current ? (
                      <Badge variant="pill" color="green">
                        {t('settings:settingsBody.account.thisDevice')}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="text-foreground-secondary flex flex-wrap items-center gap-x-1 text-xs">
                    {session.ipAddress || country ? (
                      <span data-testid="device-session-where">
                        {[country, session.ipAddress]
                          .filter(Boolean)
                          .join(' · ')}{' '}
                        ·
                      </span>
                    ) : null}
                    <span>{t('settings:settingsBody.account.signedIn')}</span>
                    <ListingDate value={session.createdAt} />
                    {session.lastUsedAt ? (
                      <>
                        <span>
                          · {t('settings:settingsBody.account.lastActive')}
                        </span>
                        <ListingDate value={session.lastUsedAt} />
                      </>
                    ) : null}
                  </p>
                </div>
                {!session.current ? (
                  <Tooltip content={t('settings:authToasts.signOut')}>
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      disabled={busy}
                      aria-label={t(
                        'settings:settingsBody.account.signOutDevice',
                        {
                          device: label,
                        },
                      )}
                      onClick={() => setPending(session)}
                    >
                      <LogOutIcon size={16} aria-hidden />
                    </Button>
                  </Tooltip>
                ) : null}
              </Box>
            </li>
          );
        })}
      </ul>

      <ConfirmDialog
        destructive
        isOpen={Boolean(pending)}
        onCancel={() => setPending(null)}
        title={t('settings:authToasts.signOutDeviceTitle')}
        description={t('settings:authToasts.signOutDeviceDescription')}
        confirmLabel={t('settings:authToasts.signOut')}
        onConfirm={() => {
          if (!pending || busy) {
            return;
          }
          setBusy(true);
          void revokeDeviceSession(pending.id)
            .then(() => {
              setSessions((rows) => rows.filter((s) => s.id !== pending.id));
              setPending(null);
              toast.success(t('settings:authToasts.deviceSignedOut'));
            })
            .catch((err) => {
              toast.error(
                err instanceof Error
                  ? err.message
                  : t('settings:authToasts.signOutFailed'),
              );
            })
            .finally(() => setBusy(false));
        }}
      />

      <ConfirmDialog
        destructive
        isOpen={signOutAll}
        onCancel={() => setSignOutAll(false)}
        title={t('settings:authToasts.signOutEverywhereTitle')}
        description={t('settings:authToasts.signOutEverywhereDescription')}
        confirmLabel={t('settings:authToasts.signOutEverywhere')}
        onConfirm={() => {
          if (busy) {
            return;
          }
          setBusy(true);
          void revokeAllDeviceSessions()
            .then(() => {
              setSignOutAll(false);
              toast.success(t('settings:authToasts.signedOutEverywhere'));
              window.location.assign('/');
            })
            .catch((err) => {
              toast.error(
                err instanceof Error
                  ? err.message
                  : t('settings:authToasts.signOutFailed'),
              );
            })
            .finally(() => setBusy(false));
        }}
      />
    </div>
  );
}
