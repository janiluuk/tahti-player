import { useCallback, useEffect, useRef, useState } from 'react';

import {
  fetchStationNowPlaying,
  fetchStationProgrammeFields,
  type StationProgramme,
} from '../api/radio-now-playing';
import type { RadioRecentlyPlayedItem } from '../api/radio-public';
import { readIcyStreamTitle } from '../api/radio-sources';
import {
  radioStation,
  radioStationIdForPlayable,
  stationNowPlayingSource,
  type RadioStation,
} from '../content/radioStations';
import { usePolling } from './usePolling';

const POLL_MS = 30_000;
const HISTORY_LIMIT = 24;

export type InternetRadioSession = {
  station: RadioStation;
  /** EPG / current show name when the station publishes one. */
  program: string | null;
  /** Current track line (artist — title, or raw ICY). */
  track: string | null;
  /** Newest-first track history while this station has been playing. */
  history: RadioRecentlyPlayedItem[];
};

function parseTrackLine(line: string): { title: string; artistName: string } {
  const dash = /^(.+?)\s+[—–-]\s+(.+)$/.exec(line.trim());
  if (dash) {
    return { artistName: dash[1].trim(), title: dash[2].trim() };
  }
  return { title: line.trim(), artistName: '' };
}

function historyId(stationId: string, track: string, at: number): string {
  return `${stationId}:${at}:${track.slice(0, 48)}`;
}

/** While an internet-radio playable is in the player, poll its programme /
 * stream metadata and keep a short Just-played history of track changes.
 * Null when nothing relevant is playing. */
export function useInternetRadioSession(
  playable:
    { id: string; kind?: string; streamUrl?: string | null } | null | undefined,
  enabled: boolean,
): InternetRadioSession | null {
  const stationId = playable ? radioStationIdForPlayable(playable) : undefined;
  const station = stationId ? radioStation(stationId) : undefined;
  const source = station
    ? stationNowPlayingSource({
        ...station,
        streamUrl: playable?.streamUrl ?? station.streamUrl,
      })
    : null;
  const active = Boolean(enabled && station && source);

  const [program, setProgram] = useState<string | null>(null);
  const [track, setTrack] = useState<string | null>(null);
  const [history, setHistory] = useState<RadioRecentlyPlayedItem[]>([]);
  const lastTrackRef = useRef<string | null>(null);
  const stationKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!station || !active) {
      setProgram(null);
      setTrack(null);
      setHistory([]);
      lastTrackRef.current = null;
      stationKeyRef.current = null;
      return;
    }
    if (stationKeyRef.current !== station.id) {
      stationKeyRef.current = station.id;
      setHistory([]);
      lastTrackRef.current = null;
      setProgram(null);
      setTrack(null);
    }
  }, [active, station]);

  const refresh = useCallback(async () => {
    if (!station || !source) {
      return;
    }
    let nextProgram: string | null = null;
    let nextTrack: string | null = null;

    if (source.programmingUrl) {
      const fields: StationProgramme | null = await fetchStationProgrammeFields(
        source.programmingUrl,
      );
      nextProgram = fields?.title?.trim() || null;
      nextTrack = fields?.artist?.trim() || null;
    }
    if (!nextTrack && source.streamUrl) {
      const icy =
        (await readIcyStreamTitle(source.streamUrl).catch(() => null)) ??
        (await fetchStationNowPlaying({
          programmingUrl: null,
          streamUrl: source.streamUrl,
        }));
      if (icy?.trim()) {
        nextTrack = icy.trim();
      }
    }

    setProgram(nextProgram);
    setTrack(nextTrack);

    if (nextTrack && nextTrack !== lastTrackRef.current) {
      const previous = lastTrackRef.current;
      lastTrackRef.current = nextTrack;
      if (previous) {
        const parsed = parseTrackLine(previous);
        const playedAt = new Date().toISOString();
        setHistory((current) => {
          const item: RadioRecentlyPlayedItem = {
            id: historyId(station.id, previous, Date.now()),
            title: parsed.title,
            artistName: parsed.artistName || station.name,
            artistUsername: null,
            artworkUrl: station.logoUrl,
            playedAt,
          };
          return [item, ...current].slice(0, HISTORY_LIMIT);
        });
      }
    }
  }, [source, station]);

  useEffect(() => {
    if (active) {
      void refresh();
    }
  }, [active, refresh]);

  usePolling(() => void refresh(), POLL_MS, active);

  if (!active || !station) {
    return null;
  }
  return { station, program, track, history };
}
