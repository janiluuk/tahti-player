import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

import { i18n, useTranslation } from '@tahti-player/i18n';
import {
  Button,
  ExternalLink,
  InlineLoader,
  Input,
  MediaArtwork,
  PluginStoreItem,
  SaveButton,
} from '@tahti-player/ui';

import type { BandcampAlbum, SoundcloudTrack } from '../../../api/sources';
import { fetchMeProfile, patchMeProfile } from '../../../api/studio-extras';
import { oauthAdapterFor } from '../../../plugins/import-sources';
import { usePluginInstallStore } from '../../../stores/pluginInstallStore';
import { ConfirmDialog } from '../../ConfirmDialog';
import { PageEmpty } from '../../PageStates';
import { SourceServiceIcon } from '../../SourceServiceIcon';
import type { ServiceAction, ServicePlugin } from '../serviceCatalog';
import { ConfigurableCard } from '../shared';
import { GoogleDriveImport } from './GoogleDriveImport';
import { ServerSetupHelp } from './ServerSetupHelp';

export function OAuthServiceCard({
  plugin,
  action,
}: {
  plugin: ServicePlugin;
  action: Extract<ServiceAction, { kind: 'oauth' }>;
}) {
  const { t } = useTranslation(['web', 'settings']);
  const adapter = useMemo(
    () => oauthAdapterFor(action.integrationId, action.oauthPath),
    [action.integrationId, action.oauthPath],
  );
  const [status, setStatus] = useState<{
    connected: boolean;
    /** Absent while unknown; false only when the API says so. */
    configured?: boolean;
    unavailable?: boolean;
    username?: string | null;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  const [statusTick, setStatusTick] = useState(0);
  const [bandcampImporting, setBandcampImporting] = useState<string | null>(
    null,
  );
  const [profileUrl, setProfileUrl] = useState('');
  const [profileDraft, setProfileDraft] = useState('');
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [bandcampAlbums, setBandcampAlbums] = useState<BandcampAlbum[]>([]);
  const [bandcampBusy, setBandcampBusy] = useState(false);
  const [bandcampMessage, setBandcampMessage] = useState<string | null>(null);
  const [bandcampImportAvailable, setBandcampImportAvailable] = useState(false);
  const [scTracks, setScTracks] = useState<SoundcloudTrack[]>([]);
  const [scBusy, setScBusy] = useState(false);
  const [scMessage, setScMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    adapter
      .checkStatus()
      .then((r) => {
        if (!cancelled) {
          setStatus(r.data);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setStatus({ connected: false, unavailable: true });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [adapter, statusTick]);

  useEffect(() => {
    usePluginInstallStore
      .getState()
      .setInstalled(plugin.id, Boolean(status?.connected));
  }, [plugin.id, status?.connected]);

  useEffect(() => {
    if (adapter.id !== 'bandcamp' || !status?.connected) {
      return;
    }
    let cancelled = false;
    setBandcampBusy(true);
    setBandcampMessage(null);
    adapter
      .listAlbums()
      .then((result) => {
        if (!cancelled) {
          setBandcampAlbums(result.data);
          setBandcampMessage(result.message ?? null);
          setBandcampImportAvailable(result.importAvailable ?? false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setBandcampMessage(
            t('settings:oAuthServiceCardBatch34.bandcampLoadFailed'),
          );
          setBandcampImportAvailable(false);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setBandcampBusy(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [adapter, status?.connected]);

  useEffect(() => {
    if (adapter.id !== 'soundcloud' || !status?.connected) {
      return;
    }
    let cancelled = false;
    adapter
      .listTracks()
      .then((r) => {
        if (cancelled) {
          return;
        }
        setScTracks(r.data);
        if (r.needsReconnect) {
          // The API already dropped the dead token, so re-read the status:
          // the card falls back to Connect instead of an empty track list.
          toast.error(i18n.t('web:toasts.soundcloudExpired'));
          setStatusTick((n) => n + 1);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setScMessage(
            t('settings:oAuthServiceCardBatch34.soundcloudLoadFailed'),
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [adapter, status?.connected]);

  useEffect(() => {
    if (adapter.id !== 'soundcloud') {
      return;
    }
    let cancelled = false;
    fetchMeProfile()
      .then((r) => {
        if (cancelled) {
          return;
        }
        const value = r.data.socialLinks?.soundcloud ?? '';
        setProfileUrl(value);
        setProfileDraft(value);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [adapter]);

  const saveProfileUrl = async () => {
    const value = profileDraft.trim();
    if (!value) {
      return;
    }
    setProfileMsg(null);
    try {
      const profile = await fetchMeProfile();
      const r = await patchMeProfile({
        socialLinks: {
          ...(profile.data.socialLinks ?? {}),
          soundcloud: value,
        },
      });
      if (!r.ok) {
        toast.error(r.error);
        setProfileMsg(r.error);
        return;
      }
      setProfileUrl(value);
      setProfileDraft(value);
      setProfileMsg(t('settings:hearthisCardStates.saved'));
      toast.success(i18n.t('web:toasts.soundcloudProfileSaved'));
    } catch {
      toast.error(i18n.t('web:toasts.soundcloudProfileSaveFailed'));
    }
  };

  const disconnect = async () => {
    setBusy(true);
    try {
      await adapter.disconnect();
      toast.success(
        i18n.t('web:toasts.disconnectedNamed', { name: plugin.name }),
      );
    } catch {
      toast.error(
        i18n.t('web:toasts.couldNotDisconnectNamed', { name: plugin.name }),
      );
    } finally {
      setBusy(false);
      setStatusTick((n) => n + 1);
    }
  };

  const importBandcampAlbum = async (album: BandcampAlbum) => {
    if (adapter.id !== 'bandcamp') {
      return;
    }
    setBandcampImporting(album.id);
    setBandcampMessage(null);
    try {
      const result = await adapter.importAlbum(album);
      const text = result.ok
        ? t('settings:oAuthServiceCardBatch34.importedItems', {
            count: result.count,
          })
        : result.error;
      setBandcampMessage(text);
      (result.ok ? toast.success : toast.error)(text);
    } catch {
      toast.error(i18n.t('web:toasts.bandcampImportFailed'));
    } finally {
      setBandcampImporting(null);
    }
  };

  const importSoundcloud = async (tracks: SoundcloudTrack[], all: boolean) => {
    if (adapter.id !== 'soundcloud') {
      return;
    }
    setScBusy(true);
    try {
      const r = await adapter.importTracks(
        tracks.map((track) => ({ trackId: track.id, title: track.title })),
      );
      const text = r.ok
        ? all
          ? t('settings:oAuthServiceCardBatch34.queuedAll', { count: r.count })
          : t('settings:oAuthServiceCardBatch34.queuedImport', {
              count: r.count,
            })
        : r.error;
      setScMessage(text);
      (r.ok ? toast.success : toast.error)(text);
    } catch {
      toast.error(i18n.t('web:toasts.soundcloudImportFailed'));
    } finally {
      setScBusy(false);
    }
  };

  // Only a definite "no" from the API counts; an unread status still lets
  // the artist try, and the API answers 503 if it really is not set up.
  const notSetUp =
    status !== null && !status.unavailable && status.configured === false;

  return (
    <ConfigurableCard
      title={plugin.name}
      header={(openConfigure) => (
        <PluginStoreItem
          icon={<SourceServiceIcon id={adapter.id} />}
          name={plugin.name}
          author={plugin.author}
          description={plugin.description}
          isInstalled={Boolean(status?.connected)}
          onInstall={() => {
            if (notSetUp) {
              openConfigure();
              return;
            }
            window.location.href = adapter.oauthUrl;
          }}
          labels={{
            install: t('settings:hearthisCardStates.connect'),
            installed: t('library.uploadSourceConnected'),
          }}
        />
      )}
    >
      {status?.connected ? (
        <>
          <p className="text-sm">
            {status.username
              ? t('settings:oAuthServiceCardBatch34.connectedAs', {
                  username: status.username,
                })
              : t('settings:oAuthServiceCardBatch34.connected')}
          </p>
          <Button
            size="sm"
            variant="secondary"
            className="self-start"
            disabled={busy}
            onClick={() => setConfirmDisconnect(true)}
          >
            {busy
              ? t('settings:oAuthServiceCardStates.disconnecting')
              : t('settings:oAuthServiceCardStates.disconnect')}
          </Button>
          {adapter.id === 'mixcloud' && (
            <p className="text-foreground-secondary border-border border-t pt-3 text-sm">
              {t('settings:oAuthServiceCardBatch34.mixcloudHint')}
            </p>
          )}
          {adapter.id === 'google-drive' && (
            <GoogleDriveImport
              adapter={adapter}
              onConnectionLost={() => setStatusTick((n) => n + 1)}
            />
          )}
          {adapter.id === 'bandcamp' && (
            <div className="border-border flex flex-col gap-3 border-t pt-3">
              <p className="text-sm font-medium">
                {t('settings:oAuthServiceCard.yourBandcampDiscography')}
              </p>
              {bandcampBusy ? (
                <InlineLoader
                  label={t('settings:oAuthServiceCard.loadingYourReleases')}
                />
              ) : bandcampAlbums.length === 0 ? (
                <PageEmpty
                  title={
                    bandcampMessage ?? i18n.t('web:batch57.noBandcampReleases')
                  }
                />
              ) : !bandcampImportAvailable ? (
                <p className="text-foreground-secondary text-sm">
                  {bandcampMessage ??
                    t(
                      'settings:oAuthServiceCardBatch34.bandcampImportUnavailable',
                    )}
                </p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {bandcampAlbums.map((album) => (
                    <li
                      key={album.id}
                      className="border-border flex flex-wrap items-center gap-3 rounded-lg border px-3 py-2"
                    >
                      <MediaArtwork
                        size="thumb"
                        src={album.coverUrl}
                        alt={album.title}
                        imageReveal={false}
                        className="border-border shrink-0 rounded border"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium">
                          {album.title}
                        </div>
                        <div className="text-foreground-secondary text-xs">
                          {album.type ?? t('publishToRelease.release')}
                          {album.trackCount != null
                            ? ` · ${t('settings:oAuthServiceCardBatch34.trackCount', { count: album.trackCount })}`
                            : ''}
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={bandcampImporting !== null}
                        onClick={() => void importBandcampAlbum(album)}
                      >
                        {t('settings:oAuthServiceCard.import')}
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
              {bandcampMessage && bandcampAlbums.length > 0 ? (
                <p className="text-foreground-secondary text-xs" role="status">
                  {bandcampMessage}
                </p>
              ) : null}
            </div>
          )}
          {adapter.id === 'soundcloud' && (
            <div className="border-border flex flex-col gap-3 border-t pt-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-medium">
                  {t('settings:oAuthServiceCard.yourSoundcloudTracks')}
                </p>
                {scTracks.length > 0 && (
                  <Button
                    size="sm"
                    disabled={scBusy}
                    onClick={() => void importSoundcloud(scTracks, true)}
                  >
                    {scBusy
                      ? t('settings:oAuthServiceCardLeftovers.importing')
                      : t('settings:oAuthServiceCardLeftovers.importAll', {
                          count: scTracks.length,
                        })}
                  </Button>
                )}
              </div>
              {scTracks.length === 0 ? (
                <PageEmpty title={t('empties.noDownloadableSoundCloud')} />
              ) : (
                <ul className="flex flex-col gap-2">
                  {scTracks.map((track) => (
                    <li
                      key={track.id}
                      className="border-border flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2"
                    >
                      <span className="min-w-0 flex-1 truncate text-sm">
                        {track.title}
                      </span>
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={scBusy}
                        onClick={() => void importSoundcloud([track], false)}
                      >
                        {t('settings:oAuthServiceCard.import')}
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
              {scMessage && (
                <p className="text-foreground-secondary text-xs" role="status">
                  {scMessage}
                </p>
              )}
              <form
                className="contents"
                onSubmit={(event) => {
                  event.preventDefault();
                  void saveProfileUrl();
                }}
              >
                <Input
                  inputMode="url"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  label={t('settings:oAuthServiceCard.soundcloudProfileUrl')}
                  value={profileDraft}
                  onChange={(e) => setProfileDraft(e.target.value)}
                  placeholder="https://soundcloud.com/your-name"
                />
                <div className="flex items-center gap-2">
                  <SaveButton
                    size="sm"
                    disabled={
                      !profileDraft.trim() || profileDraft === profileUrl
                    }
                    label={t('settings:oAuthServiceCard.saveProfileUrl')}
                    type="submit"
                  />
                  {profileMsg && (
                    <p className="text-foreground-secondary text-xs">
                      {profileMsg}
                    </p>
                  )}
                </div>
              </form>
            </div>
          )}
        </>
      ) : (
        <>
          {notSetUp ? (
            <ServerSetupHelp
              integrationId={action.integrationId}
              name={plugin.name}
            />
          ) : status?.unavailable ? (
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-foreground-secondary text-sm">
                {t('settings:oAuthServiceCard.couldNotCheckThisConnection')}
              </p>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setStatusTick((n) => n + 1)}
              >
                {t('settings:oAuthServiceCard.tryAgain')}
              </Button>
            </div>
          ) : (
            <>
              <p className="text-foreground-secondary text-sm">
                {t('settings:oAuthServiceCard.notConnectedYet')}
              </p>
              <Button
                size="sm"
                className="self-start"
                onClick={() => {
                  window.location.href = adapter.oauthUrl;
                }}
              >
                {t('settings:oAuthServiceCardBatch34.connectName', {
                  name: plugin.name,
                })}
              </Button>
            </>
          )}
          {!notSetUp && action.instructionsHref && action.instructionsLabel && (
            <ExternalLink href={action.instructionsHref} className="text-sm">
              {action.instructionsLabel} →
            </ExternalLink>
          )}
        </>
      )}
      <ConfirmDialog
        destructive
        isOpen={confirmDisconnect}
        title={t('settings:oAuthServiceCardLabels.disconnectName', {
          name: plugin.name,
        })}
        description={t('settings:oAuthServiceCard.tahtiForgetsTheSavedSign')}
        confirmLabel={t('settings:oAuthServiceCard.disconnect')}
        onCancel={() => setConfirmDisconnect(false)}
        onConfirm={() => {
          setConfirmDisconnect(false);
          void disconnect();
        }}
      />
    </ConfigurableCard>
  );
}
