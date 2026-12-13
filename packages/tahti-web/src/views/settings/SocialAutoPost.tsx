import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { useTranslation, type ParseKeys } from '@tahti-player/i18n';
import {
  Badge,
  Button,
  InlineError,
  Input,
  SaveButton,
  Toggle,
} from '@tahti-player/ui';

import {
  disconnectSocial,
  fetchSocialAutoPost,
  saveBluesky,
  saveMastodon,
  type SocialAutoPostPlatform,
  type SocialAutoPostSettings,
  type SocialPlatformStatus,
} from '../../api/social-autopost';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { HelpTitle } from '../../components/HelpTitle';
import { PageError } from '../../components/PageStates';
import { settingsT } from '../../lib/webT';
import { showOAuthPlatform, SocialOAuthPlatform } from './SocialOAuthPlatform';
import { SocialPostNow } from './SocialPostNow';

const PLATFORMS: Record<
  SocialAutoPostPlatform,
  {
    name: string;
    accountLabel: ParseKeys<['web', 'settings']>;
    accountPlaceholder: string;
    secretLabel: ParseKeys<['web', 'settings']>;
    templateMax: number;
  }
> = {
  mastodon: {
    name: 'Mastodon',
    accountLabel: 'settings:socialAutoPostBatch30.instanceUrl',
    accountPlaceholder: 'https://mastodon.social',
    secretLabel: 'settings:socialAutoPostBatch30.accessToken',
    templateMax: 500,
  },
  bluesky: {
    name: 'Bluesky',
    accountLabel: 'settings:socialAutoPostBatch30.handle',
    accountPlaceholder: 'you.bsky.social',
    secretLabel: 'settings:socialAutoPostBatch30.appPassword',
    templateMax: 300,
  },
};

