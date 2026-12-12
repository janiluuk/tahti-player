import { i18n } from '@tahti-player/i18n';

import type { StreamFailure } from '../lib/streamFailure';
import type { TahtiPlayable } from './types';

/** A resolved, playable internet radio stream. */
export type RadioStation = {
  /** Stable id — the stream URL, used as a dedupe/cache key. */
  id: string;
  name: string;
  streamUrl: string;
  homepage?: string;
  favicon?: string;
  tags?: string[];
  countryCode?: string;
  country?: string;
  codec?: string;
  bitrateKbps?: number;
  /** Where the metadata came from. */
  source: 'radio-browser' | 'm3u' | 'manual' | 'unknown';
};

/** True if the resolved content looks like an M3U/M3U8 playlist rather than raw audio. */
function looksLikeM3u(text: string, contentType: string | null): boolean {
  if (contentType && /mpegurl|m3u/i.test(contentType)) {
    return true;
  }
  return text.trimStart().startsWith('#EXTM3U') || /\.m3u8?(\?|$)/i.test(text);
}

export type M3uEntry = { url: string; title?: string };

/** Parses M3U/M3U8 text into stream entries — ignores HLS tag lines (#EXT-X-*). */
export function parseM3u(text: string): M3uEntry[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim());
  const entries: M3uEntry[] = [];
  let pendingTitle: string | undefined;

  for (const line of lines) {
    if (!line) {
      continue;
    }
    if (line.startsWith('#EXTINF:')) {
      const comma = line.indexOf(',');
      pendingTitle = comma >= 0 ? line.slice(comma + 1).trim() : undefined;
      continue;
    }
    if (line.startsWith('#')) {
      continue;
    }
    entries.push({ url: line, title: pendingTitle });
    pendingTitle = undefined;
  }
  return entries;
}

/**
 * Resolves a pasted URL to a playable stream URL: fetches it, and if it's an
 * M3U/M3U8 playlist, parses it and returns the first entry; otherwise treats
 * the URL itself as the stream.
 */
export async function resolveStreamUrl(inputUrl: string): Promise<{
  streamUrl: string;
  title?: string;
  wasPlaylist: boolean;
}> {
  try {
    const res = await fetch(inputUrl, { method: 'GET' });
    const contentType = res.headers.get('content-type');
    const text = await res.clone().text();
    if (looksLikeM3u(text, contentType)) {
      const entries = parseM3u(text);
      if (entries.length > 0) {
        return {
          streamUrl: entries[0].url,
          title: entries[0].title,
          wasPlaylist: true,
        };
      }
    }
  } catch {
    // Not fetchable as text (likely binary audio, or CORS-blocked) — fall
    // through and treat the input as a direct stream URL.
  }
  return { streamUrl: inputUrl, wasPlaylist: false };
}

type RadioBrowserStation = {
  stationuuid: string;
  name: string;
  url_resolved: string;
  homepage: string;
  favicon: string;
  tags: string;
  country: string;
  countrycode: string;
  codec: string;
  bitrate: number;
};

function fromRadioBrowser(s: RadioBrowserStation): RadioStation {
  return {
    id: s.url_resolved || s.stationuuid,
    name: s.name,
    streamUrl: s.url_resolved,
    homepage: s.homepage || undefined,
    favicon: s.favicon || undefined,
    tags: s.tags ? s.tags.split(',').filter(Boolean) : undefined,
    countryCode: s.countrycode || undefined,
    country: s.country || undefined,
    codec: s.codec || undefined,
    bitrateKbps: s.bitrate || undefined,
    source: 'radio-browser',
  };
}

const RADIO_BROWSER_BASE = 'https://de1.api.radio-browser.info/json';

/** Looks up station metadata for a stream URL via the public Radio Browser
 * directory (radio-browser.info) — a community database, not a live
 * "now playing" feed. Returns null if the station isn't listed. */
export async function lookupStationByUrl(
  streamUrl: string,
): Promise<RadioStation | null> {
  try {
    const res = await fetch(
      `${RADIO_BROWSER_BASE}/stations/byurl/${encodeURIComponent(streamUrl)}`,
    );
    if (!res.ok) {
      return null;
    }
    const data = (await res.json()) as
      RadioBrowserStation[] | RadioBrowserStation;
    const first = Array.isArray(data) ? data[0] : data;
    return first ? fromRadioBrowser(first) : null;
  } catch {
    return null;
  }
}

