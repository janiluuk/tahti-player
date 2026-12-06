import type { TFunction } from '@tahti-player/i18n';

import { listenT, webT } from '../lib/webT';

/** Listener widgets — pluggable, app-store-style embeds that play content
 * from an external platform inline on the Listen page, using that
 * platform's own official embedded player (SoundCloud's Widget API,
 * Spotify's playlist embed, YouTube's IFrame Player API, hearthis.at's
 * iframe widget, and Bandcamp's EmbeddedPlayer). This is deliberately not a
 * port of
 * Nuclear desktop's StreamProvider plugin system (search/resolve/stream
 * through a sandboxed plugin host) — a browser can't proxy audio out of
 * SoundCloud/YouTube without violating their ToS, so "playing" their
 * content here means embedding the real widget, the same way any website
 * legitimately does.
 */

export type ListenerWidgetTypeId =
  'soundcloud' | 'spotify' | 'youtube' | 'hearthis' | 'bandcamp' | 'mikseri';

export type ListenerWidgetType = {
  id: ListenerWidgetTypeId;
  name: string;
  author: string;
  description: string;
  category: string;
  placeholder: string;
  helpText: string;
  /** Height for the embedded iframe — SoundCloud tracks/playlists and
   * YouTube videos read at very different aspect ratios. */
  embedHeight: number;
  /** Turns a pasted URL into an embeddable player src, or null if the
   * input isn't a recognized URL shape for this platform. */
  toEmbedUrl: (input: string) => string | null;
};

function soundcloudEmbedUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!/^https:\/\/(www\.)?soundcloud\.com\/\S+/i.test(trimmed)) {
    return null;
  }
  const params = new URLSearchParams({
    url: trimmed,
    color: '%23ff5500',
    auto_play: 'false',
    show_user: 'true',
    show_reposts: 'false',
    visual: 'false',
  });
  return `https://w.soundcloud.com/player/?${params.toString()}`;
}

// Unlike SoundCloud/YouTube/Spotify, Bandcamp's embed iframe can't be
// derived from a plain track/album page URL — it needs the numeric
// track/album id Bandcamp's own "Share/Embed" panel encodes into the
// generated `bandcamp.com/EmbeddedPlayer/...` link. Same shape as
// hearthisEmbedUrl below: accept the platform's own embed-ready URL rather
// than pretending to resolve one client-side.
function bandcampEmbedUrl(input: string): string | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\./, '').toLowerCase();
  if (host !== 'bandcamp.com' || !url.pathname.startsWith('/EmbeddedPlayer/')) {
    return null;
  }
  return url.toString();
}

const MIKSERI_EMBED_TYPES = new Set([
  '1',
  '2',
  '5',
  '8',
  '9',
  '11',
  '12',
  '14',
  '15',
]);

export function mikseriMajorGenres(t: TFunction<['web', 'listen']>) {
  return [
    { id: '0', label: t('listen:listenerWidgets.allGenres') },
    { id: '2', label: t('listen:listenerWidgets.bluesJazz') },
    { id: '3', label: t('listen:listenerWidgets.funk') },
    { id: '4', label: t('listen:listenerWidgets.hipHopRap') },
    { id: '5', label: t('listen:listenerWidgets.metal') },
    { id: '6', label: t('listen:listenerWidgets.popRock') },
    { id: '9', label: t('listen:listenerWidgets.soulRB') },
    { id: '8', label: t('listen:listenerWidgets.electronic') },
    { id: '10', label: t('listen:listenerWidgets.alternative') },
    { id: '11', label: t('listen:listenerWidgets.other') },
  ] as const;
}

// Song pages are /artists/<artist>/<song>/<id>/. Artist pages also carry a
// numeric id (/artists/<name>.<id>.php, /artists/?id=<id>), so a looser
// "path ends in digits" rule would embed an artist id as a track.
const MIKSERI_SONG_PAGE_PATH = /^\/artists\/[^/]+\/[^/]+\/(\d+)\/?$/;

export function mikseriEmbedUrl(input: string): string | null {
  const trimmed = input.trim();
  if (/^\d+$/.test(trimmed)) {
    return `https://www.mikseri.net/embed/?type=1&parameter=${trimmed}`;
  }
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\./, '').toLowerCase();
  if (host !== 'mikseri.net') {
    return null;
  }
  if (url.pathname === '/embed/' || url.pathname === '/embed') {
    const type = url.searchParams.get('type');
    const parameter = url.searchParams.get('parameter');
    if (!type || !parameter || !MIKSERI_EMBED_TYPES.has(type)) {
      return null;
    }
    return `https://www.mikseri.net/embed/?type=${encodeURIComponent(type)}&parameter=${encodeURIComponent(parameter)}`;
  }
  const trackId = url.pathname.match(MIKSERI_SONG_PAGE_PATH)?.[1];
  if (trackId) {
    return `https://www.mikseri.net/embed/?type=1&parameter=${trackId}`;
  }
  return null;
}