function PlatformForm({
  platform,
  status,
  onChanged,
}: {
  platform: SocialAutoPostPlatform;
  status: SocialPlatformStatus;
  onChanged: (settings: SocialAutoPostSettings | null) => void;
}) {
  const { t } = useTranslation(['web', 'settings']);
  const copy = PLATFORMS[platform];
  const [account, setAccount] = useState(status.accountLabel ?? '');
  const [secret, setSecret] = useState('');
  const [onRelease, setOnRelease] = useState(status.onReleasePublished);
  const [onLive, setOnLive] = useState(status.onChannelLive);
  const [template, setTemplate] = useState(status.postTemplate);
  const [saving, setSaving] = useState(false);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = () => {
    setSaving(true);
    setError(null);
    const triggers = {
      onReleasePublished: onRelease,
      onChannelLive: onLive,
      postTemplate: template.trim() || undefined,
    };
    const request =
      platform === 'mastodon'
        ? saveMastodon({
            ...triggers,
            instanceUrl: account.trim(),
            accessToken: secret.trim() || undefined,
          })
        : saveBluesky({
            ...triggers,
            handle: account.trim(),
            appPassword: secret.trim() || undefined,
          });
    void request.then((result) => {
      setSaving(false);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSecret('');
      toast.success(
        status.connected
          ? t('settings:socialAutoPostBatch30.settingsSaved', {
              name: copy.name,
            })
          : t('settings:socialAutoPostBatch30.connected', { name: copy.name }),
      );
      onChanged(result.data);
    });
  };

  const disconnect = () => {
    setConfirmDisconnect(false);
    void disconnectSocial(platform).then((result) => {
      if (!result.ok) {
        setError(result.error);
        return;
      }
      toast.success(
        t('settings:socialAutoPostBatch30.disconnected', { name: copy.name }),
      );
      onChanged(null);
    });
  };

  const canSave =
    account.trim().length > 0 && (status.connected || secret.trim().length > 0);

  return (
    <section
      className="border-border flex flex-col gap-3 rounded-lg border p-4"
      aria-label={copy.name}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{copy.name}</h3>
        <Badge variant="pill" color={status.connected ? 'green' : 'secondary'}>
          {status.connected
            ? settingsT()('templateText.connectedAs', {
                name: status.accountLabel ?? copy.name,
              })
            : t('settings:socialAutoPostBatch30.notConnected')}
        </Badge>
      </div>
      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            label={t(copy.accountLabel)}
            value={account}
            placeholder={copy.accountPlaceholder}
            onChange={(event) => setAccount(event.target.value)}
          />
          <Input
            label={t(copy.secretLabel)}
            type="password"
            autoComplete="off"
            value={secret}
            placeholder={
              status.connected
                ? t('settings:socialAutoPostBatch30.leaveBlankToKeep')
                : ''
            }
            onChange={(event) => setSecret(event.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-4">
          <Toggle
            label={t('settings:socialAutoPost.postNewReleases')}
            checked={onRelease}
            onChange={setOnRelease}
          />
          <Toggle
            label={t('settings:socialAutoPost.postWhenIGoLive')}
            checked={onLive}
            onChange={setOnLive}
          />
        </div>
        <Input
          label={t('settings:socialAutoPost.postText')}
          help={`${t('settings:socialAutoPostBatch30.fillsInPlaceholders')} ${
            status.connected
              ? t('settings:socialAutoPostBatch30.notifyOnFailure', {
                  name: copy.name,
                })
              : t('settings:socialAutoPostBatch30.connectingPostsTest', {
                  name: copy.name,
                })
          }`}
          value={template}
          maxLength={copy.templateMax}
          onChange={(event) => setTemplate(event.target.value)}
        />
        {error ? <InlineError>{error}</InlineError> : null}
        <div className="flex flex-wrap justify-end gap-2">
          {status.connected ? (
            <Button
              size="sm"
              variant="secondary"
              intent="danger"
              onClick={() => setConfirmDisconnect(true)}
            >
              {t('settings:socialAutoPost.disconnect')}
            </Button>
          ) : null}
          <SaveButton
            label={
              status.connected
                ? t('settings:socialAutoPostBatch30.save')
                : t('settings:socialAutoPostBatch30.connectName', {
                    name: copy.name,
                  })
            }
            saving={saving}
            disabled={saving || !canSave}
            type="submit"
          />
        </div>
      </form>
      <ConfirmDialog
        destructive
        isOpen={confirmDisconnect}
        title={t('settings:socialAutoPostLabels.disconnectName', {
          name: copy.name,
        })}
        description={t(
          'settings:socialAutoPost.tahtiForgetsTheSavedCredentials',
        )}
        confirmLabel={t('settings:socialAutoPost.disconnect')}
        onCancel={() => setConfirmDisconnect(false)}
        onConfirm={disconnect}
      />
    </section>
  );
}

export function SocialAutoPost() {
  const { t } = useTranslation(['web', 'settings']);
  const [settings, setSettings] = useState<SocialAutoPostSettings | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [version, setVersion] = useState(0);

  const load = () => {
    void fetchSocialAutoPost().then((result) => {
      setSettings(result.data);
      setLoaded(true);
      setVersion((current) => current + 1);
    });
  };

  useEffect(load, []);

  const onChanged = (next: SocialAutoPostSettings | null) => {
    if (next) {
      setSettings(next);
      setVersion((current) => current + 1);
    } else {
      load();
    }
  };

  if (!loaded) {
    return null;
  }
  if (!settings) {
    return (
      <PageError
        title={t('loadErrors.couldNotLoadAutoPostingSettings')}
        onRetry={() => {
          setLoaded(false);
          load();
        }}
      />
    );
  }

  return (
    <div className="flex flex-col gap-3" data-testid="social-autopost">
      <HelpTitle
        as="h2"
        title={t('settings:socialAutoPost.autoPost')}
        help={t('settings:socialAutoPost.postToYourOwnAccounts')}
      />
      {(['mastodon', 'bluesky'] as const).map((platform) => (
        <PlatformForm
          key={`${platform}-${version}`}
          platform={platform}
          status={settings[platform]}
          onChanged={onChanged}
        />
      ))}
      {(['twitter', 'instagram'] as const).map((platform) => {
        const status = settings[platform];
        return showOAuthPlatform(status) ? (
          <SocialOAuthPlatform
            key={`${platform}-${version}`}
            platform={platform}
            status={status}
            onChanged={onChanged}
          />
        ) : null;
      })}
      <SocialPostNow settings={settings} />
    </div>
  );
}
