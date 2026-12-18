import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';

import {
  fetchDiscoverDiscoWidgets,
  fetchHomepageDiscoWidgets,
  type DiscoWidgetRenderItem,
} from '../../api/disco-widgets';
import { fetchLatestTracks } from '../../api/discover';
import { fetchOnAirChannels, type OnAirChannel } from '../../api/listen';
import type { FetchMeta } from '../../api/mode';
import {
  fetchEnabledInternetRadioPresets,
  type EnabledInternetRadioPreset,
} from '../../api/radio-public';
import type { DiscoverTrackItem, TahtiPlayable } from '../../api/types';
import { capItemsPerArtist } from '../../lib/artistCap';
import {
  DJ_SET_CONTENT_TYPES,
  TRACK_CONTENT_TYPES,
} from '../../lib/contentKind';
import { discoverTrackPlayable } from '../../lib/discoverTrackPlayable';
import {
  peekSnapshot,
  saveSnapshot,
  SNAPSHOT_MAX_AGE_MS,
} from '../../lib/useSnapshotFetch';
import { onAirListing } from './onAirChannels';

export type ListenSectionStatus = 'loading' | 'ready' | 'error';

export type ListenSectionName =
  'onAir' | 'presets' | 'latestTracks' | 'latestDjSets' | 'discoWidgets';

export type ListenSectionState<T> = { data: T; status: ListenSectionStatus };

const LATEST_TRACKS_LIMIT = 25;

/** The API clients swallow request errors and return empty data with a
 * `reason`; mock-fallback data (`source: 'mock'`) is still usable. */
function failed(meta: FetchMeta): boolean {
  return meta.source === 'api' && Boolean(meta.reason);
}

function unwrap<T>({ data, meta }: { data: T; meta: FetchMeta }): T {
  if (failed(meta)) {
    throw new Error(meta.reason);
  }
  return data;
}

async function loadOnAir(): Promise<OnAirChannel[]> {
  return onAirListing(unwrap(await fetchOnAirChannels()));
}

async function loadPresets(): Promise<EnabledInternetRadioPreset[]> {
  return unwrap(await fetchEnabledInternetRadioPresets());
}

const latestTrackSources = new WeakMap<TahtiPlayable, DiscoverTrackItem>();

/** Genre, public totals and the download flag for a Listen "New tracks"
 * row: looked up from the API item the playable was built from. */
export function latestTrackMeta(playable: TahtiPlayable) {
  const item = latestTrackSources.get(playable);
  if (!item) {
    return undefined;
  }
  return {
    genre: item.genre ?? null,
    downloadable: item.downloadsEnabled === true,
    stats: {
      releaseDate: item.createdAt ?? null,
      likes: item.likeCount,
      plays: item.playCount,
      downloads: item.downloadCount,
      comments: item.commentCount,
    },
  };
}

async function loadLatestTracks(): Promise<DiscoverTrackItem[]> {
  return unwrap(
    await fetchLatestTracks({ genres: [], contentTypes: TRACK_CONTENT_TYPES }),
  );
}

async function loadLatestDjSets(): Promise<DiscoverTrackItem[]> {
  return unwrap(
    await fetchLatestTracks({ genres: [], contentTypes: DJ_SET_CONTENT_TYPES }),
  );
}

/** The playable "New tracks" rows for `tracks`, each remembering the API
 * item it came from for `latestTrackMeta`. */
function latestTrackPlayables(tracks: DiscoverTrackItem[]): TahtiPlayable[] {
  const capped = capItemsPerArtist(
    tracks,
    (track) => track.artistUsername ?? track.channelSlug ?? track.artist,
    { limit: LATEST_TRACKS_LIMIT },
  );
  const playables: TahtiPlayable[] = [];
  for (const track of capped) {
    const playable = discoverTrackPlayable(track);
    if (playable) {
      latestTrackSources.set(playable, track);
      playables.push(playable);
    }
  }
  return playables;
}

