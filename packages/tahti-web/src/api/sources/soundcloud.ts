import { i18n } from '@tahti-player/i18n';

import type { FetchMeta } from '.././client';
import { isStudioMock } from '.././mode';
import { DEMO_MP3 } from '.././playables';
import { requestJson, RequestJsonError } from '.././request-json';
import type { TahtiPlayable } from '.././types';
import { isMockEmptyListenPlaylists } from '../lazy-mock/mock-session';
import { failMeta, SOUNDCLOUD_IMPORT_BATCH_SIZE } from './shared';

export type SoundcloudTrack = {
  id: string;
  title: string;
  durationMs?: number;
  artworkUrl?: string | null;
  downloadable?: boolean;
};

/**
 * True when the API says the SoundCloud link is gone: never connected, or the
 * stored token expired (the API has then already dropped it). A plain 401 is
 * not enough — that is also what a signed-out Tahti session answers.
 */
function soundcloudNeedsReconnect(err: unknown): boolean {
  return (
    err instanceof RequestJsonError &&
    (err.code === 'PROVIDER_TOKEN_EXPIRED' ||
      err.code === 'PROVIDER_NOT_CONNECTED')
  );
}

export async function fetchSoundcloudTracks(): Promise<{
  data: SoundcloudTrack[];
  /** The connection is gone; an empty `data` is not "no tracks". */
  needsReconnect?: boolean;
  meta: FetchMeta;
}> {
  if (isStudioMock()) {
    return {
      data: [
        {
          id: 'sc-1',
          title: 'Mock SoundCloud track',
          durationMs: 240000,
          downloadable: true,
        },
      ],
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const { data } = await requestJson<{ tracks: SoundcloudTrack[] }>(
      '/api/me/soundcloud/tracks',
    );
    return { data: data.tracks ?? [], meta: { source: 'api' } };
  } catch (err) {
    if (soundcloudNeedsReconnect(err)) {
      return { data: [], needsReconnect: true, meta: failMeta(err) };
    }
    return { data: [], meta: failMeta(err) };
  }
}

/**
 * Downloadable tracks for a SoundCloud profile URL or handle (e.g. yani-ho),
 * used when the artist has linked that name in the Import wizard.
 */
export async function fetchSoundcloudArtistTracks(profileUrl: string): Promise<{
  data: SoundcloudTrack[];
  needsReconnect?: boolean;
  meta: FetchMeta;
}> {
  const trimmed = profileUrl.trim();
  if (!trimmed) {
    return { data: [], meta: { source: 'mock', reason: 'empty-profile' } };
  }
  if (isStudioMock()) {
    const handle =
      trimmed
        .replace(/^https?:\/\/(?:(?:www|m|on)\.)?soundcloud\.com\//i, '')
        .split('/')[0]
        ?.trim() || trimmed;
    return {
      data: [
        {
          id: `sc-${handle}-1`,
          title: `${handle} — Northern Lights`,
          durationMs: 240_000,
          downloadable: true,
        },
        {
          id: `sc-${handle}-2`,
          title: `${handle} — Soft Focus`,
          durationMs: 198_000,
          downloadable: true,
        },
      ],
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const { data } = await requestJson<{ tracks: SoundcloudTrack[] }>(
      `/api/me/soundcloud/by-username?profileUrl=${encodeURIComponent(trimmed)}`,
    );
    return { data: data.tracks ?? [], meta: { source: 'api' } };
  } catch (err) {
    if (soundcloudNeedsReconnect(err)) {
      return { data: [], needsReconnect: true, meta: failMeta(err) };
    }
    return { data: [], meta: failMeta(err) };
  }
}

export async function importSoundcloudTracks(
  tracks: Array<{ trackId: string; title: string }>,
): Promise<{ ok: true; count: number } | { ok: false; error: string }> {
  if (isStudioMock()) {
    return { ok: true, count: tracks.length };
  }
  try {
    let importedCount = 0;
    for (
      let start = 0;
      start < tracks.length;
      start += SOUNDCLOUD_IMPORT_BATCH_SIZE
    ) {
      const batch = tracks.slice(start, start + SOUNDCLOUD_IMPORT_BATCH_SIZE);
      await requestJson('/api/me/soundcloud/import', {
        method: 'POST',
        body: JSON.stringify({ tracks: batch }),
      });
      importedCount += batch.length;
    }
    return { ok: true, count: importedCount };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('web:apiErrors.importFailed'),
    };
  }
}

export function playableFromSoundcloud(t: SoundcloudTrack): TahtiPlayable {
  return {
    id: `soundcloud:${t.id}`,
    kind: 'sound',
    title: t.title,
    artist: 'SoundCloud',
    coverUrl: t.artworkUrl ?? undefined,
    streamUrl: DEMO_MP3,
    protocol: 'https',
    sourceProvider: 'soundcloud',
  };
}

/** One of the connected user's SoundCloud playlists/sets. */
export type SoundcloudPlaylist = {
  id: string;
  title: string;
  trackCount: number;
  artworkUrl: string | null;
  permalinkUrl: string | null;
};

/**
 * A set entry. `download` is set only for tracks SoundCloud offers for
 * download; its `url` is a signed Tahti link that stops working at
 * `expiresAt`, after which the set has to be loaded again.
 */
export type SoundcloudPlaylistTrack = {
  id: string;
  title: string;
  username: string;
  durationSec: number;
  artworkUrl: string | null;
  permalinkUrl: string | null;
  download: { url: string; expiresAt: string } | null;
};

const MOCK_PLAYLIST: SoundcloudPlaylist = {
  id: '101',
  title: 'Mock SoundCloud set',
  trackCount: 3,
  artworkUrl: null,
  permalinkUrl: 'https://soundcloud.com/mock/sets/mock-set',
};

export async function fetchSoundcloudPlaylists(): Promise<
  SoundcloudPlaylist[]
> {
  if (isStudioMock()) {
    return isMockEmptyListenPlaylists() ? [] : [MOCK_PLAYLIST];
  }
  const { data } = await requestJson<{ playlists: SoundcloudPlaylist[] }>(
    '/api/me/soundcloud/playlists',
  );
  return data.playlists ?? [];
}

export async function fetchSoundcloudPlaylistTracks(
  playlistId: string,
): Promise<SoundcloudPlaylistTrack[]> {
  if (isStudioMock()) {
    const expiresAt = new Date(Date.now() + 12 * 3600_000).toISOString();
    return [1, 2, 3].map((n) => ({
      id: `sc-mock-${n}`,
      title: `Mock SoundCloud track ${n}`,
      username: 'mock',
      durationSec: 300 + n * 30,
      artworkUrl: null,
      permalinkUrl: null,
      download: n === 2 ? null : { url: DEMO_MP3, expiresAt },
    }));
  }
  const { data } = await requestJson<{ tracks: SoundcloudPlaylistTrack[] }>(
    `/api/me/soundcloud/playlists/${encodeURIComponent(playlistId)}/tracks`,
  );
  return data.tracks ?? [];
}

/** True for an https `soundcloud.com` (or `on.soundcloud.com`) link. */
export function isSoundcloudLink(input: string): boolean {
  try {
    const url = new URL(input.trim());
    return (
      url.protocol === 'https:' &&
      /^(?:(?:www|m|on)\.)?soundcloud\.com$/i.test(url.hostname)
    );
  } catch {
    return false;
  }
}

/** Resolves a pasted SoundCloud set link through the Tahti API. */
export async function resolveSoundcloudPlaylist(
  link: string,
): Promise<SoundcloudPlaylist> {
  if (isStudioMock()) {
    return MOCK_PLAYLIST;
  }
  const { data } = await requestJson<{ playlist: SoundcloudPlaylist }>(
    `/api/me/soundcloud/resolve?url=${encodeURIComponent(link.trim())}`,
  );
  return data.playlist;
}
