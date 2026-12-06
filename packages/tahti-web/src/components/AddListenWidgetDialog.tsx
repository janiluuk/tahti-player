import { Link } from '@tanstack/react-router';
import {
  ArrowLeftIcon,
  ChevronDownIcon,
  ListMusicIcon,
  PlusIcon,
} from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

import { useTranslation, type TFunction } from '@tahti-player/i18n';
import { Button, ButtonAnchor, Dialog, Input, Tooltip } from '@tahti-player/ui';

import { fetchSpotifyArtistProfile } from '../api/distribution';
import { fetchConnectionStatus, oauthStartUrl } from '../api/sources/catalog';
import type { IntegrationId } from '../api/sources/catalog';
import {
  fetchSoundcloudPlaylists,
  resolveSoundcloudPlaylist,
} from '../api/sources/soundcloud';
import {
  fetchSpotifyListenConnection,
  fetchSpotifyListenPlaylists,
  fetchSpotifyPlaylistMeta,
  spotifyListenOAuthStartUrl,
} from '../api/sources/spotify-listen';
import { fetchMeProfile } from '../api/studio-extras';
import {
  fetchHearthisUserSets,
  LISTENER_WIDGET_TYPES,
  resolveHearthisPageEmbedUrl,
  resolveListenerWidgetInput,
  type ListenerWidgetType,
} from '../content/listenerWidgets';
import { markListenConnectReturn } from '../lib/listenConnectReturn';
import { isHttpUrl } from '../lib/parseRss';
import { useAuthStore } from '../stores/authStore';
import {
  listenBlockLabel,
  useListenerWidgetsStore,
} from '../stores/listenerWidgetsStore';
import { SourceServiceIcon } from './SourceServiceIcon';

type OwnPlaylist = {
  id: string;
  title: string;
  url: string;
  count?: number;
};

type ConnectState = {
  connected: boolean;
  configured: boolean;
  oauthUrl: string | null;
};

const ListenAddonsPanel = lazy(() =>
  import('./ListenAddonsPanel').then((m) => ({
    default: m.ListenAddonsPanel,
  })),
);

const ICON_ID: Record<string, IntegrationId> = {
  soundcloud: 'soundcloud',
  spotify: 'spotify',
  hearthis: 'hearthis',
  bandcamp: 'bandcamp',
  mikseri: 'mikseri',
  youtube: 'url',
};

/** Sources that can list the listener's own playlists / sets — show those
 * first; paste URL stays as a fallback. Other sources open on paste. */
const PICK_FIRST = new Set(['spotify', 'soundcloud', 'hearthis']);

async function loadConnectState(typeId: string): Promise<ConnectState | null> {
  if (typeId === 'spotify') {
    const status = await fetchSpotifyListenConnection();
    return {
      connected: status.connected,
      configured: status.configured,
      oauthUrl: status.configured ? spotifyListenOAuthStartUrl() : null,
    };
  }
  if (typeId === 'soundcloud') {
    const { data } = await fetchConnectionStatus('soundcloud');
    return {
      connected: Boolean(data.connected),
      configured: data.configured !== false,
      oauthUrl:
        data.configured !== false
          ? oauthStartUrl('/api/me/soundcloud/oauth/start')
          : null,
    };
  }
  return null;
}

async function loadOwnPlaylists(
  typeId: string,
  t: TFunction<['web', 'listen']>,
): Promise<OwnPlaylist[]> {
  if (typeId === 'spotify') {
    const rows: OwnPlaylist[] = [];
    try {
      const playlists = await fetchSpotifyListenPlaylists();
      for (const playlist of playlists) {
        if (!playlist.permalinkUrl) {
          continue;
        }
        rows.push({
          id: playlist.id,
          title: playlist.title,
          url: playlist.permalinkUrl,
          count: playlist.trackCount,
        });
      }
    } catch {
      /* not connected or API error — artist row may still show */
    }
    try {
      const { data } = await fetchSpotifyArtistProfile();
      const profile = data.profile;
      if (profile?.artistId) {
        rows.unshift({
          id: `artist-${profile.artistId}`,
          title: profile.name || t('listen:addListenWidgetSpotify.yourArtist'),
          url: `https://open.spotify.com/artist/${encodeURIComponent(profile.artistId)}`,
        });
      }
    } catch {
      /* ignore */
    }
    return rows;
  }
  if (typeId === 'soundcloud') {
    const status = await fetchConnectionStatus('soundcloud');
    if (!status.data.connected) {
      return [];
    }
    const playlists = await fetchSoundcloudPlaylists();
    return playlists
      .filter((playlist) => playlist.permalinkUrl)
      .map((playlist) => ({
        id: playlist.id,
        title: playlist.title,
        url: playlist.permalinkUrl ?? '',
        count: playlist.trackCount,
      }));
  }
  if (typeId === 'hearthis') {
    const profile = await fetchMeProfile();
    const handle = profile.data.socialLinks?.hearthisAt ?? '';
    if (!handle) {
      return [];
    }
    const sets = await fetchHearthisUserSets(handle);
    return (sets ?? []).map((set) => ({
      id: set.id,
      title: set.title,
      url: set.pageUrl,
      count: set.trackCount,
    }));
  }
  return [];
}