/** Signed-in listeners see their own widgets first, then the homepage ones
 * they haven't installed. Errors only when every request failed. */
async function loadDiscoWidgets(
  signedIn: boolean,
): Promise<DiscoWidgetRenderItem[]> {
  const [home, mine] = await Promise.all([
    fetchHomepageDiscoWidgets(),
    signedIn ? fetchDiscoverDiscoWidgets() : null,
  ]);
  const mineOk = mine !== null && !failed(mine.meta);
  if (failed(home.meta) && !mineOk) {
    throw new Error(home.meta.reason);
  }
  if (!mineOk) {
    return home.data;
  }
  const seen = new Set(mine.data.map((widget) => widget.installId));
  return [
    ...mine.data,
    ...home.data.filter((widget) => !seen.has(widget.installId)),
  ];
}

/** How long a section's last result is reused without asking the API again. */
export const LISTEN_CACHE_TTL_MS = 60_000;

type CachedSection = { data: unknown; at: number };

/** Sections live in the shared snapshot store (memory + sessionStorage), so
 * a reload in the same tab and a sign-in/out behave like the other views. */
function readSection(cacheKey: string): CachedSection | null {
  return peekSnapshot<CachedSection>(`listen-section:${cacheKey}`);
}

function writeSection(cacheKey: string, section: CachedSection) {
  saveSnapshot(`listen-section:${cacheKey}`, section);
}

/** Loads one Listen section on its own, so a slow or failed request only
 * affects that section. The last result is cached per `cacheKey`: coming
 * back within `LISTEN_CACHE_TTL_MS` shows it without a request; after that it
 * is shown while a fresh copy loads, and kept if that refresh fails. A retry
 * always asks the API; only a retry after an error goes back to `loading`. */
