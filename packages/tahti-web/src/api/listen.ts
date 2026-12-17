import { webT } from '../lib/webT';
import { requestJson } from './client-request';
import {
  mockDirectory,
  mockFeed,
  mockLatestTracks,
  mockRecentReposts,
  mockReplayingChannels,
  mockSearch,
} from './lazy-mock/mock';
import { mockFixture } from './lazy-mock/mock-overrides';
import {
  allowMockFallback,
  apiErrorMeta,
  isForceMock,
  withMockFallback,
  type FetchMeta,
} from './mode';
import { DEMO_HLS, TAHTI_RADIO_SLUG } from './playables';
import type {
  ChannelDirectoryResponse,
  FeedResponse,
  RepostFeedItem,
  SearchResponse,
  SearchTrackResult,
} from './types';

/** Offline tag search: latest-track genres plus title hits from mock search. */
function mockTracksMatchingTag(tag: string): SearchTrackResult[] {
  const needle = tag.trim().toLowerCase();
  const byId = new Map<string, SearchTrackResult>();

  for (const track of mockLatestTracks()) {
    const genre = track.genre?.trim().toLowerCase() ?? '';
    const title = track.title.toLowerCase();
    if (genre !== needle && !title.includes(needle)) {
      continue;
    }
    byId.set(track.id, {
      id: track.id,
      title: track.title,
      artistName: track.artist,
      channelSlug: track.channelSlug,
      durationSec: track.durationSec ?? null,
      coverUrl: track.coverUrl ?? null,
      audioUrl: track.audioUrl ?? null,
    });
  }

  for (const track of mockSearch(tag, 'tracks').tracks) {
    byId.set(track.id, track);
  }

  return [...byId.values()];
}

export type OnAirChannel = {
  slug: string;
  state: string;
  fallbackEnabled: boolean;
  /** Null when the channel is not airing (`state` is not LIVE). */
  hlsUrl?: string | null;
  /** The rotation's current track; null when nothing has played for two
   * minutes, which for a replay means the stream is silent filler. */
  nowPlaying?: {
    title: string;
    artistName: string;
    artworkUrl: string | null;
  } | null;
  user: {
    username: string;
    displayName: string;
    avatarUrl: string | null;
  };
};

export type OnAirChannelResponse = {
  live: OnAirChannel[];
  replaying: OnAirChannel[];
  recent: OnAirChannel[];
};

async function getJson<T>(path: string): Promise<T> {
  const { data } = await requestJson<T>(path);
  return data;
}

export async function fetchDirectory(): Promise<{
  data: ChannelDirectoryResponse;
  meta: FetchMeta;
}> {
  if (isForceMock()) {
    return {
      data: mockDirectory(),
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const data = await getJson<ChannelDirectoryResponse>(
      '/api/v1/channels/directory',
    );
    return { data, meta: { source: 'api' } };
  } catch (err) {
    return withMockFallback(
      err,
      allowMockFallback() ? mockDirectory : null,
      () => ({ items: [] }),
    );
  }
}

/** Global search — top nav search bar. type narrows to one result kind;
 * omit for all three at once. */
export async function fetchSearch(
  q: string,
  type: 'all' | 'tracks' | 'artists' | 'collections' = 'all',
): Promise<{
  data: SearchResponse;
  meta: FetchMeta;
}> {
  const empty: SearchResponse = { tracks: [], artists: [], collections: [] };
  if (!q.trim()) {
    return { data: empty, meta: { source: 'api' } };
  }
  if (isForceMock()) {
    return {
      data: mockSearch(q, type),
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const data = await getJson<SearchResponse>(
      `/api/v1/search?q=${encodeURIComponent(q)}&type=${type}`,
    );
    return { data, meta: { source: 'api' } };
  } catch (err) {
    return withMockFallback(
      err,
      allowMockFallback() ? () => mockSearch(q, type) : null,
      () => empty,
    );
  }
}

/** Public tracks carrying an exact tag (case-insensitive) - the track page's
 * tag chips land here. Errors are returned, not mocked: an API without the
 * `tag` filter answers 400, and the view says it couldn't load. */
export async function fetchTracksByTag(
  tag: string,
): Promise<
  { ok: true; tracks: SearchTrackResult[] } | { ok: false; error: string }
> {
  const trimmed = tag.trim();
  if (!trimmed) {
    return { ok: true, tracks: [] };
  }
  if (isForceMock()) {
    return {
      ok: true,
      tracks: mockFixture('tagTracks', mockTracksMatchingTag(trimmed), trimmed),
    };
  }
  try {
    const data = await getJson<SearchResponse>(
      `/api/v1/search?tag=${encodeURIComponent(trimmed)}&type=tracks&count=50`,
    );
    return { ok: true, tracks: data.tracks };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : webT()('apiErrors.searchFailed'),
    };
  }
}

export async function fetchOnAirChannels(): Promise<{
  data: OnAirChannelResponse;
  meta: FetchMeta;
}> {
  const empty = (): OnAirChannelResponse => ({
    live: [],
    replaying: [],
    recent: [],
  });
  const mock = (): OnAirChannelResponse => ({
    live: mockDirectory()
      .items.filter(
        (item) =>
          item.slug === TAHTI_RADIO_SLUG || item.slug === 'northern-lights',
      )
      .map((item) => ({
        slug: item.slug,
        state: 'LIVE',
        fallbackEnabled: false,
        hlsUrl: DEMO_HLS,
        nowPlaying: null,
        user: {
          username: item.username,
          displayName: item.displayName,
          avatarUrl: item.avatarUrl,
        },
      })),
    replaying: mockReplayingChannels(),
    recent: [],
  });
  if (isForceMock()) {
    return {
      data: mock(),
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    return {
      data: await getJson<OnAirChannelResponse>('/api/v1/channels'),
      meta: { source: 'api' },
    };
  } catch (err) {
    return withMockFallback(err, allowMockFallback() ? mock : null, empty);
  }
}

/** GET /api/v1/reposts/recent — what people reposted lately, for Discover. */
export async function fetchRecentReposts(): Promise<{
  data: RepostFeedItem[];
  meta: FetchMeta;
}> {
  if (isForceMock()) {
    return {
      data: mockRecentReposts(),
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const data = await getJson<{ items: RepostFeedItem[] }>(
      '/api/v1/reposts/recent?limit=12',
    );
    return {
      data: data.items.filter((item) => item.kind === 'repost'),
      meta: { source: 'api' },
    };
  } catch (err) {
    return { data: [], meta: apiErrorMeta(err) };
  }
}

/** GET /api/me/feed — listener home: recent activity from followed artists. */
export async function fetchFeed(): Promise<{
  data: FeedResponse;
  meta: FetchMeta;
}> {
  if (isForceMock()) {
    return {
      data: mockFeed(),
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const data = await getJson<FeedResponse>('/api/me/feed');
    return { data, meta: { source: 'api' } };
  } catch (err) {
    return {
      data: { items: [], followingCount: 0 },
      meta: apiErrorMeta(err),
    };
  }
}