export function mikseriTrackEmbedUrl(input: string): string | null {
  const embedUrl = mikseriEmbedUrl(input);
  if (!embedUrl) {
    return null;
  }
  return new URL(embedUrl).searchParams.get('type') === '1' ? embedUrl : null;
}

export function mikseriChartEmbedUrl(
  chart: 'top40' | 'weekly' | 'promoted' | 'listataivas',
  genreId = '0',
): string {
  const config = {
    top40: ['5', `0-${genreId}-1`],
    weekly: ['11', '0'],
    promoted: ['12', '0'],
    listataivas: ['15', '0'],
  } as const;
  const [type, parameter] = config[chart];
  return `https://www.mikseri.net/embed/?type=${type}&parameter=${parameter}`;
}

export function soundcloudProfileUrl(input: string): string | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\./, '').toLowerCase();
  const pathParts = url.pathname.split('/').filter(Boolean);
  if (
    host !== 'soundcloud.com' ||
    pathParts.length !== 1 ||
    url.search ||
    url.hash
  ) {
    return null;
  }
  return `https://soundcloud.com/${pathParts[0]}`;
}

function youtubeIds(input: string): {
  videoId: string | null;
  playlistId: string | null;
} {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return { videoId: null, playlistId: null };
  }
  const host = url.hostname.replace(/^www\./, '');
  if (host === 'youtu.be') {
    return { videoId: url.pathname.slice(1) || null, playlistId: null };
  }
  if (host === 'youtube.com' || host === 'm.youtube.com') {
    const playlistId = url.searchParams.get('list');
    if (url.pathname === '/watch') {
      return { videoId: url.searchParams.get('v'), playlistId };
    }
    if (url.pathname.startsWith('/embed/')) {
      return { videoId: url.pathname.split('/')[2] ?? null, playlistId };
    }
    if (url.pathname === '/playlist') {
      return { videoId: null, playlistId };
    }
  }
  return { videoId: null, playlistId: null };
}

function youtubeEmbedUrl(input: string): string | null {
  const { videoId, playlistId } = youtubeIds(input);
  if (videoId) {
    return playlistId
      ? `https://www.youtube-nocookie.com/embed/${videoId}?list=${playlistId}`
      : `https://www.youtube-nocookie.com/embed/${videoId}`;
  }
  if (playlistId) {
    return `https://www.youtube-nocookie.com/embed/videoseries?list=${playlistId}`;
  }
  return null;
}

export type SpotifyListenLink =
  | { kind: 'playlist' | 'artist'; id: string }
  | { kind: 'unsupported'; what: 'track' | 'album' | 'show' | 'episode' };

const SPOTIFY_LINK_KINDS = [
  'playlist',
  'artist',
  'track',
  'album',
  'show',
  'episode',
] as const;

function spotifyLinkFromParts(kind: string, id: string): SpotifyListenLink {
  if (kind === 'playlist' || kind === 'artist') {
    return { kind, id };
  }
  return {
    kind: 'unsupported',
    what: kind as 'track' | 'album' | 'show' | 'episode',
  };
}

/** Reads a pasted Spotify link or `spotify:` URI. Playlists and artists can
 * become a Listen widget; tracks, albums and podcasts are recognised so the
 * user is told why they cannot. */
export function parseSpotifyListenLink(
  input: string,
): SpotifyListenLink | null {
  const trimmed = input.trim();
  const uriMatch =
    /^spotify:(playlist|artist|track|album|show|episode):([A-Za-z0-9]+)$/.exec(
      trimmed,
    );
  if (uriMatch) {
    return spotifyLinkFromParts(uriMatch[1], uriMatch[2]);
  }
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\./, '').toLowerCase();
  if (host !== 'open.spotify.com' && !host.endsWith('.spotify.com')) {
    return null;
  }
  const pathMatch = new RegExp(
    `/(${SPOTIFY_LINK_KINDS.join('|')})/([A-Za-z0-9]+)`,
  ).exec(url.pathname);
  return pathMatch ? spotifyLinkFromParts(pathMatch[1], pathMatch[2]) : null;
}

function spotifyEmbedUrl(input: string): string | null {
  const link = parseSpotifyListenLink(input);
  if (!link || link.kind === 'unsupported') {
    return null;
  }
  return `https://open.spotify.com/embed/${link.kind}/${encodeURIComponent(link.id)}`;
}