function useListenSection<T>(
  load: () => Promise<T>,
  empty: T,
  reloadKey: number,
  cacheKey: string,
): [ListenSectionState<T>, Dispatch<SetStateAction<T>>] {
  const [state, setState] = useState<ListenSectionState<T>>(() => {
    const hit = readSection(cacheKey);
    return hit
      ? { data: hit.data as T, status: 'ready' }
      : { data: empty, status: 'loading' };
  });
  const shownKey = useRef(cacheKey);
  const [refreshTick, setRefreshTick] = useState(0);
  const loadedAtRef = useRef<number | null>(readSection(cacheKey)?.at ?? null);
  const statusRef = useRef<ListenSectionStatus>(state.status);
  statusRef.current = state.status;

  useEffect(() => {
    const hit = readSection(cacheKey) as { data: T; at: number } | null;
    const keyChanged = shownKey.current !== cacheKey;
    shownKey.current = cacheKey;
    if (
      hit &&
      reloadKey === 0 &&
      refreshTick === 0 &&
      Date.now() - hit.at < LISTEN_CACHE_TTL_MS
    ) {
      loadedAtRef.current = hit.at;
      setState({ data: hit.data, status: 'ready' });
      return;
    }
    let cancelled = false;
    setState((prev) => {
      if (hit && reloadKey === 0) {
        return { data: hit.data, status: 'ready' };
      }
      if (keyChanged) {
        return { data: empty, status: 'loading' };
      }
      return prev.status === 'error' ? { ...prev, status: 'loading' } : prev;
    });
    load()
      .then((data) => {
        const now = Date.now();
        loadedAtRef.current = now;
        writeSection(cacheKey, { data, at: now });
        if (!cancelled) {
          setState({ data, status: 'ready' });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setState(
            hit && reloadKey === 0
              ? { data: hit.data, status: 'ready' }
              : { data: empty, status: 'error' },
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [load, reloadKey, refreshTick, cacheKey]);

  useEffect(() => {
    if (typeof document === 'undefined' || typeof window === 'undefined') {
      return;
    }
    const refreshIfStale = () => {
      if (document.visibilityState === 'hidden') {
        return;
      }
      const at = loadedAtRef.current;
      if (
        statusRef.current === 'error' ||
        at === null ||
        Date.now() - at >= SNAPSHOT_MAX_AGE_MS
      ) {
        setRefreshTick((n) => n + 1);
      }
    };
    const timer = window.setInterval(refreshIfStale, SNAPSHOT_MAX_AGE_MS);
    document.addEventListener('visibilitychange', refreshIfStale);
    window.addEventListener('online', refreshIfStale);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshIfStale);
      window.removeEventListener('online', refreshIfStale);
    };
  }, [cacheKey]);

  const setData = useCallback<Dispatch<SetStateAction<T>>>(
    (next) => {
      setState((prev) => {
        const data =
          typeof next === 'function'
            ? (next as (current: T) => T)(prev.data)
            : next;
        const cached = readSection(cacheKey);
        if (cached) {
          writeSection(cacheKey, { ...cached, data });
        }
        return { ...prev, data };
      });
    },
    [cacheKey],
  );

  return [state, setData];
}

const NO_CHANNELS: OnAirChannel[] = [];
const NO_PRESETS: EnabledInternetRadioPreset[] = [];
const NO_TRACKS: DiscoverTrackItem[] = [];
const NO_WIDGETS: DiscoWidgetRenderItem[] = [];

/** Everything the Listen dashboard fetches, one independent section each.
 * `viewerId` keys the signed-in listener's own widgets in the cache. */
export function useListenSections(signedIn: boolean, viewerId = '') {
  const [reloadKeys, setReloadKeys] = useState<
    Record<ListenSectionName, number>
  >({
    onAir: 0,
    presets: 0,
    latestTracks: 0,
    latestDjSets: 0,
    discoWidgets: 0,
  });

  const loadWidgets = useCallback(() => loadDiscoWidgets(signedIn), [signedIn]);

  const [onAir] = useListenSection(
    loadOnAir,
    NO_CHANNELS,
    reloadKeys.onAir,
    'onAir',
  );
  const [presets, setPresets] = useListenSection(
    loadPresets,
    NO_PRESETS,
    reloadKeys.presets,
    'presets',
  );
  const [latestTrackItems] = useListenSection(
    loadLatestTracks,
    NO_TRACKS,
    reloadKeys.latestTracks,
    'latestTracks:tracks',
  );
  const latestTracks = useMemo<ListenSectionState<TahtiPlayable[]>>(
    () => ({
      status: latestTrackItems.status,
      data: latestTrackPlayables(latestTrackItems.data),
    }),
    [latestTrackItems],
  );
  const [latestDjSetItems] = useListenSection(
    loadLatestDjSets,
    NO_TRACKS,
    reloadKeys.latestDjSets,
    'latestTracks:djSets',
  );
  const latestDjSets = useMemo<ListenSectionState<TahtiPlayable[]>>(
    () => ({
      status: latestDjSetItems.status,
      data: latestTrackPlayables(latestDjSetItems.data),
    }),
    [latestDjSetItems],
  );
  const [discoWidgets] = useListenSection(
    loadWidgets,
    NO_WIDGETS,
    reloadKeys.discoWidgets,
    signedIn ? `discoWidgets:${viewerId}` : 'discoWidgets',
  );

  const retry = useCallback((section: ListenSectionName) => {
    setReloadKeys((keys) => ({ ...keys, [section]: keys[section] + 1 }));
  }, []);

  return {
    onAir,
    presets,
    latestTracks,
    latestDjSets,
    discoWidgets,
    setPresets,
    retry,
  };
}

export function useRadioPresets() {
  const [reloadKey, setReloadKey] = useState(0);
  const [presets, setPresets] = useListenSection(
    loadPresets,
    NO_PRESETS,
    reloadKey,
    'presets',
  );
  const retry = useCallback(() => setReloadKey((key) => key + 1), []);
  return { presets, setPresets, retry };
}
