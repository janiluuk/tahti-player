import { TAHTI_RADIO_SLUG } from '../api/playables';

export type RadioStation = {
  id: string;
  name: string;
  logoUrl: string;
  language: string;
  bitrateKbps: number;
  codec: string;
  genre: string;
  streamUrl: string | null;
  detailUrl: string;
  programmingUrl?: string | null;
  /** False stops Tahti reading what this station is playing, from its
   * programme page and from its stream, when a site changes or objects. */
  nowPlaying?: boolean;
  /** Prefer stream ICY `StreamTitle` only (no programme-page scrape). */
  nowPlayingIcyOnly?: boolean;
};

export const RADIO_STATIONS: RadioStation[] = [
  {
    id: 'jouluradio',
    name: 'Jouluradio',
    logoUrl: 'https://livetaajuus.fi/media/logos/jouluradio.png',
    language: 'Finnish',
    bitrateKbps: 128,
    codec: 'AAC',
    genre: 'Christmas',
    streamUrl:
      'https://aud-stream-jouluradio01.nm-elemental.nelonenmedia.fi/master.m3u8',
    detailUrl: 'https://www.jouluradio.fi/',
    nowPlayingIcyOnly: true,
  },
  {
    id: 'christmas-fm',
    name: 'Christmas FM',
    logoUrl: '/radio-logos/christmas-fm.webp',
    language: 'English',
    bitrateKbps: 128,
    codec: 'MP3',
    genre: 'Christmas',
    streamUrl: 'https://christmasfm.cdnstream1.com/2547_128.mp3',
    detailUrl: 'https://christmasfm.com/',
    nowPlayingIcyOnly: true,
  },
  {
    id: 'heart-80s',
    name: 'Heart 80s',
    logoUrl: '/radio-logos/heart-80s.webp',
    language: 'English',
    bitrateKbps: 128,
    codec: 'MP3',
    genre: '80s',
    streamUrl: 'https://media-ssl.musicradio.com/Heart80sMP3',
    detailUrl: 'https://www.heart.co.uk/80s/',
    nowPlayingIcyOnly: true,
  },
  {
    id: 'ylex',
    name: 'YleX',
    logoUrl: '/radio-logos/ylex.webp',
    language: 'Finnish',
    bitrateKbps: 128,
    codec: 'AAC',
    genre: 'Pop / Hits',
    streamUrl: 'https://icecast.live.yle.fi/radio/YleX/icecast.audio',
    detailUrl: 'https://areena.yle.fi/podcastit/ohjelmat/57-3BdQK6a2a',
    nowPlayingIcyOnly: true,
  },
  {
    id: 'radio-helsinki',
    name: 'Radio Helsinki',
    logoUrl: '/radio-logos/radio-helsinki.webp',
    language: 'Finnish',
    bitrateKbps: 256,
    codec: 'MP3',
    genre: 'Talk / Variety',
    streamUrl: 'https://stream.radiohelsinki.fi/stream',
    detailUrl: 'https://www.radiohelsinki.fi/',
    programmingUrl: 'https://www.radiohelsinki.fi/ohjelmakartta/',
  },
  {
    id: 'radio-rock',
    name: 'Radio Rock',
    logoUrl: '/radio-logos/radio-rock.webp',
    language: 'Finnish',
    bitrateKbps: 256,
    codec: 'AAC',
    genre: 'Rock',
    streamUrl:
      'https://aud-stream-radiorock.nm-elemental.nelonenmedia.fi/playlist.m3u8',
    detailUrl: 'https://www.radiorock.fi/',
    nowPlayingIcyOnly: true,
  },
  {
    id: 'suomipop',
    name: 'Suomipop',
    logoUrl: '/radio-logos/suomipop.webp',
    language: 'Finnish',
    bitrateKbps: 256,
    codec: 'AAC',
    genre: 'Pop',
    streamUrl:
      'https://aud-stream-suomipop.nm-elemental.nelonenmedia.fi/playlist.m3u8',
    detailUrl: 'https://www.supla.fi/suomipop',
    nowPlayingIcyOnly: true,
  },
  {
    id: 'finnradio',
    name: 'FinnRadio',
    logoUrl: '/radio-logos/finnradio.webp',
    language: 'Finnish',
    bitrateKbps: 192,
    codec: 'MP3',
    genre: 'Indie / Alternative',
    streamUrl: 'https://servidor39-5.brlogic.com:7076/live',
    detailUrl: 'https://www.finnradio.live/',
    programmingUrl: 'https://www.finnradio.live/ohjelmaopas',
  },
];