function hearthisEmbedUrl(input: string): string | null {
  const trimmed = input.trim();
  if (/^\d+$/.test(trimmed)) {
    return hearthisEmbedUrlForId(trimmed);
  }

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^www\./, '');
  const pathParts = url.pathname.split('/').filter(Boolean);
  if (host !== 'hearthis.at') {
    return null;
  }
  if (
    pathParts[0]?.toLowerCase() === 'embed' &&
    /^\d+$/.test(pathParts[1] ?? '')
  ) {
    return hearthisEmbedUrlForId(pathParts[1]);
  }
  // Set embeds look like hearthis.at/set/<setId>-<userId>/embed/<token>/ —
  // the token isn't derivable from the id, so a resolved set embed URL
  // (from resolveHearthisPageEmbedUrl below) is accepted as-is.
  if (
    pathParts[0]?.toLowerCase() === 'set' &&
    /^\d+-\d+$/.test(pathParts[1] ?? '') &&
    pathParts[2]?.toLowerCase() === 'embed' &&
    pathParts[3]
  ) {
    return url.toString();
  }
  return null;
}

/** Resolves any public hearthis.at track/set page URL to its real embed
 * iframe src via the platform's own oEmbed endpoint — the embed token in
 * set URLs (and some track URLs) can't be derived client-side, so this
 * asks hearthis.at for the canonical embed markup instead of guessing.
 * Returns null for non-hearthis.at URLs or on any fetch/parse failure. */
export async function resolveHearthisPageEmbedUrl(
  pageUrl: string,
): Promise<string | null> {
  let url: URL;
  try {
    url = new URL(pageUrl.trim());
  } catch {
    return null;
  }
  if (url.hostname.replace(/^www\./, '') !== 'hearthis.at') {
    return null;
  }
  try {
    // Set pages' `permalink_url` (from the hearthis.at API) 302-redirects to
    // a different, human-readable canonical path — e.g.
    // /set/94377-304336/ -> /rdubzuk/set/rdubz-journeys-inapt/. oembed.json
    // only exists at the canonical path; appending it to the pre-redirect
    // URL 200s with an empty body (confirmed against the real API), which
    // is why adding a set embed silently failed. Resolve the redirect first
    // (HEAD, both hops already send CORS headers) so this also covers any
    // future track-page redirects, not just sets.
    const head = await fetch(url.toString(), {
      method: 'HEAD',
      redirect: 'follow',
    });
    const finalUrl = new URL(head.url || url.toString());
    const oembedUrl = `${finalUrl.origin}${finalUrl.pathname.replace(/\/?$/, '/')}oembed.json`;
    const res = await fetch(oembedUrl);
    if (!res.ok) {
      return null;
    }
    const data = (await res.json()) as { html?: string };
    const src = data.html?.match(/src="([^"]+)"/)?.[1];
    return src ?? null;
  } catch {
    return null;
  }
}

export type HearthisSet = {
  id: string;
  title: string;
  description: string;
  trackCount: number;
  thumbUrl: string;
  pageUrl: string;
};

/** Lists a hearthis.at user's public sets (playlists) via their API, for
 * "browse my sets to embed" in the widget config UI. Each result's
 * `pageUrl` still needs resolveHearthisPageEmbedUrl() to get an embed src
 * — the set-embed token isn't included in this listing. */
export async function fetchHearthisUserSets(
  username: string,
): Promise<HearthisSet[] | null> {
  const handle = username.trim().replace(/^@/, '');
  if (!/^[a-zA-Z0-9_-]+$/.test(handle)) {
    return null;
  }
  try {
    const res = await fetch(
      `https://api-v2.hearthis.at/${encodeURIComponent(handle)}/?type=playlists&page=1&count=50`,
    );
    if (!res.ok) {
      return null;
    }
    const data = (await res.json()) as unknown;
    if (!Array.isArray(data)) {
      return null;
    }
    return data.map((raw) => {
      const set = raw as Record<string, unknown>;
      return {
        id: String(set.id ?? ''),
        title: String(set.title ?? 'Untitled set'),
        description: String(set.description ?? ''),
        trackCount: Number(set.track_count ?? 0),
        thumbUrl: String(set.thumb ?? ''),
        pageUrl: String(set.permalink_url ?? ''),
      };
    });
  } catch {
    return null;
  }
}

function hearthisEmbedUrlForId(trackId: string): string {
  const params = new URLSearchParams({
    hcolor: '55acee',
    color: '',
    style: '2',
    block_size: '2',
    block_space: '2',
    background: '1',
    waveform: '1',
    cover: '1',
    autoplay: '0',
    css: '',
  });
  return `https://hearthis.at/embed/${encodeURIComponent(trackId)}/transparent_black/?${params.toString()}`;
}

