import { useCallback, useEffect, useRef, useState } from 'react';

import { TAHTI_RADIO_SLUG } from '../api/playables';
import { fetchStationNowPlaying } from '../api/radio-now-playing';
import {
  fetchRadioShowNowPlaying,
  type RadioShowNowPlayingTrack,
} from '../api/shows/public-show';
import type { RadioShowOnAir } from '../api/types';
import {
  radioStation,
  radioStationIdForPlayable,
  stationNowPlayingSource,
} from '../content/radioStations';
import { usePlayerStore } from '../stores/playerStore';
import { usePolling } from './usePolling';

const POLL_MS = 30_000;

/** What a radio station is playing, refreshed every 30 seconds while
 * `enabled` and the tab is visible. Null until known, or when the station
 * says nothing. The last answer stays while polling is paused. */
export function useStationNowPlaying(
  programmingUrl: string | null | undefined,
  streamUrl: string | null | undefined,
  enabled = true,
): string | null {
  const key = `${programmingUrl ?? ''}\n${streamUrl ?? ''}`;
  const [answer, setAnswer] = useState<{
    key: string;
    value: string | null;
  } | null>(null);
  const keyRef = useRef(key);
  keyRef.current = key;
  const active = enabled && Boolean(programmingUrl || streamUrl);

  const refresh = useCallback(async () => {
    const value = await fetchStationNowPlaying({ programmingUrl, streamUrl });
    // A slow answer for a station the caller has since left is dropped.
    if (keyRef.current === key) {
      setAnswer({ key, value });
    }
  }, [key, programmingUrl, streamUrl]);

  useEffect(() => {
    if (active) {
      void refresh();
    }
  }, [active, refresh]);

  usePolling(() => void refresh(), POLL_MS, active);

  return answer?.key === key ? answer.value : null;
}

type PlayerPlayable = {
  id: string;
  kind?: string;
  title: string;
  artist: string;
  streamUrl?: string | null;
  channelSlug?: string;
};

type TahtiRadioNowPlaying = {
  track: RadioShowNowPlayingTrack | null;
  show: RadioShowOnAir | null;
};

function isTahtiRadioPlayable(
  playable: PlayerPlayable | null | undefined,
): boolean {
  if (!playable || playable.kind === 'sound') {
    return false;
  }
  return (
    playable.id === `radio:${TAHTI_RADIO_SLUG}` ||
    playable.channelSlug === TAHTI_RADIO_SLUG
  );
}

export function usePlayerStationNowPlaying(
  playable: PlayerPlayable | null | undefined,
): { title: string; artist: string } | null {
  const status = usePlayerStore((s) => s.status);
  const playingOrLoading = status === 'playing' || status === 'loading';
  const isTahtiRadio = isTahtiRadioPlayable(playable);
  const station =
    playable && !isTahtiRadio
      ? radioStation(radioStationIdForPlayable(playable) ?? '')
      : undefined;
  const source = station
    ? stationNowPlayingSource({
        ...station,
        streamUrl: playable?.streamUrl ?? station.streamUrl,
      })
    : null;
  const nowPlaying = useStationNowPlaying(
    source?.programmingUrl,
    source?.streamUrl,
    playingOrLoading,
  );

  const [tahtiNow, setTahtiNow] = useState<TahtiRadioNowPlaying | null>(null);
  const refreshTahti = useCallback(async () => {
    const result = await fetchRadioShowNowPlaying(TAHTI_RADIO_SLUG);
    setTahtiNow({ track: result.data, show: result.show ?? null });
  }, []);

  const pollTahti = isTahtiRadio && playingOrLoading;
  useEffect(() => {
    if (!isTahtiRadio) {
      setTahtiNow(null);
      return;
    }
    if (pollTahti) {
      void refreshTahti();
    }
  }, [isTahtiRadio, pollTahti, refreshTahti]);

  usePolling(() => void refreshTahti(), POLL_MS, pollTahti);

  if (isTahtiRadio && playable && tahtiNow) {
    const { track, show } = tahtiNow;
    if (track) {
      return {
        title: track.title,
        artist: show?.name
          ? `${track.artistName} · ${show.name}`
          : track.artistName,
      };
    }
    if (show?.name) {
      return {
        title: playable.title,
        artist: `${playable.artist} · ${show.name}`,
      };
    }
    return null;
  }

  return station && nowPlaying
    ? { title: nowPlaying, artist: station.name }
    : null;
}