async function resolvePastedTitle(
  typeId: string,
  url: string,
): Promise<string | null> {
  if (typeId === 'spotify') {
    const meta = await fetchSpotifyPlaylistMeta(url);
    return meta?.title ?? null;
  }
  if (typeId === 'soundcloud') {
    try {
      const playlist = await resolveSoundcloudPlaylist(url);
      return playlist.title || null;
    } catch {
      return null;
    }
  }
  return null;
}

type OauthReturn = { service: ListenerWidgetType; status: string };

function readOauthReturn(): OauthReturn | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const params = new URLSearchParams(window.location.search);
  const spotify = params.get('spotify');
  const sc = params.get('sc');
  const id = spotify ? 'spotify' : sc ? 'soundcloud' : null;
  const service = LISTENER_WIDGET_TYPES.find((entry) => entry.id === id);
  if (!service) {
    return null;
  }
  return { service, status: (spotify ?? sc) as string };
}

function oauthReturnError(
  status: string,
  service: string,
  t: TFunction<['web', 'listen']>,
): string | null {
  if (status === 'connected') {
    return null;
  }
  return status === 'login'
    ? t('listen:addListenWidget.connectLogin', { service })
    : t('listen:addListenWidget.connectFailed', { service });
}

function clearOauthReturnParams() {
  if (typeof window === 'undefined') {
    return;
  }
  const url = new URL(window.location.href);
  if (!url.searchParams.has('spotify') && !url.searchParams.has('sc')) {
    return;
  }
  url.searchParams.delete('spotify');
  url.searchParams.delete('sc');
  window.history.replaceState(
    {},
    '',
    `${url.pathname}${url.search}${url.hash}`,
  );
}

/** Listen header: add a playlist from an outside service as its own Listen
 * row. For Spotify, SoundCloud and hearthis.at, connect (or link a handle)
 * once then tap a playlist/set to add it; paste stays as a fallback for
 * every source, with auto-filled row names where the service can resolve
 * them. */