type ListenerWidgetTypeBase = Omit<
  ListenerWidgetType,
  'description' | 'helpText' | 'category'
>;

/** Description, help text and category follow the app language each time
 * they are read, so the catalog can stay a module-level list. */
function withLocalizedCopy(base: ListenerWidgetTypeBase): ListenerWidgetType {
  return Object.defineProperties(base, {
    description: {
      enumerable: true,
      get: () => listenT()(`listenerWidgetTypes.${base.id}.description`),
    },
    helpText: {
      enumerable: true,
      get: () => listenT()(`listenerWidgetTypes.${base.id}.helpText`),
    },
    category: {
      enumerable: true,
      get: () => listenT()('listenerWidgetTypes.streaming'),
    },
  }) as ListenerWidgetType;
}

export const LISTENER_WIDGET_TYPES: ListenerWidgetType[] = (
  [
    {
      id: 'soundcloud',
      name: 'SoundCloud',
      author: 'SoundCloud',
      placeholder: 'https://soundcloud.com/artist/track',
      embedHeight: 166,
      toEmbedUrl: soundcloudEmbedUrl,
    },
    {
      id: 'youtube',
      name: 'YouTube',
      author: 'YouTube',
      placeholder: 'https://www.youtube.com/watch?v=…',
      embedHeight: 220,
      toEmbedUrl: youtubeEmbedUrl,
    },
    {
      id: 'spotify',
      name: 'Spotify',
      author: 'Spotify',
      placeholder: 'https://open.spotify.com/playlist/…',
      embedHeight: 352,
      toEmbedUrl: spotifyEmbedUrl,
    },
    {
      id: 'hearthis',
      name: 'hearthis.at',
      author: 'hearthis.at',
      placeholder: 'https://hearthis.at/yourname/your-track/',
      embedHeight: 150,
      toEmbedUrl: hearthisEmbedUrl,
    },
    {
      id: 'bandcamp',
      name: 'Bandcamp',
      author: 'Bandcamp',
      placeholder: 'https://bandcamp.com/EmbeddedPlayer/album=…',
      embedHeight: 120,
      toEmbedUrl: bandcampEmbedUrl,
    },
    {
      id: 'mikseri',
      name: 'Mikseri.net',
      author: 'Mikseri.net',
      placeholder: 'https://www.mikseri.net/embed/?type=2&parameter=…',
      embedHeight: 190,
      toEmbedUrl: mikseriEmbedUrl,
    },
  ] satisfies ListenerWidgetTypeBase[]
).map((base) => withLocalizedCopy(base));

export function listenerWidgetType(id: string): ListenerWidgetType | undefined {
  return LISTENER_WIDGET_TYPES.find((t) => t.id === id);
}

export type ResolvedListenerWidgetInput =
  | { ok: true; input: string; saveSoundcloudProfile: boolean }
  | { ok: false; error: string };

const SPOTIFY_UNSUPPORTED_KEYS = {
  track: 'listenerWidgetInput.spotifyTrack',
  album: 'listenerWidgetInput.spotifyAlbum',
  show: 'listenerWidgetInput.spotifyPodcast',
  episode: 'listenerWidgetInput.spotifyPodcast',
} as const;

export function resolveListenerWidgetInput(
  typeId: string,
  rawInput: string,
): ResolvedListenerWidgetInput {
  const t = webT();
  const input = rawInput.trim();
  const type = listenerWidgetType(typeId);
  if (!type) {
    return { ok: false, error: t('listenerWidgetInput.unknownAddon') };
  }
  if (!input) {
    return {
      ok: false,
      error:
        typeId === 'soundcloud'
          ? t('listenerWidgetInput.soundcloudMissing')
          : t('listenerWidgetInput.missing', { service: type.name }),
    };
  }
  if (typeId === 'soundcloud') {
    const profile = soundcloudProfileUrl(input);
    if (profile) {
      return { ok: true, input: profile, saveSoundcloudProfile: true };
    }
    if (type.toEmbedUrl(input)) {
      return { ok: true, input, saveSoundcloudProfile: false };
    }
    return { ok: false, error: t('listenerWidgetInput.soundcloudInvalid') };
  }
  if (typeId === 'spotify') {
    const link = parseSpotifyListenLink(input);
    if (link?.kind === 'unsupported') {
      return { ok: false, error: t(SPOTIFY_UNSUPPORTED_KEYS[link.what]) };
    }
  }
  if (!type.toEmbedUrl(input)) {
    return {
      ok: false,
      error: t('listenerWidgetInput.unrecognized', {
        service: type.name,
        help: type.helpText,
      }),
    };
  }
  return { ok: true, input, saveSoundcloudProfile: false };
}
