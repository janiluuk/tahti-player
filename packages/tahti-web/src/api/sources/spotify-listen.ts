import { isMockEmptyListenPlaylists } from '../lazy-mock/mock-session';
import { isStudioMock } from '../mode';
import { requestJson } from '../request-json';
import { oauthStartUrl } from './catalog';

export type SpotifyListenPlaylist = {
  id: string;
  title: string;
  trackCount: number;
  artworkUrl: string | null;
  permalinkUrl: string | null;
};

const MOCK_PLAYLIST: SpotifyListenPlaylist = {
  id: 'mock-pl',
  title: 'Mock Spotify playlist',
  trackCount: 8,
  artworkUrl: null,
  permalinkUrl: 'https://open.spotify.com/playlist/mock-pl',
};

export function spotifyListenOAuthStartUrl(): string {
  return oauthStartUrl('/api/me/spotify/oauth/start');
}

export async function fetchSpotifyListenConnection(): Promise<{
  connected: boolean;
  configured: boolean;
}> {
  if (isStudioMock()) {
    return { connected: true, configured: true };
  }
  try {
    const { data } = await requestJson<{
      connected?: boolean;
      configured?: boolean;
    }>('/api/me/spotify');
    return {
      connected: Boolean(data.connected),
      configured: data.configured !== false,
    };
  } catch {
    return { connected: false, configured: false };
  }
}

export async function fetchSpotifyListenPlaylists(): Promise<
  SpotifyListenPlaylist[]
> {
  if (isStudioMock()) {
    return isMockEmptyListenPlaylists() ? [] : [MOCK_PLAYLIST];
  }
  const { data } = await requestJson<{ playlists: SpotifyListenPlaylist[] }>(
    '/api/me/spotify/playlists',
  );
  return data.playlists ?? [];
}

export async function fetchSpotifyPlaylistMeta(
  playlistUrl: string,
): Promise<{ title: string } | null> {
  if (isStudioMock()) {
    return { title: 'Mock Spotify playlist' };
  }
  try {
    const { data } = await requestJson<{
      playlist?: { title?: string };
    }>(
      `/api/v1/imports/spotify/playlist-meta?playlistUrl=${encodeURIComponent(playlistUrl.trim())}`,
    );
    const title = data.playlist?.title?.trim();
    return title ? { title } : null;
  } catch {
    return null;
  }
}