export type RadioBrowserSearch = {
  name?: string;
  /** Exact tag/genre match, e.g. "jazz". */
  tag?: string;
  /** Comma-separated tags (radio-browser.info `tagList`). Prefer over `tag`
   * when multiple genres are selected. */
  tags?: string[];
  /** ISO 3166-1 alpha-2 country code, e.g. "FI". */
  countryCode?: string;
  limit?: number;
  order?: 'clickcount' | 'votes' | 'name' | 'bitrate';
};

/** Combined directory search — name, genre tag, and country filter can all
 * apply together (radio-browser.info's own `/stations/search` supports all
 * three as one query, so filters narrow the same result set the text search
 * runs against, rather than being separate lookups). */
export async function searchStations(
  filters: RadioBrowserSearch,
): Promise<RadioStation[]> {
  const params = new URLSearchParams({
    limit: String(filters.limit ?? 30),
    hidebroken: 'true',
    order: filters.order ?? 'clickcount',
    reverse: 'true',
  });
  if (filters.name?.trim()) {
    params.set('name', filters.name.trim());
  }
  const tagList = (filters.tags ?? []).map((tag) => tag.trim()).filter(Boolean);
  if (tagList.length > 1) {
    params.set('tagList', tagList.join(','));
  } else if (tagList.length === 1) {
    params.set('tag', tagList[0]!);
  } else if (filters.tag) {
    params.set('tag', filters.tag);
  }
  if (filters.countryCode) {
    params.set('countrycode', filters.countryCode);
  }
  try {
    const res = await fetch(`${RADIO_BROWSER_BASE}/stations/search?${params}`);
    if (!res.ok) {
      return [];
    }
    const data = (await res.json()) as RadioBrowserStation[];
    return data.map(fromRadioBrowser);
  } catch {
    return [];
  }
}

/** Total public station count, for the directory banner ("Discover over N
 * public stations") — best-effort, callers should tolerate `null`. */
export async function fetchStationCount(): Promise<number | null> {
  try {
    const res = await fetch(`${RADIO_BROWSER_BASE}/stats`);
    if (!res.ok) {
      return null;
    }
    const data = (await res.json()) as { stations?: number };
    return typeof data.stations === 'number' ? data.stations : null;
  } catch {
    return null;
  }
}

export type RadioBrowserCountry = {
  code: string;
  name: string;
  stationCount: number;
};

/** Countries with at least one listed station, for the country filter —
 * sorted by station count, most-represented first. */
export async function fetchCountryList(): Promise<RadioBrowserCountry[]> {
  try {
    const res = await fetch(`${RADIO_BROWSER_BASE}/countries`);
    if (!res.ok) {
      return [];
    }
    const data = (await res.json()) as Array<{
      name: string;
      iso_3166_1: string;
      stationcount: number;
    }>;
    return data
      .filter((c) => c.iso_3166_1 && c.name)
      .map((c) => ({
        code: c.iso_3166_1,
        name: c.name,
        stationCount: c.stationcount,
      }))
      .sort((a, b) => b.stationCount - a.stationCount);
  } catch {
    return [];
  }
}

export type RadioBrowserTag = {
  name: string;
  stationCount: number;
};

/** Most-used genre tags, for the genre filter — capped at `limit` since the
 * full tag list runs into the tens of thousands of mostly-unused values. */
export async function fetchTagList(limit = 60): Promise<RadioBrowserTag[]> {
  try {
    const res = await fetch(
      `${RADIO_BROWSER_BASE}/tags?order=stationcount&reverse=true&limit=${limit}`,
    );
    if (!res.ok) {
      return [];
    }
    const data = (await res.json()) as Array<{
      name: string;
      stationcount: number;
    }>;
    return data.map((t) => ({ name: t.name, stationCount: t.stationcount }));
  } catch {
    return [];
  }
}

export type RadioStreamTestResult = {
  ok: boolean;
  status?: number;
  message: string;
};

export type RadioStreamProbe =
  | { state: 'ok'; status: number }
  | { state: 'failed'; failure: StreamFailure }
  /** The browser could not tell: offline, or a host without CORS headers. */
  | { state: 'unknown' };

const HLS_PLAYLIST_PATTERN = /\.m3u8(\?|$)/i;
const MAX_PLAYLIST_DEPTH = 2;