export function AddListenWidgetDialog() {
  const { t } = useTranslation(['web', 'listen']);
  const signedIn = useAuthStore((s) => Boolean(s.user));
  const addInstance = useListenerWidgetsStore((s) => s.addInstance);
  const hiddenListenBlockIds = useListenerWidgetsStore(
    (s) => s.hiddenListenBlockIds,
  );
  const showListenBlock = useListenerWidgetsStore((s) => s.showListenBlock);
  const instances = useListenerWidgetsStore((s) => s.instances);
  const [isOpen, setIsOpen] = useState(false);
  const [view, setView] = useState<'services' | 'playlist' | 'addons'>(
    'services',
  );
  const [type, setType] = useState<ListenerWidgetType | null>(null);
  const [url, setUrl] = useState('');
  const [label, setLabel] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [own, setOwn] = useState<OwnPlaylist[] | null>(null);
  const [connect, setConnect] = useState<ConnectState | null>(null);
  const [filter, setFilter] = useState('');
  const [pasteOpen, setPasteOpen] = useState(false);

  useEffect(() => {
    const returned = readOauthReturn();
    if (!returned || (!signedIn && returned.status === 'connected')) {
      return;
    }
    clearOauthReturnParams();
    const failure = oauthReturnError(returned.status, returned.service.name, t);
    setType(returned.service);
    setPasteOpen(Boolean(failure));
    setError(failure);
    setView('playlist');
    setIsOpen(true);
  }, [signedIn, t]);

  useEffect(() => {
    if (!type || !signedIn) {
      setOwn(null);
      setConnect(null);
      return;
    }
    let cancelled = false;
    setOwn(null);
    setConnect(null);
    void loadConnectState(type.id)
      .catch(() => null)
      .then((state) => {
        if (!cancelled) {
          setConnect(state);
        }
      });
    void loadOwnPlaylists(type.id, t)
      .catch(() => [])
      .then((list) => {
        if (!cancelled) {
          setOwn(list);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [type, signedIn, t]);

  const filteredOwn = useMemo(() => {
    if (!own) {
      return null;
    }
    const q = filter.trim().toLowerCase();
    if (!q) {
      return own;
    }
    return own.filter((playlist) => playlist.title.toLowerCase().includes(q));
  }, [own, filter]);

  const close = () => {
    setIsOpen(false);
    setView('services');
    setType(null);
    setUrl('');
    setLabel('');
    setError(null);
    setFilter('');
    setPasteOpen(false);
  };

  const pickService = (next: ListenerWidgetType) => {
    setType(next);
    setUrl('');
    setLabel('');
    setError(null);
    setFilter('');
    setPasteOpen(!PICK_FIRST.has(next.id));
    setView('playlist');
  };

  const addFromResolved = async (
    inputUrl: string,
    nameHint: string,
  ): Promise<boolean> => {
    if (!type) {
      return false;
    }
    setAdding(true);
    setError(null);
    try {
      let resolved = resolveListenerWidgetInput(type.id, inputUrl);
      if (
        !resolved.ok &&
        type.id === 'hearthis' &&
        isHttpUrl(inputUrl.trim())
      ) {
        const embedUrl = await resolveHearthisPageEmbedUrl(inputUrl.trim());
        if (embedUrl) {
          resolved = resolveListenerWidgetInput(type.id, embedUrl);
        }
      }
      if (!resolved.ok) {
        setError(resolved.error);
        return false;
      }
      let name = nameHint.trim() || label.trim();
      if (!name && PICK_FIRST.has(type.id)) {
        const auto = await resolvePastedTitle(type.id, inputUrl);
        if (auto) {
          name = auto;
        }
      }
      name = name || type.name;
      addInstance(type.id, resolved.input, name);
      toast.success(t('listen:addListenWidget.added', { name }));
      close();
      return true;
    } finally {
      setAdding(false);
    }
  };

  const addFromPaste = async () => {
    if (!type || !url.trim()) {
      return;
    }
    await addFromResolved(url, label);
  };

  const addFromOwn = async (playlist: OwnPlaylist) => {
    await addFromResolved(playlist.url, playlist.title);
  };

  const listFirst = type ? PICK_FIRST.has(type.id) : false;
  const ownList = own ?? [];
  const hasOwn = ownList.length > 0;
  const loadingOwn = listFirst && signedIn && own === null;
  const showPaste = !listFirst || pasteOpen || (!hasOwn && !loadingOwn);
  const emptyOwn =
    listFirst && signedIn && own !== null && !hasOwn && connect?.connected;

  return (
    <>
      <Tooltip content={t('listen:addListenWidget.open')} side="top">
        <Button
          size="icon"
          variant="secondary"
          onClick={() => setIsOpen(true)}
          aria-label={t('listen:addListenWidget.open')}
          data-testid="add-listen-widget"
          className="md:w-auto md:gap-2 md:px-4"
        >
          <PlusIcon size={17} aria-hidden />
          <span aria-hidden className="hidden md:inline">
            {t('listen.addWidget')}
          </span>
        </Button>
      </Tooltip>
      <Dialog.Root isOpen={isOpen} onClose={close} className="max-w-xl">
        {view === 'services' ? (
          <>
            <Dialog.Title>{t('listen:addListenWidget.title')}</Dialog.Title>
            <Dialog.Description>
              {t('listen:addListenWidget.chooseService')}
            </Dialog.Description>
            {hiddenListenBlockIds.length > 0 ? (
              <section
                className="mt-4 flex flex-col gap-2"
                data-testid="add-listen-widget-hidden"
              >
                <h3 className="text-foreground-secondary text-xs font-semibold tracking-wide uppercase">
                  {t('listen:listenLayout.hiddenSections')}
                </h3>
                <ul className="flex flex-col gap-1">
                  {hiddenListenBlockIds.map((id) => {
                    const name = listenBlockLabel(id, instances);
                    return (
                      <li key={id}>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => showListenBlock(id)}
                        >
                          {t('listen:listenLayout.addBack', { label: name })}
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ) : null}
            <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {LISTENER_WIDGET_TYPES.map((service) => (
                <li key={service.id}>
                  <Button
                    variant="secondary"
                    size="flexible"
                    className="flex w-full items-center gap-2 p-2 text-left"
                    onClick={() => pickService(service)}
                    data-testid={`add-listen-widget-service-${service.id}`}
                  >
                    <span className="size-8 shrink-0 overflow-hidden rounded">
                      <SourceServiceIcon id={ICON_ID[service.id] ?? 'url'} />
                    </span>
                    <span className="truncate text-sm font-semibold">
                      {service.name}
                    </span>
                  </Button>
                </li>
              ))}
            </ul>
            {signedIn ? (
              <Button
                variant="text"
                size="sm"
                className="mt-3"
                onClick={() => setView('addons')}
              >
                {t('listen:addListenWidget.allAddons')}
              </Button>
            ) : null}
          </>
        ) : view === 'addons' ? (
          <>
            <Dialog.Title>
              {t('listen:addListenWidget.allAddonsTitle')}
            </Dialog.Title>
            <Button
              variant="text"
              size="sm"
              className="self-start"
              onClick={() => setView('services')}
            >
              <ArrowLeftIcon size={14} aria-hidden />
              {t('listen:addListenWidget.back')}
            </Button>
            <div className="mt-2 flex flex-col gap-3">
              <Suspense fallback={null}>
                <ListenAddonsPanel initialTab="available" compact />
              </Suspense>
            </div>
          </>
        ) : type ? (
          <>
            <Dialog.Title>
              {type.id === 'spotify'
                ? t('listen:addListenWidgetSpotify.title')
                : t('listen:addListenWidget.fromService', {
                    service: type.name,
                  })}
            </Dialog.Title>
            <Button
              variant="text"
              size="sm"
              className="self-start"
              onClick={() => setView('services')}
            >
              <ArrowLeftIcon size={14} aria-hidden />
              {t('listen:addListenWidget.back')}
            </Button>
            <div className="mt-2 flex flex-col gap-3">
              {listFirst && !signedIn ? (
                <p
                  className="text-foreground-secondary text-sm"
                  data-testid="add-listen-widget-signin"
                >
                  {t('listen:addListenWidget.signInHint', {
                    service: type.name,
                  })}{' '}
                  <Link to="/login" className="underline" onClick={close}>
                    {t('listen:addListenWidget.signIn')}
                  </Link>
                </p>
              ) : null}
              {loadingOwn ? (
                <p
                  role="status"
                  className="text-foreground-secondary text-sm"
                  data-testid="add-listen-widget-loading"
                >
                  {t('listen:addListenWidget.loadingPlaylists', {
                    service: type.name,
                  })}
                </p>
              ) : null}
              {emptyOwn ? (
                <p
                  className="text-foreground-secondary text-sm"
                  data-testid="add-listen-widget-empty"
                >
                  {t('listen:addListenWidget.noPlaylists', {
                    service: type.name,
                  })}
                </p>
              ) : null}
              {listFirst && signedIn && connect && !connect.connected ? (
                <div
                  className="flex flex-col gap-2"
                  data-testid="add-listen-widget-connect"
                >
                  <p className="text-foreground-secondary text-sm">
                    {t('listen:addListenWidget.connectHint', {
                      service: type.name,
                    })}
                  </p>
                  {connect.oauthUrl ? (
                    <ButtonAnchor
                      href={connect.oauthUrl}
                      onClick={() => markListenConnectReturn(type.id)}
                      data-testid="add-listen-widget-connect-link"
                    >
                      {t('listen:addListenWidget.connect', {
                        service: type.name,
                      })}
                    </ButtonAnchor>
                  ) : (
                    <p className="text-foreground-secondary text-sm">
                      {t('listen:addListenWidget.notConfigured', {
                        service: type.name,
                      })}
                    </p>
                  )}
                </div>
              ) : null}

              {listFirst && hasOwn ? (
                <section className="flex flex-col gap-1">
                  <h3 className="text-foreground-secondary text-xs font-semibold tracking-wide uppercase">
                    {type.id === 'spotify'
                      ? t('listen:addListenWidgetSpotify.yourPlaylists')
                      : t('listen:addListenWidget.yourPlaylists', {
                          service: type.name,
                        })}
                  </h3>
                  {ownList.length > 6 ? (
                    <Input
                      label={t('listen:addListenWidget.filterPlaylists')}
                      value={filter}
                      onChange={(event) => setFilter(event.target.value)}
                      data-testid="add-listen-widget-filter"
                    />
                  ) : null}
                  <ul
                    className="flex max-h-56 flex-col gap-1 overflow-y-auto"
                    data-testid="add-listen-widget-own"
                  >
                    {(filteredOwn ?? []).map((playlist) => (
                      <li key={playlist.id}>
                        <Button
                          variant="text"
                          size="flexible"
                          disabled={adding}
                          className="flex w-full items-center gap-2 px-2 py-1.5 text-left"
                          onClick={() => void addFromOwn(playlist)}
                        >
                          <ListMusicIcon size={16} aria-hidden />
                          <span className="min-w-0 flex-1 truncate text-sm">
                            {playlist.title}
                          </span>
                          {playlist.count !== undefined ? (
                            <span className="text-foreground-secondary text-xs">
                              {t('listen:addListenWidget.trackCount', {
                                count: playlist.count,
                              })}
                            </span>
                          ) : null}
                        </Button>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}

              {listFirst && hasOwn ? (
                <Button
                  variant="text"
                  size="sm"
                  className="self-start"
                  aria-expanded={pasteOpen}
                  onClick={() => setPasteOpen((open) => !open)}
                  data-testid="add-listen-widget-paste-toggle"
                >
                  <ChevronDownIcon
                    size={14}
                    aria-hidden
                    className={pasteOpen ? 'rotate-180' : undefined}
                  />
                  {t('listen:addListenWidget.orPaste')}
                </Button>
              ) : null}

              {showPaste ? (
                <>
                  <Input
                    label={
                      type.id === 'spotify'
                        ? t('listen:addListenWidgetSpotify.link')
                        : t('listen:addListenWidget.playlistUrl')
                    }
                    placeholder={type.placeholder}
                    value={url}
                    onChange={(event) => {
                      setUrl(event.target.value);
                      setError(null);
                    }}
                    data-testid="add-listen-widget-url"
                  />
                  <p className="text-foreground-secondary text-xs">
                    {t('listen:addListenWidget.example', {
                      example: type.placeholder,
                    })}
                  </p>
                  <Input
                    label={t('listen:addListenWidget.rowName')}
                    placeholder={type.name}
                    value={label}
                    onChange={(event) => setLabel(event.target.value)}
                  />
                  {error ? (
                    <p role="alert" className="text-accent-red-strong text-sm">
                      {error}
                    </p>
                  ) : null}
                  {!listFirst && own && own.length > 0 ? (
                    <section className="flex flex-col gap-1">
                      <h3 className="text-foreground-secondary text-xs font-semibold tracking-wide uppercase">
                        {t('listen:addListenWidget.yourPlaylists', {
                          service: type.name,
                        })}
                      </h3>
                      <ul
                        className="flex max-h-56 flex-col gap-1 overflow-y-auto"
                        data-testid="add-listen-widget-own"
                      >
                        {own.map((playlist) => (
                          <li key={playlist.id}>
                            <Button
                              variant="text"
                              size="flexible"
                              disabled={adding}
                              className="flex w-full items-center gap-2 px-2 py-1.5 text-left"
                              onClick={() => void addFromOwn(playlist)}
                            >
                              <ListMusicIcon size={16} aria-hidden />
                              <span className="min-w-0 flex-1 truncate text-sm">
                                {playlist.title}
                              </span>
                              {playlist.count !== undefined ? (
                                <span className="text-foreground-secondary text-xs">
                                  {t('listen:addListenWidget.trackCount', {
                                    count: playlist.count,
                                  })}
                                </span>
                              ) : null}
                            </Button>
                          </li>
                        ))}
                      </ul>
                    </section>
                  ) : null}
                  <div className="flex justify-end gap-2 pt-2">
                    <Button variant="secondary" onClick={close}>
                      {t('actions.cancel')}
                    </Button>
                    <Button
                      onClick={() => void addFromPaste()}
                      disabled={adding || !url.trim()}
                      data-testid="add-listen-widget-submit"
                    >
                      <PlusIcon size={16} aria-hidden />
                      {t('listen:addListenWidget.add')}
                    </Button>
                  </div>
                </>
              ) : (
                <div className="flex justify-end gap-2 pt-2">
                  <Button variant="secondary" onClick={close}>
                    {t('actions.cancel')}
                  </Button>
                </div>
              )}
            </div>
          </>
        ) : null}
      </Dialog.Root>
    </>
  );
}