export const DEFAULT_ENABLED_STATION_IDS: string[] = RADIO_STATIONS.map(
  (station) => station.id,
);

/** Stations added to the defaults after launch, switched on once for
 * visitors whose saved station list predates them. */
export const STATIONS_ADDED_IN_V7: string[] = ['christmas-fm', 'heart-80s'];

export function radioStation(id: string): RadioStation | undefined {
  return RADIO_STATIONS.find((s) => s.id === id);
}

/** Where to read what a station is playing, or null when its now-playing is
 * switched off. */
export function stationNowPlayingSource(
  station: Pick<
    RadioStation,
    'programmingUrl' | 'streamUrl' | 'nowPlaying' | 'nowPlayingIcyOnly'
  >,
): { programmingUrl: string | null; streamUrl: string | null } | null {
  if (station.nowPlaying === false) {
    return null;
  }
  return {
    programmingUrl: station.nowPlayingIcyOnly
      ? null
      : (station.programmingUrl ?? null),
    streamUrl: station.streamUrl ?? null,
  };
}

const CATALOG_PLAYABLE_PREFIX = 'radio-widget:';
const PRESET_PLAYABLE_PREFIX = 'radio-preset:';

/** True for a playable that is an internet radio stream (a catalog station
 * or an admin preset), as opposed to a Tahti channel. */
export function isInternetRadioPlayableId(id: string): boolean {
  return (
    id.startsWith(CATALOG_PLAYABLE_PREFIX) ||
    id.startsWith(PRESET_PLAYABLE_PREFIX)
  );
}

/** The catalog station a playing internet radio stream belongs to, so the
 * player can link to its page. Presets carry no catalog id and are matched
 * by station name, which the player keeps as the title or the artist line. */
export function radioStationIdForPlayable(playable: {
  id: string;
  title?: string | null;
  artist?: string | null;
}): string | undefined {
  if (playable.id.startsWith(CATALOG_PLAYABLE_PREFIX)) {
    const id = playable.id.slice(CATALOG_PLAYABLE_PREFIX.length);
    return radioStation(id)?.id;
  }
  if (playable.id.startsWith(PRESET_PLAYABLE_PREFIX)) {
    return RADIO_STATIONS.find(
      (station) =>
        station.name === playable.artist || station.name === playable.title,
    )?.id;
  }
  return undefined;
}

export function radioStationRouteIdForPlayable(playable: {
  id: string;
  title?: string | null;
  artist?: string | null;
  channelSlug?: string | null;
}): string | undefined {
  if (
    playable.id === `radio:${TAHTI_RADIO_SLUG}` ||
    playable.channelSlug === TAHTI_RADIO_SLUG
  ) {
    return TAHTI_RADIO_SLUG;
  }
  return radioStationIdForPlayable(playable);
}

export function radioStationPlayable(
  station: RadioStation & { streamUrl: string },
): {
  id: string;
  kind: 'radio';
  title: string;
  artist: string;
  coverUrl: string;
  streamUrl: string;
  protocol: 'https';
  sourceProvider: string;
} {
  return {
    id: `radio-widget:${station.id}`,
    kind: 'radio',
    title: station.name,
    artist: `${station.language} · ${station.genre}`,
    coverUrl: station.logoUrl,
    streamUrl: station.streamUrl,
    protocol: 'https',
    sourceProvider: 'internet-radio',
  };
}