function isHlsPlaylist(url: string, contentType: string | null): boolean {
  return (
    HLS_PLAYLIST_PATTERN.test(url) ||
    Boolean(contentType && /mpegurl/i.test(contentType))
  );
}

/** First variant of an HLS master playlist, resolved against its URL. */
function firstHlsVariant(playlist: string, playlistUrl: string): string | null {
  if (!playlist.includes('#EXT-X-STREAM-INF')) {
    return null;
  }
  const entry = parseM3u(playlist)[0];
  return entry ? new URL(entry.url, playlistUrl).toString() : null;
}

/**
 * Reachability check for a stream URL, run from the browser. An HLS master
 * playlist is followed to its first variant, since a master can outlive the
 * encoder that writes the variants. Audio streams are only read to headers.
 */
export async function probeRadioStream(
  streamUrl: string,
  timeoutMs = 6000,
): Promise<RadioStreamProbe> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    let url = streamUrl;
    for (let depth = 0; depth < MAX_PLAYLIST_DEPTH; depth += 1) {
      const res = await fetch(url, {
        method: 'GET',
        signal: controller.signal,
      });
      if (!res.ok) {
        void res.body?.cancel().catch(() => undefined);
        return {
          state: 'failed',
          failure: { reason: 'http', status: res.status },
        };
      }
      if (!isHlsPlaylist(url, res.headers.get('content-type'))) {
        void res.body?.cancel().catch(() => undefined);
        return { state: 'ok', status: res.status };
      }
      const variant = firstHlsVariant(await res.text(), url);
      if (!variant) {
        return { state: 'ok', status: res.status };
      }
      url = variant;
    }
    return { state: 'ok', status: 200 };
  } catch (error) {
    if ((error as Error).name === 'AbortError') {
      return { state: 'failed', failure: { reason: 'timeout' } };
    }
    return { state: 'unknown' };
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Best-effort reachability check with a message for the station dialogs.
 * There's no server-side test route for arbitrary radio streams. A failed
 * fetch is ambiguous: the stream may be down, or its server may not send
 * CORS headers (common for Icecast/Shoutcast), so `ok: false` without a
 * status reads as "couldn't verify", not "confirmed down".
 */
export async function testRadioStream(
  streamUrl: string,
  timeoutMs = 6000,
): Promise<RadioStreamTestResult> {
  const probe = await probeRadioStream(streamUrl, timeoutMs);
  if (probe.state === 'ok') {
    return {
      ok: true,
      status: probe.status,
      message: i18n.t('web:radioSources.streamResponded', {
        status: probe.status,
      }),
    };
  }
  if (probe.state === 'failed' && probe.failure.reason === 'http') {
    return {
      ok: false,
      status: probe.failure.status,
      message: i18n.t('web:radioSources.streamReturnedHttp', {
        status: probe.failure.status,
      }),
    };
  }
  if (probe.state === 'failed') {
    return {
      ok: false,
      message: i18n.t('web:radioSources.noResponseWithin', {
        seconds: Math.round(timeoutMs / 1000),
      }),
    };
  }
  return {
    ok: false,
    message: i18n.t('web:radioSources.couldNotReachStream'),
  };
}

/**
 * Best-effort read of the live ICY "StreamTitle" (what's currently playing)
 * directly from the stream's interleaved metadata. Many Icecast/Shoutcast
 * servers don't set CORS headers on the audio endpoint, so this frequently
 * can't work from a browser — callers should treat a null result as normal,
 * not an error, and fall back to static station info.
 */
const UNREADABLE_ICY_KEY = 'tahti-web-icy-unreadable';
const UNREADABLE_ICY_TTL_MS = 24 * 60 * 60 * 1000;
const PLAYLIST_STREAM = /\.(m3u8|m3u|pls)(\?|$)/i;

function loadUnreadableIcyStreams(): Map<string, number> {
  try {
    const raw = localStorage.getItem(UNREADABLE_ICY_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, number>) : {};
    const now = Date.now();
    return new Map(
      Object.entries(parsed).filter(
        ([, at]) => typeof at === 'number' && now - at < UNREADABLE_ICY_TTL_MS,
      ),
    );
  } catch {
    return new Map();
  }
}

const unreadableIcyStreams = loadUnreadableIcyStreams();

function markIcyUnreadable(streamUrl: string) {
  unreadableIcyStreams.set(streamUrl, Date.now());
  try {
    localStorage.setItem(
      UNREADABLE_ICY_KEY,
      JSON.stringify(Object.fromEntries(unreadableIcyStreams)),
    );
  } catch {
    return;
  }
}

/** Forgets which streams turned out to have no readable ICY metadata. */
export function clearUnreadableIcyStreams() {
  unreadableIcyStreams.clear();
  try {
    localStorage.removeItem(UNREADABLE_ICY_KEY);
  } catch {
    return;
  }
}

export async function readIcyStreamTitle(
  streamUrl: string,
  timeoutMs = 4000,
): Promise<string | null> {
  if (unreadableIcyStreams.has(streamUrl) || PLAYLIST_STREAM.test(streamUrl)) {
    return null;
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    let res: Response;
    try {
      res = await fetch(streamUrl, {
        headers: { 'Icy-MetaData': '1' },
        signal: controller.signal,
      });
    } catch (error) {
      if (!controller.signal.aborted) {
        markIcyUnreadable(streamUrl);
      }
      throw error;
    }
    const metaint = Number(res.headers.get('icy-metaint'));
    if (!res.body || !Number.isFinite(metaint) || metaint <= 0) {
      markIcyUnreadable(streamUrl);
      void res.body?.cancel().catch(() => {});
      return null;
    }
    const reader = res.body.getReader();
    let buffered = new Uint8Array(0);
    let audioBytesToSkip = metaint;

    const append = (chunk: Uint8Array) => {
      const next = new Uint8Array(buffered.length + chunk.length);
      next.set(buffered, 0);
      next.set(chunk, buffered.length);
      buffered = next;
    };

    // Read until we've skipped `metaint` audio bytes, then the metadata block follows.
    while (audioBytesToSkip > 0) {
      const { value, done } = await reader.read();
      if (done || !value) {
        return null;
      }
      if (value.length <= audioBytesToSkip) {
        audioBytesToSkip -= value.length;
      } else {
        append(value.slice(audioBytesToSkip));
        audioBytesToSkip = 0;
      }
    }

    // Need at least the 1-byte metadata length prefix.
    while (buffered.length < 1) {
      const { value, done } = await reader.read();
      if (done || !value) {
        return null;
      }
      append(value);
    }

    const metaLength = buffered[0] * 16;
    if (metaLength === 0) {
      return null;
    }
    while (buffered.length < 1 + metaLength) {
      const { value, done } = await reader.read();
      if (done || !value) {
        break;
      }
      append(value);
    }

    const metaBytes = buffered.slice(1, 1 + metaLength);
    void reader.cancel().catch(() => {});
    return icyStreamTitle(decodeIcyMetadata(metaBytes));
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  rsquo: '\u2019',
  lsquo: '\u2018',
  hellip: '\u2026',
};

/** HTML entities some stream servers put in titles, as characters. */
export function decodeHtmlEntities(text: string): string {
  return text.replace(
    /&(#x[\da-f]+|#\d+|[a-z]+);/gi,
    (entity, body: string) => {
      if (body[0] === '#') {
        const code = /^#x/i.test(body)
          ? parseInt(body.slice(2), 16)
          : Number(body.slice(1));
        return Number.isFinite(code) && code > 0 && code <= 0x10ffff
          ? String.fromCodePoint(code)
          : entity;
      }
      return NAMED_ENTITIES[body.toLowerCase()] ?? entity;
    },
  );
}

/** ICY metadata as UTF-8, or Latin-1 from older servers. */
export function decodeIcyMetadata(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('latin1').decode(bytes);
  }
}

/** The StreamTitle value, apostrophes inside the title kept. */
export function icyStreamTitle(metaText: string): string | null {
  const match =
    /StreamTitle='(.*?)';/s.exec(metaText) ??
    /StreamTitle='(.*)'/s.exec(metaText);
  return match?.[1] ? decodeHtmlEntities(match[1]).trim() || null : null;
}

export function playableFromRadioStation(
  station: RadioStation,
  nowPlaying?: string | null,
): TahtiPlayable {
  return {
    id: `radio:${station.id}`,
    kind: 'radio',
    title: nowPlaying || station.name,
    artist: nowPlaying
      ? station.name
      : i18n.t('web:radioSources.internetRadio'),
    coverUrl: station.favicon,
    streamUrl: station.streamUrl,
    protocol: 'https',
    sourceProvider: 'radio',
  };
}
