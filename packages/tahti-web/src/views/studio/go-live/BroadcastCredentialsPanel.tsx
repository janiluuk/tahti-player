import {
  HeadphonesIcon,
  RadioIcon,
  RotateCcwKeyIcon,
  VideoIcon,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import { Button, SegmentedControl, Tooltip } from '@tahti-player/ui';

import {
  rotateIcecastPassword,
  rotateRtmpStreamKey,
} from '../../../api/broadcast';
import { ConfirmDialog } from '../../../components/ConfirmDialog';
import { ObsPresetButton } from '../../../components/ObsPresetButton';
import { PageError, PageLoading } from '../../../components/PageStates';
import { StudioPanel } from '../../../components/StudioPanel';
import { icecastAddress, useBroadcastSoftware } from './broadcastSoftware';
import { CopyField } from './CopyField';
import type { GoLiveState } from './useGoLiveState';

type Credential = 'rtmp' | 'icecast';

export function BroadcastCredentialsPanel({ state }: { state: GoLiveState }) {
  const { t } = useTranslation(['web', 'studio']);
  const { settings, setSettings, settingsError, reload, channelState, slug } =
    state;
  const [software, setSoftware] = useBroadcastSoftware();

  const [pendingRotate, setPendingRotate] = useState<Credential | null>(null);
  const [rotating, setRotating] = useState(false);

  const credentialCopy = (credential: Credential) =>
    credential === 'rtmp'
      ? {
          name: t('studio:studioGoLiveCredentials.streamKeyName'),
          action: t('studio:studioGoLiveCredentials.streamKeyAction'),
          saved: t('studio:studioGoLiveCredentials.streamKeySaved'),
          rotateTitle: t('studio:studioGoLiveCredentials.rotateStreamKeyTitle'),
        }
      : {
          name: t('studio:studioGoLiveCredentials.passwordName'),
          action: t('studio:studioGoLiveCredentials.icecastAction'),
          saved: t('studio:studioGoLiveCredentials.icecastSaved'),
          rotateTitle: t('studio:studioGoLiveCredentials.rotateIcecastTitle'),
        };

  const rotate = async (credential: Credential) => {
    setPendingRotate(null);
    setRotating(true);
    const result =
      credential === 'rtmp'
        ? await rotateRtmpStreamKey()
        : await rotateIcecastPassword();
    setRotating(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setSettings((current) =>
      current
        ? 'streamKey' in result
          ? {
              ...current,
              rtmp: { ...current.rtmp, streamKey: result.streamKey },
            }
          : {
              ...current,
              icecast: { ...current.icecast, password: result.password },
            }
        : current,
    );
    toast.success(credentialCopy(credential).saved);
  };

  const rotateButton = (credential: Credential) => (
    <Tooltip content={credentialCopy(credential).action}>
      <Button
        size="icon-sm"
        variant="secondary"
        disabled={rotating}
        aria-label={credentialCopy(credential).action}
        onClick={() => setPendingRotate(credential)}
      >
        <RotateCcwKeyIcon size={14} aria-hidden />
      </Button>
    </Tooltip>
  );

  const stepKeys = {
    obs: [
      'studio:broadcastSetup.obs.step1',
      'studio:broadcastSetup.obs.step2',
      'studio:broadcastSetup.obs.step3',
    ],
    traktor: [
      'studio:broadcastSetup.traktor.step1',
      'studio:broadcastSetup.traktor.step2',
      'studio:broadcastSetup.traktor.step3',
      'studio:broadcastSetup.traktor.step4',
    ],
    icecast: [
      'studio:broadcastSetup.icecast.step1',
      'studio:broadcastSetup.icecast.step2',
    ],
  } as const;

  const setupSteps = () => (
    <ol
      className="text-foreground-secondary mt-4 flex list-decimal flex-col gap-1.5 pl-5 text-sm"
      data-testid={`broadcast-setup-steps-${software}`}
    >
      {stepKeys[software].map((key) => (
        <li key={key}>{t(key)}</li>
      ))}
    </ol>
  );

  const renderCredentials = () => {
    if (!settings && settingsError) {
      return (
        <PageError
          title={t('studio:loadErrors.couldNotLoadYourStreamSettings')}
          description={settingsError}
          onRetry={() => void reload()}
        />
      );
    }
    if (!settings) {
      return <PageLoading label={t('studio:loading.loadingStreamSettings')} />;
    }
    if (software === 'obs') {
      return (
        <>
          <div className="flex flex-col gap-2">
            <CopyField
              label={t('studio:broadcastCredentials.server')}
              value={settings.rtmp.server}
            />
            <CopyField
              label={t('studio:broadcastCredentials.streamKey')}
              value={settings.rtmp.streamKey}
              maskable
              action={rotateButton('rtmp')}
            />
          </div>
          {setupSteps()}
          {slug ? (
            <div className="border-border bg-background-secondary/40 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
              <p className="text-sm font-semibold">
                {t('studio:broadcastCredentials.readyMadeObsSetup')}
              </p>
              <ObsPresetButton />
            </div>
          ) : null}
        </>
      );
    }
    if (software === 'traktor') {
      const address = icecastAddress(settings.icecast.server);
      return (
        <>
          <div className="flex flex-col gap-2">
            <CopyField
              label={t('studio:broadcastSetup.traktor.address')}
              value={address.host}
            />
            <CopyField
              label={t('studio:broadcastSetup.traktor.port')}
              value={address.port}
            />
            <CopyField
              label={t('studio:broadcastSetup.traktor.mountPath')}
              value={settings.icecast.mount}
            />
            <CopyField
              label={t('studio:broadcastCredentials.password')}
              value={settings.icecast.password}
              maskable
              action={rotateButton('icecast')}
            />
          </div>
          {setupSteps()}
        </>
      );
    }
    return (
      <>
        <div className="flex flex-col gap-2">
          <CopyField
            label={t('studio:broadcastCredentials.server')}
            value={settings.icecast.server}
          />
          <CopyField
            label={t('studio:broadcastCredentials.mount')}
            value={settings.icecast.mount}
          />
          <CopyField
            label={t('studio:broadcastCredentials.password')}
            value={settings.icecast.password}
            maskable
            action={rotateButton('icecast')}
          />
        </div>
        {setupSteps()}
      </>
    );
  };

  return (
    <StudioPanel
      title={t('studio:broadcastCredentials.connectBroadcastingSoftware')}
      description={t('studio:broadcastSetup.pickApp')}
    >
      <SegmentedControl
        aria-label={t('studio:broadcastSetup.appLabel')}
        className="mb-4"
        options={[
          {
            id: 'obs',
            label: 'OBS',
            icon: <VideoIcon size={14} aria-hidden />,
          },
          {
            id: 'traktor',
            label: 'Traktor',
            icon: <HeadphonesIcon size={14} aria-hidden />,
          },
          {
            id: 'icecast',
            label: t('studio:broadcastSetup.otherApp'),
            icon: <RadioIcon size={14} aria-hidden />,
          },
        ]}
        value={software}
        onChange={setSoftware}
      />
      <div key={software}>{renderCredentials()}</div>
      <ConfirmDialog
        isOpen={pendingRotate !== null}
        destructive
        title={
          pendingRotate
            ? credentialCopy(pendingRotate).rotateTitle
            : t('studio:studioGoLiveCredentials.rotateKeyTitle')
        }
        description={
          channelState === 'LIVE'
            ? t('studio:studioGoLiveCredentials.rotateLiveDescription', {
                name: pendingRotate
                  ? credentialCopy(pendingRotate).name
                  : t('studio:studioGoLiveCredentials.streamKeyName'),
              })
            : t('studio:studioGoLiveCredentials.rotateOfflineDescription', {
                name: pendingRotate
                  ? credentialCopy(pendingRotate).name
                  : t('studio:studioGoLiveCredentials.streamKeyName'),
              })
        }
        confirmLabel={t('studio:studioGoLiveCredentials.rotateConfirm')}
        onCancel={() => setPendingRotate(null)}
        onConfirm={() => {
          if (pendingRotate) {
            void rotate(pendingRotate);
          }
        }}
      />
    </StudioPanel>
  );
}
