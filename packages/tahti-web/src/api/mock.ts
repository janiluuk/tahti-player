import { toEmbedPlaybackProvider } from '../lib/embedSrc';
import {
  getMockBackgroundColorSchemeJson,
  getMockBackgroundVisualPreset,
  getMockBrandAccentPreset,
  getMockChannelColorScheme,
  getMockChannelLinks,
  getMockHeaderStyle,
  getMockNowPlayingOverlaySettingsJson,
  getMockNowPlayingOverlayStyle,
  getMockPlayerColorSchemeJson,
  getMockPlayerOverlay,
  getMockTextOverlay,
  getMockUseBackgroundGradient,
  getMockUsePlayerGradient,
  getMockVideoBackgroundUrl,
  getMockVisualPreset,
  getMockVisualSettingsJson,
} from './channel-design';
import { mockVisual } from './channel-design/mock';
import type { OnAirChannel } from './listen';
import { mockChatStoreMessages } from './mock-chat-store';
import { isMockChannelLive } from './mock-live-session';
import { mockFixture } from './mock-overrides';
import { getMockFreeSubscriptionsEnabled } from './mock-profile-preferences';
import { mockReleaseTrackStems } from './release-track-stems';
import type {
  Announcement,
  BoardResolution,
  ChannelDirectoryResponse,
  ChannelSoundItem,
  ChatAccess,
  ChatMessage,
  DiscoverTrackItem,
  FanTiersResponse,
  FeedResponse,
  PublicChannel,
  PublicCollection,
  PublicProfile,
  PublicTrackDetail,
  RadioNowPlaying,
  RadioRecentlyPlayedItem,
  SearchResponse,
  SmartLinkView,
  TahtiPlayable,
  TrackComment,
  TransparencyGrantReport,
  TransparencyLedgerEntry,
  TransparencyYtd,
  VenueDirectoryItem,
  VenueProfile,
} from './types';

/** Always-on station slug — matches production `TAHTI_RADIO_SLUG`. */
export const TAHTI_RADIO_SLUG = 'tahti-radio';

/** Public HLS fixture so the player works without a live Tahti stack. */
export const DEMO_HLS =
  'https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_fmp4/master.playlist.m3u8';

/** Sample progressive audio for archive / collection mocks. */
export const DEMO_MP3 =
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3';

/** Slugs actually broadcasting in the mock world — everyone else is an
 * artist you browse (archive/tracks), not a live station. Matches the
 * member relay in `mockRadio()`. */
const LIVE_SLUGS = new Set([TAHTI_RADIO_SLUG, 'northern-lights']);

/** Channels airing their 24/7 sound rotation without a live DJ (the
 * Replay tier). Metsänpeitto has no rotation track playing, the way a
 * production channel with no public sounds streams only silence. */
const REPLAY_SLUGS = new Set(['tundra-static', 'metsanpeitto']);
const SILENT_REPLAY_SLUGS = new Set(['metsanpeitto']);

type StationRelease = {
  title: string;
  type: 'ALBUM' | 'EP' | 'SINGLE';
  description: string;
};

type StationContent = {
  displayName: string;
  genres: string[];
  bio: string;
  colorAccent: string;
  colorHighlight: string;
  nowPlayingTitle: string;
  followerCount: number;
  pronouns?: string | null;
  trackTitles: string[];
  releases: StationRelease[];
  /** Optional artwork — most mock stations intentionally ship without any
   * (avatarUrl/bannerUrl/artworkUrl null) to keep fixtures obviously
   * placeholder; a station can opt in for screenshot fidelity. */
  avatarUrl?: string;
  /** Parallel to `trackTitles` — cover art each track/archive item shows. */
  trackArtwork?: string[];
  /** Parallel to `releases`. */
  releaseArtwork?: string[];
};

/** Per-station mock content — keeps the listen directory, artist pages, and
 * archive items feeling like distinct channels instead of one repeated blurb. */
const STATION_CONTENT: Record<string, StationContent> = {
  'northern-lights': {
    displayName: 'Northern Lights',
    genres: ['ambient', 'live'],
    bio: '24/7 community radio — always on while we grow the member meta-stream. Tune in and chat with listeners worldwide.',
    colorAccent: '#22D3EE',
    colorHighlight: '#A78BFA',
    nowPlayingTitle: 'Aurora Drift',
    followerCount: 412,
    pronouns: 'she/her',
    trackTitles: [
      'Aurora Drift',
      'Midnight Broadcast',
      'Archive Session 02',
      'Kaamos Bloom',
    ],
    trackArtwork: [
      '/mock/tahti-selects/aurora-drift.webp',
      '/mock/tahti-selects/midnight-broadcast.webp',
      '/mock/tahti-selects/archive-session-02.webp',
      '/mock/tahti-selects/kaamos-bloom.webp',
    ],
    releases: [
      {
        title: 'First Light EP',
        type: 'EP',
        description:
          'Four-track EP built from a winter of live broadcasts — slow-building pads recorded during actual aurora activity over Rovaniemi.',
      },
      {
        title: 'Polar Static',
        type: 'ALBUM',
        description:
          'A full-length ambient record mixed entirely from field recordings collected on member listening sessions across two winters.',
      },
    ],
    releaseArtwork: [
      '/mock/northern-lights/cover-first-light.svg',
      '/mock/northern-lights/cover-polar-static.svg',
    ],
  },
  'screenshot-demo': {
    displayName: 'Screenshot Demo',
    genres: ['electronic'],
    bio: 'Demo channel used for screenshot fixtures — kept intentionally minimal so UI captures stay legible.',
    colorAccent: '#22D3EE',
    colorHighlight: '#A78BFA',
    nowPlayingTitle: 'Live set',
    followerCount: 58,
    trackTitles: ['Fixture Loop', 'Screenshot Pad', 'Test Tone Suite'],
    releases: [
      {
        title: 'Fixture Set',
        type: 'EP',
        description: 'Placeholder release used to populate screenshot flows.',
      },
    ],
  },
  'midnight-cartography': {
    displayName: 'Midnight Cartography',
    genres: ['downtempo', 'trip-hop'],
    bio: 'Helsinki duo mapping late-night bus routes into slow breakbeats and tape-warped bass. Weekly show, Thursdays after midnight.',
    colorAccent: '#FB7185',
    colorHighlight: '#FBBF24',
    nowPlayingTitle: 'Route 550 (live dub)',
    followerCount: 1024,
    pronouns: 'they/them',
    trackTitles: [
      'Route 550',
      'Ring Rail Interlude',
      'Sleeper Cabin',
      'Harbour Fog',
      'Last Tram Home',
    ],
    releases: [
      {
        title: 'Night Bus Atlas',
        type: 'ALBUM',
        description:
          'Nine tracks recorded riding Helsinki night buses end to end, each named for the route that inspired it. Field noise left in on purpose.',
      },
      {
        title: 'Ring Rail',
        type: 'SINGLE',
        description:
          'A single built entirely from recordings made on the Ring Rail loop over one rainy October week.',
      },
    ],
  },
  'tundra-static': {
    displayName: 'Tundra Static',
    genres: ['noise', 'experimental'],
    bio: 'Contact-mic experiments and modular noise from an artist collective in Oulu. Not for the faint of speaker.',
    colorAccent: '#34D399',
    colorHighlight: '#64748B',
    nowPlayingTitle: 'Permafrost Feedback Loop',
    followerCount: 233,
    trackTitles: [
      'Permafrost Feedback Loop',
      'Rust Belt Choir',
      'Pipeline Hum',
      'Static Migration',
    ],
    releases: [
      {
        title: 'Signal Decay',
        type: 'ALBUM',
        description:
          'A full-length exploration of contact-mic recordings taken from decommissioned industrial sites around the Oulu river.',
      },
    ],
  },
  'saimaa-sessions': {
    displayName: 'Saimaa Sessions',
    genres: ['jazz', 'improv'],
    bio: 'Lakeside improv jazz trio broadcasting live from a boathouse studio on Saimaa. Expect long forms and open mic guests.',
    colorAccent: '#60A5FA',
    colorHighlight: '#FBBF24',
    nowPlayingTitle: 'Boathouse Session — Set 1',
    followerCount: 687,
    pronouns: 'he/him',
    trackTitles: [
      'Boathouse Session — Set 1',
      'Ice-Out Suite',
      'Ferry Bell Changes',
      'Late Summer Modal',
      'Boathouse Session — Set 2',
    ],
    releases: [
      {
        title: 'Ice-Out',
        type: 'ALBUM',
        description:
          'Recorded live over three consecutive lake thaws, this record follows the trio through fully improvised long-form sets.',
      },
      {
        title: 'Boathouse Sessions Vol. 1',
        type: 'EP',
        description:
          'The first in an ongoing archive series pulled straight from unedited boathouse broadcast tapes.',
      },
    ],
  },
  'kaiku-collective': {
    displayName: 'Kaiku Collective',
    genres: ['hip-hop', 'beats'],
    bio: 'Turku beatmaker collective — six producers trading a weekly slot, always closing with an open freestyle line.',
    colorAccent: '#A78BFA',
    colorHighlight: '#22D3EE',
    nowPlayingTitle: 'Echo Chamber Cypher',
    followerCount: 1560,
    trackTitles: [
      'Echo Chamber Cypher',
      'Turku Loop Diary',
      'Sample Crate Vol. 4',
      'Freestyle Line (Live)',
    ],
    releases: [
      {
        title: 'Loop Diary',
        type: 'ALBUM',
        description:
          'A rotating-producer compilation — each of the six Kaiku members contributes two beats built the same week they were recorded.',
      },
      {
        title: 'Cypher Tapes',
        type: 'EP',
        description:
          'Raw freestyle closers pulled from six months of live weekly sessions, sequenced back to back with no edits.',
      },
    ],
  },
  'valo-radio': {
    displayName: 'Valo Radio',
    genres: ['synthwave', 'retro'],
    bio: 'Neon-soaked synth broadcasts out of Tampere. Analog gear only, monthly all-night streams for the arcade crowd.',
    colorAccent: '#FBBF24',
    colorHighlight: '#FB7185',
    nowPlayingTitle: 'Arcade Sunset',
    followerCount: 894,
    pronouns: 'she/her',
    trackTitles: [
      'Arcade Sunset',
      'Analog Heart',
      'Grid Runner',
      'Chrome Highway',
      'Neon Curfew',
    ],
    releases: [
      {
        title: 'Chrome Highway',
        type: 'ALBUM',
        description:
          'An all-analog synthwave record tracked live to tape over a single all-night session, no sequencing plugins used.',
      },
      {
        title: 'Arcade Sunset',
        type: 'SINGLE',
        description:
          'Lead single from the monthly all-night stream series — built around a single arpeggiator patch recorded live.',
      },
    ],
  },
  metsanpeitto: {
    displayName: 'Metsänpeitto',
    genres: ['folk', 'acoustic'],
    bio: 'Dark Finnish folk duo recording acoustic sets deep in the forest — kantele, field recordings, and close harmony.',
    colorAccent: '#34D399',
    colorHighlight: '#A78BFA',
    nowPlayingTitle: 'Forest Cover (live)',
    followerCount: 349,
    pronouns: 'they/them',
    trackTitles: [
      'Forest Cover',
      'Kantele Waltz',
      'Moss Path',
      'Northern Lullaby',
    ],
    releases: [
      {
        title: 'Forest Cover',
        type: 'EP',
        description:
          'Four songs tracked outdoors on portable recorders during a week camped near Nuuksio — wind and birdsong left untouched.',
      },
    ],
  },
  'dj-moonlight': {
    displayName: 'DJ Moonlight',
    genres: ['deep house', 'nu-disco'],
    bio: 'Helsinki selector spinning warm, filtered house for the drive home. Monthly After Hours residency and the odd rooftop set when the weather holds.',
    colorAccent: '#A78BFA',
    colorHighlight: '#FB7185',
    nowPlayingTitle: 'Moonlight Drive (live mix)',
    followerCount: 2140,
    pronouns: 'she/her',
    avatarUrl: '/mock/dj-moonlight/avatar.svg',
    trackTitles: [
      'Moonlight Drive',
      'After Hours Radio',
      'Blue Hour',
      'Neon Tide',
    ],
    trackArtwork: [
      '/mock/dj-moonlight/cover-moonlight-drive.svg',
      '/mock/tahti-selects/after-hours-radio.webp',
      '/mock/tahti-selects/blue-hour.webp',
      '/mock/dj-moonlight/cover-after-hours.svg',
    ],
    releases: [
      {
        title: 'Moonlight Drive',
        type: 'EP',
        description:
          'Two-track EP built for the late-night A1 loop out of Helsinki — sidechained pads and a vocoder hook recorded live during a winter drive.',
      },
      {
        title: 'After Hours',
        type: 'ALBUM',
        description:
          "Warm, filtered cuts from DJ Moonlight's residency — mixed down from the closing sets nobody wanted to leave.",
      },
    ],
    releaseArtwork: [
      '/mock/dj-moonlight/cover-moonlight-drive.svg',
      '/mock/dj-moonlight/cover-after-hours.svg',
    ],
  },
};

// Deterministic demo roles so the directory's DJ/Producer/Band filter chips
// have something to actually filter in mock mode.
const MOCK_ARTIST_ROLES: Record<string, string[]> = {
  'northern-lights': ['producer'],
  'midnight-cartography': ['dj'],
  'tundra-static': ['band'],
  'saimaa-sessions': ['producer', 'dj'],
  'kaiku-collective': ['band'],
  'valo-radio': ['dj'],
  'dj-moonlight': ['dj'],
};

const MOCK_DIRECTORY: ChannelDirectoryResponse = {
  items: Object.entries(STATION_CONTENT).map(([slug, s]) => ({
    slug,
    username: slug,
    displayName: s.displayName,
    avatarUrl: s.avatarUrl ?? null,
    genres: s.genres,
    isActive: LIVE_SLUGS.has(slug),
    artistRoles: MOCK_ARTIST_ROLES[slug] ?? [],
    hasActiveShows: LIVE_SLUGS.has(slug),
  })),
  // tahti-radio is featured via fetchRadioStation on Listen — not listed here.
};

function buildMockDirectory(): ChannelDirectoryResponse {
  return MOCK_DIRECTORY;
}

/** Offline stand-in for GET /api/v1/search — matches artists from the mock
 * directory, tracks from each archive, and each artist's Favorites vault
 * when the query hits the collection name/slug (not the owner — owner
 * matches stay under Artists). */
function buildMockSearch(
  q: string,
  type: 'all' | 'tracks' | 'artists' | 'collections' = 'all',
): SearchResponse {
  const needle = q.trim().toLowerCase();
  const artists =
    type === 'tracks' || type === 'collections'
      ? []
      : MOCK_DIRECTORY.items
          .filter(
            (item) =>
              item.displayName.toLowerCase().includes(needle) ||
              item.username.toLowerCase().includes(needle),
          )
          .map((item) => ({
            username: item.username,
            displayName: item.displayName,
            avatarUrl: item.avatarUrl,
            channelSlug: item.slug,
          }));
  const tracks =
    type === 'artists' || type === 'collections'
      ? []
      : MOCK_DIRECTORY.items.flatMap((item) =>
          mockSoundItems(item.slug)
            .filter((track) => track.title.toLowerCase().includes(needle))
            .map((track) => ({
              id: track.id,
              title: track.title,
              artistName: track.artistName ?? item.displayName,
              channelSlug: item.slug,
              durationSec: track.durationSec ?? null,
              coverUrl: track.bannerUrl ?? null,
              audioUrl: track.audioUrl ?? null,
            })),
        );
  const collections =
    type === 'tracks' || type === 'artists'
      ? []
      : MOCK_DIRECTORY.items.flatMap((item) => {
          const slug = mockFavoritesSlug(item.username);
          const name = 'Favorites vault';
          const haystack = [name, slug, 'playlist', 'favorites', 'vault']
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(needle)) {
            return [];
          }
          return [
            {
              slug,
              name,
              coverUrl: null as string | null,
              ownerUsername: item.username,
              ownerDisplayName: item.displayName,
            },
          ];
        });
  return { tracks, artists, collections };
}

function stationContent(slug: string): StationContent {
  return (
    STATION_CONTENT[slug] ?? {
      displayName: slug,
      genres: [],
      bio: 'Independent Tahti channel.',
      colorAccent: '#22D3EE',
      colorHighlight: '#A78BFA',
      nowPlayingTitle: 'Live set',
      followerCount: 12,
      trackTitles: ['Midnight Broadcast', 'Archive Session 02', 'Late Session'],
      releases: [
        {
          title: 'First Light EP',
          type: 'EP',
          description: 'Debut release.',
        },
      ],
    }
  );
}

/** Curated demo artists keep their own fixed look — only a slug that isn't
 * one of them (i.e. the signed-in mock user's own channel) reflects
 * Channel Designer edits, so editing your own header/colors doesn't also
 * repaint every other artist's demo channel. */
const isCuratedStation = (key: string) =>
  Object.prototype.hasOwnProperty.call(STATION_CONTENT, key);

function buildMockChannel(slug: string): PublicChannel {
  const isRadio = slug === TAHTI_RADIO_SLUG;
  const contentKey = isRadio ? 'northern-lights' : slug;
  const content = stationContent(contentKey);
  // Catalog radio + northern-lights stay live; artist go-live also lights
  // the session slug persisted in mock-live-session (survives reload).
  const live = LIVE_SLUGS.has(slug) || isMockChannelLive(slug);
  const airing = live || REPLAY_SLUGS.has(slug);
  const usesOwnDesign = !isRadio && !isCuratedStation(contentKey);
  const ownColorScheme = getMockChannelColorScheme();
  return {
    slug,
    ...(usesOwnDesign
      ? {
          topBarText: mockVisual.topBarText,
          showSiteSidebar: mockVisual.showSiteSidebar,
          showSiteBottomBar: mockVisual.showSiteBottomBar,
          showSiteHeader: mockVisual.showSiteHeader,
          artistBlockVisibilityJson: mockVisual.artistBlockVisibilityJson,
        }
      : {}),
    state: airing ? 'LIVE' : 'OFFLINE',
    channelKind: isRadio ? 'RADIO' : 'ARTIST',
    nextBroadcastNote: isRadio ? 'Weekly shows, all week long' : null,
    nextBroadcastAt: null,
    // Tahti Radio's "LIVE" is the always-on 24/7 rotation, not a real
    // broadcast -- mirrors the real backend's signalConnected contract
    // (an ingest signal, not just channel state) so mock mode exercises
    // the same LIVE-badge distinction as production.
    signalConnected: live && slug !== TAHTI_RADIO_SLUG,
    hlsUrl: airing ? DEMO_HLS : null,
    chatEnabled: true,
    visualPreset: isRadio
      ? 'REACTIVE_GRID'
      : usesOwnDesign
        ? getMockVisualPreset()
        : 'AURORA',
    headerStyle: usesOwnDesign ? getMockHeaderStyle() : 'GRADIENT',
    videoBackgroundUrl: usesOwnDesign ? getMockVideoBackgroundUrl() : null,
    brandAccentPreset: usesOwnDesign ? getMockBrandAccentPreset() : 'aurora',
    visualSettingsJson: usesOwnDesign ? getMockVisualSettingsJson() : null,
    usePlayerGradient: usesOwnDesign ? getMockUsePlayerGradient() : false,
    playerColorSchemeJson: usesOwnDesign
      ? getMockPlayerColorSchemeJson()
      : null,
    useBackgroundGradient: usesOwnDesign
      ? getMockUseBackgroundGradient()
      : false,
    backgroundColorSchemeJson: usesOwnDesign
      ? getMockBackgroundColorSchemeJson()
      : null,
    backgroundVisualPreset: usesOwnDesign
      ? getMockBackgroundVisualPreset()
      : null,
    colorSchemeJson: JSON.stringify(
      usesOwnDesign
        ? {
            accent: ownColorScheme.accent,
            highlight: ownColorScheme.highlight,
            bg: ownColorScheme.bg,
            text: ownColorScheme.text,
            muted: ownColorScheme.muted,
          }
        : {
            accent: content.colorAccent,
            highlight: content.colorHighlight,
            bg: '#0B1220',
            text: '#F8FAFC',
            muted: '#64748B',
          },
    ),
    colorScheme: usesOwnDesign
      ? {
          accent: ownColorScheme.accent,
          highlight: ownColorScheme.highlight,
          bg: ownColorScheme.bg,
          text: ownColorScheme.text,
          muted: ownColorScheme.muted,
        }
      : {
          accent: content.colorAccent,
          highlight: content.colorHighlight,
          bg: '#0B1220',
          text: '#F8FAFC',
          muted: '#64748B',
        },
    // The rest of this mock is a per-slug fabrication, disconnected from
    // channel-design.ts's own mock state — nowPlayingOverlayStyle is the one
    // field wired to the artist's actual saved Channel Designer pick, so the
    // preset selector is demonstrable end-to-end without touching every
    // other (pre-existing, unrelated) hardcoded field here.
    nowPlayingOverlayStyle: getMockNowPlayingOverlayStyle(),
    nowPlayingOverlaySettingsJson: getMockNowPlayingOverlaySettingsJson(),
    channelLinks: getMockChannelLinks(),
    textOverlayMode: getMockTextOverlay().mode,
    textOverlayText: getMockTextOverlay().text,
    textOverlayAlign: getMockTextOverlay().align,
    playerOverlayMode: getMockPlayerOverlay().mode,
    playerOverlayText: getMockPlayerOverlay().text,
    playerOverlayAlign: getMockPlayerOverlay().align,
    user: {
      username: slug,
      displayName: isRadio ? 'Tahti Radio' : content.displayName,
      bio: content.bio,
      avatarUrl: isRadio ? null : (content.avatarUrl ?? null),
    },
    nowPlaying:
      airing && !SILENT_REPLAY_SLUGS.has(slug)
        ? {
            soundId: isRadio ? 'mock-rp-1' : null,
            title: isRadio ? 'Aurora Drift' : content.nowPlayingTitle,
            artistName: isRadio ? 'Northern Lights' : content.displayName,
            artistUsername: isRadio ? 'northern-lights' : slug,
            artworkUrl: isRadio ? null : (content.trackArtwork?.[0] ?? null),
          }
        : null,
    followerCount: content.followerCount,
  };
}

/** Member-relay snapshot (GET /api/v1/radio) — distinct from the always-on station. */
function buildMockRadio(): RadioNowPlaying {
  return {
    live: true,
    channel: {
      slug: 'northern-lights',
      displayName: 'Northern Lights',
      hlsUrl: DEMO_HLS,
      title: 'Aurora session',
      artworkUrl: null,
    },
  };
}

export function mockRadioRecentlyPlayed(): RadioRecentlyPlayedItem[] {
  const now = Date.now();
  return [
    {
      id: 'mock-rp-1',
      soundId: 'mock-rp-1',
      title: 'Aurora Drift',
      artistName: 'Northern Lights',
      artistUsername: 'northern-lights',
      artworkUrl: null,
      playedAt: new Date(now - 3 * 60_000).toISOString(),
      audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
    },
    {
      id: 'mock-rp-2',
      soundId: 'mock-rp-2',
      title: 'Route 550',
      artistName: 'Midnight Cartography',
      artistUsername: 'midnight-cartography',
      artworkUrl: null,
      playedAt: new Date(now - 18 * 60_000).toISOString(),
      audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
    },
    {
      id: 'mock-rp-3',
      soundId: 'mock-rp-3',
      title: 'Boathouse Session — Set 1',
      artistName: 'Saimaa Sessions',
      artistUsername: 'saimaa-sessions',
      artworkUrl: null,
      playedAt: new Date(now - 42 * 60_000).toISOString(),
      audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3',
    },
    {
      id: 'mock-rp-4',
      soundId: 'mock-rp-4',
      title: 'Echo Chamber Cypher',
      artistName: 'Kaiku Collective',
      artistUsername: 'kaiku-collective',
      artworkUrl: null,
      playedAt: new Date(now - 71 * 60_000).toISOString(),
      audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
    },
    {
      id: 'mock-rp-5',
      soundId: 'mock-rp-5',
      title: 'CC0 Selects Cut',
      artistName: 'Tahti Selects',
      artistUsername: null,
      artworkUrl: null,
      playedAt: new Date(now - 96 * 60_000).toISOString(),
      audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
    },
  ];
}

/** Offline capture fixtures for gated public track pages (`/t/$id`). */
export const MOCK_GATED_SUBSCRIBERS_TRACK_ID = 'northern-lights-archive-6';
export const MOCK_GATED_PURCHASE_TRACK_ID = 'northern-lights-archive-7';
export const MOCK_GATED_PURCHASE_TIER_ID = 'mock-tier-northern-lights-unlock';

const GENRE_TAGS: Record<string, string> = {
  ambient: 'ambient',
  live: 'live',
  electronic: 'electronic',
  downtempo: 'downtempo',
  'trip-hop': 'downtempo',
  noise: 'noise',
  experimental: 'experimental',
  jazz: 'jazz',
  improv: 'jazz',
  'hip-hop': 'hip-hop',
  beats: 'hip-hop',
  synthwave: 'synthwave',
  retro: 'synthwave',
  folk: 'folk',
  acoustic: 'folk',
};

/** Mock slug shaped like the Yaniho channel: a long catalog of DJ sets,
 * every READY set with stored peaks except one still waiting for the
 * peaks backfill, so mock mode shows both waveform states. */
export const MOCK_PEAKS_CATALOG_SLUG = 'yaniho';
export const MOCK_PEAKS_GAP_TRACK_ID = `${MOCK_PEAKS_CATALOG_SLUG}-archive-9`;
const MOCK_PEAKS_CATALOG_SIZE = 12;

function buildMockPeaksCatalog(): ChannelSoundItem[] {
  const slug = MOCK_PEAKS_CATALOG_SLUG;
  return Array.from({ length: MOCK_PEAKS_CATALOG_SIZE }, (_, i) => {
    const id = `${slug}-archive-${i + 1}`;
    return {
      id,
      title: `Moody Electronica vol. ${40 - i}`,
      artistName: 'Yaniho',
      durationSec: 2763 + i * 97,
      bannerUrl: null,
      audioUrl: DEMO_MP3,
      genre: 'progressive-house',
      createdAt: new Date(Date.UTC(2026, 9, 30 - i * 2, 20)).toISOString(),
      peaks: id === MOCK_PEAKS_GAP_TRACK_ID ? null : mockPeaks(id, 600),
      likeCount: (i * 5 + 3) % 17,
      playCount: 240 - i * 13,
      downloadCount: (i * 7 + 2) % 11,
      downloadsEnabled: true,
    };
  });
}

function buildMockSoundItems(slug: string): ChannelSoundItem[] {
  if (slug === MOCK_PEAKS_CATALOG_SLUG) {
    return buildMockPeaksCatalog();
  }
  const channel = mockChannel(slug);
  const content = stationContent(slug);
  const artist = channel.user.displayName;
  const primaryGenre = GENRE_TAGS[content.genres[0] ?? ''] ?? 'electronic';
  const durations = [372, 541, 120, 298, 615];
  const dates = [
    '2026-07-01T20:00:00.000Z',
    '2026-06-12T18:30:00.000Z',
    '2026-05-01T12:00:00.000Z',
    '2026-04-18T21:00:00.000Z',
    '2026-03-22T19:15:00.000Z',
  ];
  const items: ChannelSoundItem[] = content.trackTitles.map((title, i) => ({
    id: `${slug}-archive-${i + 1}`,
    title,
    artistName: artist,
    durationSec: durations[i % durations.length],
    bannerUrl:
      content.trackArtwork?.[i] ??
      '/mock/northern-lights/cover-first-light.svg',
    audioUrl: i === durations.length - 1 && i % 2 === 0 ? DEMO_HLS : DEMO_MP3,
    genre: primaryGenre,
    createdAt: dates[i % dates.length],
    peaks: mockPeaks(`${slug}-archive-${i + 1}`),
    likeCount: (i * 3 + 2) % 7,
    playCount: 64 - i * 7 > 3 ? 64 - i * 7 : 3,
    downloadCount: (i * 5 + 4) % 13,
    downloadsEnabled: i % 3 !== 2,
    ...(i === 0 ? { pinnedAt: '2026-07-15T12:00:00.000Z' } : {}),
  }));
  if (slug === 'northern-lights') {
    items.push(
      {
        id: MOCK_GATED_SUBSCRIBERS_TRACK_ID,
        title: 'Fan subscribers only (demo gate)',
        artistName: artist,
        durationSec: 245,
        bannerUrl: '/mock/northern-lights/cover-first-light.svg',
        audioUrl: DEMO_MP3,
        genre: primaryGenre,
        createdAt: '2026-02-01T18:00:00.000Z',
      },
      {
        id: MOCK_GATED_PURCHASE_TRACK_ID,
        title: 'Buy to listen (demo gate)',
        artistName: artist,
        durationSec: 198,
        bannerUrl: '/mock/northern-lights/cover-first-light.svg',
        audioUrl: DEMO_MP3,
        genre: primaryGenre,
        createdAt: '2026-02-02T18:00:00.000Z',
      },
    );
  }
  return items;
}

/** Stand-in for the real M27 ingest-time waveform decode — a smooth,
 * deterministic envelope keyed by id so mock track pages still exercise the
 * "peaks came from the API" code path distinctly from the client-only
 * fallback bars WaveformSeekbar draws when `peaks` is null. */
const MOCK_PROFILE_GENRES = ['Progressive House', 'Techno', 'Ambient'];

function mockPeaks(id: string, buckets = 100): number[] {
  let seed = 0;
  for (let i = 0; i < id.length; i++) {
    seed = (seed * 31 + id.charCodeAt(i)) % 1000;
  }
  return Array.from({ length: buckets }, (_, i) => {
    const t = i / (buckets - 1);
    const envelope = Math.sin(Math.PI * t) ** 0.6;
    const wobble = Math.sin(t * 40 + seed) * 0.15;
    return Math.round(Math.max(0, Math.min(255, (envelope + wobble) * 220)));
  });
}

const MOCK_SET_TRACKLIST = [
  {
    id: 'cue-1',
    title: 'Head In The Clouds (Original Mix)',
    artist: 'Ben Buitendijk',
    startSec: 0,
  },
  {
    id: 'cue-2',
    title: 'Inner Place',
    artist: 'Gigi Masin',
    startSec: 412,
  },
  {
    id: 'cue-3',
    title: 'Replay',
    artist: 'Rhythm & Sound',
    startSec: 890,
  },
  {
    id: 'cue-4',
    title: 'Afterhours',
    artist: 'Uncle Yaniho',
    startSec: 1480,
  },
];

function buildMockTrackComments(id: string): TrackComment[] {
  if (!id.endsWith('-archive-1')) {
    return [];
  }
  return [
    {
      id: `${id}-c1`,
      body: '[11:01] That filter sweep',
      authorUsername: 'listener',
      authorDisplayName: 'Listener',
      authorAvatarUrl: null,
      createdAt: '2026-01-14T21:01:00.000Z',
    },
    {
      id: `${id}-c1b`,
      body: 'Great set overall',
      authorUsername: 'listener',
      authorDisplayName: 'Listener',
      authorAvatarUrl: null,
      createdAt: '2026-01-14T21:05:00.000Z',
    },
    {
      id: `${id}-c2`,
      body: 'Thanks for joining!',
      authorUsername: 'yaniho',
      authorDisplayName: 'Yaniho',
      authorAvatarUrl: null,
      createdAt: '2026-01-14T21:12:00.000Z',
    },
  ];
}

/** GET /api/tracks/:id mock — reconstructs the item from its channel's
 * archive list, since mock ids encode the owning slug (`${slug}-archive-N`). */
function buildMockTrackDetail(id: string): PublicTrackDetail | null {
  const slug = id.replace(/-archive-\d+$/, '');
  if (!slug || slug === id) {
    return null;
  }
  const item = mockSoundItems(slug).find((i) => i.id === id);
  if (!item) {
    return null;
  }
  const channel = mockChannel(slug);
  const isSet = id.endsWith('-archive-1');
  // EMBED_ONLY demo rows: Tahti stores just the reference, so the
  // provider's own widget supplies the audio on the public track page.
  const isSpotifyEmbed = id.endsWith('-archive-4');
  const isBandcampEmbed = id.endsWith('-archive-5');
  const accessExtras =
    id === MOCK_GATED_SUBSCRIBERS_TRACK_ID
      ? { accessMode: 'SUBSCRIBERS_ONLY' as const }
      : id === MOCK_GATED_PURCHASE_TRACK_ID
        ? {
            accessMode: 'PURCHASE' as const,
            purchaseTierId: MOCK_GATED_PURCHASE_TIER_ID,
            purchaseTierName: 'Single unlock (demo)',
            purchaseTierPriceCents: 300,
            purchaseTierPriceOptional: false,
          }
        : {};
  const stems =
    mockProfile(slug)
      .releases.flatMap((release) => release.tracks ?? [])
      .find((track) => track.soundId === id)?.stems ?? [];
  return {
    id: item.id,
    title: item.title,
    stems,
    artistName: item.artistName ?? channel.user.displayName,
    channelSlug: slug,
    channel: {
      username: slug,
      displayName: channel.user.displayName,
      avatarUrl: channel.user.avatarUrl,
      bio: channel.user.bio,
    },
    durationSec: isSet ? 5249 : (item.durationSec ?? null),
    audioUrl:
      isSpotifyEmbed || isBandcampEmbed ? null : (item.audioUrl ?? null),
    embedProvider: isSpotifyEmbed
      ? 'SPOTIFY'
      : isBandcampEmbed
        ? 'BANDCAMP'
        : null,
    embedUri: isSpotifyEmbed
      ? '4cOdK2wGLETKBW3PvgPWqT'
      : isBandcampEmbed
        ? 'track=2263268826'
        : null,
    bannerUrl: item.bannerUrl ?? null,
    // No raster (jpg/png/webp) mock assets exist to demo a real per-track
    // backdrop image/slideshow — mock tracks always fall back to the
    // cover-art gradient, same as any real track that hasn't set one.
    backgroundUrl: null,
    slideshowUrls: [],
    galleryMode: 'NONE',
    genre: item.genre ?? null,
    subGenres: [],
    contentType: isSet ? 'DJ_SET' : 'TRACK',
    mixVersion: null,
    description: isSet ? 'Thanks for joining!\n\nTraxx:' : null,
    commentary: null,
    tracklist: isSet ? MOCK_SET_TRACKLIST : null,
    license: 'ALL_RIGHTS_RESERVED',
    releasedAt: item.createdAt ?? new Date(0).toISOString(),
    effectiveBpm: null,
    effectiveKey: null,
    peaks: item.peaks === null ? null : mockPeaks(item.id, isSet ? 220 : 100),
    commentCount: isSet ? 3 : 0,
    downloadCount: isSet ? 13 : 0,
    likeCount: isSet ? 9 : 2,
    playCount: isSet ? 214 : 31,
    ...accessExtras,
  };
}

const MOCK_ARTIST_AVATARS: Record<string, string> = {
  'northern-lights': '/mock/northern-lights/cover-first-light.svg',
  'dj-moonlight': '/mock/dj-moonlight/avatar.svg',
  'midnight-cartography': '/artwork-presets/artwork-03.webp',
  demo: '/artwork-presets/artwork-08.webp',
  selects: '/artwork-presets/artwork-15.webp',
};

function soundItemToDiscoverTrack(
  item: ChannelSoundItem,
  channelSlug: string,
  extra?: { listens?: number },
): DiscoverTrackItem {
  return {
    id: `sound:${item.id}`,
    title: item.title,
    artist: item.artistName ?? channelSlug,
    artistUsername: channelSlug,
    artistAvatarUrl: MOCK_ARTIST_AVATARS[channelSlug] ?? null,
    channelSlug,
    coverUrl: item.bannerUrl,
    durationSec: item.durationSec,
    audioUrl: item.audioUrl,
    genre: item.genre,
    listens: extra?.listens,
  };
}

/** Every mock archive item across the two demo channels, for building the
 * Discover widgets' fixtures without a live tahti-org connection. */
function discoverTrackPool(): DiscoverTrackItem[] {
  const slugs = ['northern-lights', 'demo'];
  return slugs.flatMap((slug) =>
    mockSoundItems(slug).map((item) => soundItemToDiscoverTrack(item, slug)),
  );
}

function buildMockTopTracks(sort: 'asc' | 'desc'): DiscoverTrackItem[] {
  const pool = discoverTrackPool().map((track, i) => ({
    ...track,
    listens: 340 - i * 37,
  }));
  pool.sort((a, b) =>
    sort === 'asc' ? a.listens! - b.listens! : b.listens! - a.listens!,
  );
  return pool;
}

function buildMockLatestTracks(): DiscoverTrackItem[] {
  const slugs = ['northern-lights', 'dj-moonlight'];
  return slugs
    .flatMap((slug) =>
      mockSoundItems(slug).map((item) => ({
        item,
        slug,
        createdAt: item.createdAt ?? '',
      })),
    )
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .map(({ item, slug }) => ({
      ...soundItemToDiscoverTrack(item, slug),
      contentType: item.id.endsWith('-archive-1') ? 'DJ_SET' : 'TRACK',
    }));
}

export function mockNewToYou(): {
  preferenceGenres: string[];
  items: DiscoverTrackItem[];
} {
  return {
    preferenceGenres: ['Ambient', 'Techno'],
    items: discoverTrackPool().slice(2, 6),
  };
}

function buildMockProfile(username: string): PublicProfile {
  const channel = mockChannel(username);
  const content = stationContent(username);
  const archive = mockSoundItems(username);
  const releaseSlugFor = (i: number) => `${username}-release-${i + 1}`;
  const favoritesSlug = mockFavoritesSlug(username);

  const releases = content.releases.map((rel, i) => {
    const id = `${username}-rel-${i + 1}`;
    return {
      id,
      title: rel.title,
      type: rel.type,
      artworkUrl: content.releaseArtwork?.[i] ?? null,
      smartLinkSlug: releaseSlugFor(i),
      releaseDate: [
        '2026-04-01T00:00:00.000Z',
        '2026-01-15T00:00:00.000Z',
        '2025-10-03T00:00:00.000Z',
      ][i % 3],
      genre: GENRE_TAGS[content.genres[0] ?? ''] ?? content.genres[0] ?? null,
      description: rel.description,
      tracks: archive.slice(i * 2, i * 2 + 2).map((a, j) => {
        const position = j + 1;
        const trackId = `${id}-track-${position}`;
        return {
          id: trackId,
          position,
          title: a.title,
          durationSec: a.durationSec,
          soundId: a.id,
          playUrl: a.audioUrl,
          stems: mockReleaseTrackStems(id, trackId).map((stem) => ({
            id: stem.id,
            role: stem.role,
            durationSec: stem.durationSec,
            audioUrl: stem.audioUrl,
            playUrl: stem.audioUrl,
          })),
        };
      }),
    };
  });

  return {
    artist: {
      username: channel.user.username,
      displayName: channel.user.displayName,
      bio: channel.user.bio,
      fullBio: null,
      avatarUrl: channel.user.avatarUrl,
      tipJarUrl: null,
      tier: 'FREE',
      pronouns: content.pronouns ?? null,
      countryCode: 'FI',
      followerCount: content.followerCount,
      followingCount: 0,
      freeSubscriptionsEnabled: getMockFreeSubscriptionsEnabled(
        channel.user.username,
      ),
      socialLinks: {
        website: 'https://tahti.live',
        soundcloud: 'https://soundcloud.com/demo-artist',
        spotify: 'https://open.spotify.com/artist/demo',
        showConnections: 'true',
      },
    },
    channel: { slug: channel.slug, state: channel.state, artistKind: 'SINGLE' },
    releases,
    tracks: archive.map((a, i) => ({
      id: a.id,
      title: a.title,
      artistName: a.artistName,
      durationSec: a.durationSec,
      bannerUrl: a.bannerUrl,
      playUrl: a.audioUrl,
      releaseSlug: releaseSlugFor(
        Math.floor(i / 2) % Math.max(releases.length, 1),
      ),
      createdAt: a.createdAt,
      pinned: Boolean(a.pinnedAt),
      pinnedAt: a.pinnedAt ?? null,
      peaks: mockPeaks(a.id),
      genre: MOCK_PROFILE_GENRES[i % MOCK_PROFILE_GENRES.length],
      playCount: 57 - i * 9,
      likeCount: 3 - (i % 3),
      downloadCount: 15 - i * 4 > 0 ? 15 - i * 4 : 0,
      downloadsEnabled: i % 3 !== 2,
    })),
    fanTiers: [
      {
        id: 'tier-1',
        name: 'Supporter',
        amountCents: 500,
        description: 'Keeps the stream running.',
        perks: ['FAN_CHAT'],
      },
      {
        id: 'tier-2',
        name: 'Patron',
        amountCents: 1500,
        description: null,
        perks: ['FAN_CHAT', 'FAN_NEWSLETTER', 'Monthly thank-you mix'],
      },
    ],
    collections: [
      {
        slug: favoritesSlug,
        name: 'Favorites vault',
        type: 'PLAYLIST',
        style: 'LIST',
        description: `Hand-picked highlights from ${content.displayName}'s archive.`,
        coverUrl: null,
        isFeatured: true,
        itemCount: 2,
        url: `/u/${username}/c/${favoritesSlug}`,
        rssUrl: `/api/v1/collections/${favoritesSlug}/rss.xml`,
      },
    ],
    links: {
      channel: `/c/${channel.slug}`,
      subscribe: `/u/${username}/subscribe`,
      feeds: { sound: `/api/v1/u/${username}/rss.xml` },
      presskit: `/api/v1/u/${username}/press-kit.zip`,
    },
    backgroundMusicUrl: null,
    linkPage: {
      playMode: 'inline',
      links: [
        {
          key: 'website',
          label: 'Website',
          url: 'https://tahti.live',
          source: 'profile',
        },
        {
          key: 'soundcloud',
          label: 'SoundCloud',
          url: 'https://soundcloud.com/demo-artist',
          source: 'profile',
        },
        {
          key: 'spotify',
          label: 'Spotify',
          url: 'https://open.spotify.com/artist/demo',
          source: 'profile',
        },
      ],
      sounds: archive.slice(0, 5).map((a) => ({
        id: a.id,
        title: a.title,
        coverUrl: a.bannerUrl ?? null,
        durationSec: a.durationSec ?? null,
        playUrl: a.audioUrl ?? null,
        badge: null,
      })),
      sets: [
        {
          id: favoritesSlug,
          slug: favoritesSlug,
          name: 'Favorites vault',
          coverUrl: null,
          itemCount: 2,
          url: `/u/${username}/c/${favoritesSlug}`,
        },
      ],
      siteUrl: `https://${username}.tahti.live`,
      linkPageUrl: `https://tahti.live/u/${username}`,
    },
  };
}

/** Collection slugs are global in the API, so each mock artist's vault
 * gets its own; Northern Lights keeps the bare one the fixtures use. */
function mockFavoritesSlug(username: string): string {
  return username === 'northern-lights'
    ? 'favorites-vault'
    : `${username}-favorites-vault`;
}

function buildMockCollection(
  slug: string,
  username = slug.match(/^(.+)-favorites-vault$/)?.[1] ?? 'northern-lights',
): PublicCollection {
  if (slug === 'empty-vault' || slug.endsWith('-empty-vault')) {
    const owner = slug.endsWith('-empty-vault')
      ? slug.slice(0, -'-empty-vault'.length)
      : username;
    return {
      slug,
      name: 'Empty vault',
      description: 'A playlist with no tracks yet.',
      coverUrl: null,
      isPublic: true,
      collaborative: false,
      user: {
        username: owner,
        displayName: mockChannel(owner).user.displayName,
      },
      items: [],
      links: {
        page: `https://tahti.live/u/${owner}/c/${slug}`,
        rss: `/api/v1/collections/${slug}/rss.xml`,
      },
    };
  }
  const archive = mockSoundItems(username);
  return {
    slug,
    name: slug.endsWith('favorites-vault') ? 'Favorites vault' : slug,
    description: 'Mock public collection for the Nuclear × Tahti POC.',
    coverUrl: null,
    isPublic: true,
    collaborative: slug.endsWith('-open-crate'),
    user: {
      username,
      displayName: mockChannel(username).user.displayName,
    },
    items: [
      ...archive.slice(0, 2).map((a, i) => ({
        id: `col-item-${a.id}`,
        position: i,
        sound: {
          id: a.id,
          title: a.title,
          durationSec: a.durationSec,
          bannerUrl: a.bannerUrl,
          audioUrl: a.audioUrl,
          channel: { slug: username },
        },
        release: null,
      })),
      // Embed-only row: Tahti stores just the reference, so the provider's
      // own widget supplies the audio and cover art.
      {
        id: 'col-item-hearthis-mock',
        position: 2,
        sound: {
          id: 'archive-hearthis-mock',
          title: 'Deep Space Transmission (hearthis.at)',
          durationSec: 2280,
          bannerUrl: null,
          audioUrl: null,
          channel: { slug: username },
          embedProvider: 'HEARTHIS' as const,
          embedUri: '1234567',
        },
        release: null,
      },
    ],
    links: {
      page: `https://tahti.live/u/${username}/c/${slug}`,
      rss: `/api/v1/collections/${slug}/rss.xml`,
    },
  };
}

function buildMockSmartLink(smartLinkSlug: string): SmartLinkView {
  const studioSlugMatch =
    smartLinkSlug === 'after-hours'
      ? { releaseId: 'rel-mock-1', trackIds: ['t1', 't2'] as const }
      : smartLinkSlug === 'neon-tide'
        ? { releaseId: 'rel-mock-2', trackIds: ['t3'] as const }
        : smartLinkSlug === 'studio-sessions-vol-1'
          ? { releaseId: 'rel-mock-3', trackIds: ['t4'] as const }
          : null;
  const username =
    smartLinkSlug.match(/^(.*)-release-\d+$/)?.[1] ??
    (studioSlugMatch ? 'demo' : 'northern-lights');
  const profile = mockProfile(username);
  const matched = profile.releases.find(
    (r) => r.smartLinkSlug === smartLinkSlug,
  );
  const release = matched ?? {
    ...profile.releases[0]!,
    id: studioSlugMatch?.releaseId ?? profile.releases[0]!.id,
    title: smartLinkSlug
      .split('-')
      .filter(Boolean)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' '),
  };
  return {
    release: {
      id: release.id,
      title: release.title,
      type: release.type,
      artworkUrl: release.artworkUrl,
      releaseDate: release.releaseDate,
      genre: release.genre,
      description: release.description,
      smartLinkSlug,
      tracks: (release.tracks ?? []).map((t, index) => {
        const trackId =
          studioSlugMatch?.trackIds[index] ??
          `${release.id}-track-${t.position}`;
        const stemReleaseId = studioSlugMatch?.releaseId ?? release.id;
        const stems = mockReleaseTrackStems(stemReleaseId, trackId).map(
          (stem) => ({
            id: stem.id,
            role: stem.role,
            durationSec: stem.durationSec,
            audioUrl: stem.audioUrl,
            playUrl: stem.audioUrl,
          }),
        );
        return {
          id: trackId,
          soundId: t.soundId ?? null,
          title: t.title,
          position: t.position,
          durationSec: t.durationSec ?? null,
          isrc: null,
          audioUrl: t.playUrl ?? null,
          gate: null,
          stems,
        };
      }),
    },
    artist: {
      username: profile.artist.username,
      displayName: profile.artist.displayName,
      avatarUrl: profile.artist.avatarUrl,
    },
    featuredCollections: profile.collections.map((c) => ({
      slug: c.slug,
      name: c.name,
      coverUrl: c.coverUrl,
      itemCount: c.itemCount,
      url: c.url,
    })),
    profileUrl: `https://tahti.live/u/${username}`,
    releaseUrl: `https://tahti.live/u/${username}#release-${release.id}`,
    targets: {
      bandcamp: 'https://bandcamp.com',
      spotify: 'https://open.spotify.com',
    },
    embedUrl: `https://tahti.live/embed/r/${release.id}`,
  };
}

export function mockVenues(): VenueDirectoryItem[] {
  return [
    {
      id: 'venue-1',
      slug: 'kuudes-linja',
      name: 'Kuudes Linja',
      city: 'Helsinki',
      countryCode: 'FI',
      capacity: 400,
      description:
        'Club and live venue in Kallio, with gigs and club nights most weeks.',
      externalLinks: { website: 'https://tahti.live' },
      photos: [],
    },
  ];
}

function buildMockVenueProfile(slug: string): VenueProfile | null {
  const base = mockVenues().find((v) => v.slug === slug);
  if (!base) {
    return null;
  }
  return {
    ...base,
    address: 'Hämeentie 13, 00500 Helsinki',
    latitude: 60.1841,
    longitude: 24.9597,
    broadcasts: [
      {
        id: 'venue-broadcast-1',
        startAt: new Date(Date.now() + 3 * 24 * 3600_000).toISOString(),
        endAt: null,
        description: 'Mock live set booked at this venue.',
      },
    ],
  };
}

export function channelToPlayable(
  channel: PublicChannel,
): TahtiPlayable | null {
  if (!channel.hlsUrl) {
    return null;
  }
  const isRadio = channel.slug === TAHTI_RADIO_SLUG;
  return {
    id: isRadio ? `radio:${channel.slug}` : `live:${channel.slug}`,
    kind: isRadio ? 'radio' : 'live',
    title: channel.nowPlaying?.title ?? `${channel.user.displayName} LIVE`,
    artist: channel.nowPlaying?.artistName ?? channel.user.displayName,
    coverUrl:
      channel.nowPlaying?.artworkUrl ?? channel.user.avatarUrl ?? undefined,
    streamUrl: channel.hlsUrl,
    protocol: 'hls',
    channelSlug: channel.slug,
    isRealLive: Boolean(channel.signalConnected),
  };
}

export function radioToPlayable(radio: RadioNowPlaying): TahtiPlayable | null {
  const ch = radio.channel;
  if (!radio.live || !ch?.hlsUrl) {
    return null;
  }
  return {
    id: `radio:${ch.slug}`,
    kind: 'radio',
    title: ch.title ?? 'Tahti Radio',
    artist: ch.displayName ?? ch.slug,
    coverUrl: ch.artworkUrl ?? undefined,
    streamUrl: ch.hlsUrl,
    protocol: 'hls',
    channelSlug: ch.slug,
    // Only returned non-null when `radio.live` is true (a real booked
    // artist relaying right now), unlike channelToPlayable's overloaded
    // channel.state.
    isRealLive: true,
  };
}

export function soundItemToPlayable(
  item: ChannelSoundItem,
  channelSlug?: string,
): TahtiPlayable | null {
  const slug = item.channelSlug ?? channelSlug;
  if (!item.audioUrl) {
    // EMBED_ONLY items (never hosted here) have no audioUrl — the provider's
    // own widget supplies the audio; every supported provider yields a
    // playable row in the unified listen surface, played through the shared
    // player bar like any other track.
    if (item.embedProvider && item.embedUri) {
      return {
        id: `sound:${item.id}`,
        kind: 'sound',
        title: item.title,
        artist: item.artistName ?? slug ?? 'Unknown',
        coverUrl: item.bannerUrl ?? undefined,
        streamUrl: '',
        protocol: 'https',
        channelSlug: slug,
        sourceProvider: toEmbedPlaybackProvider(item.embedProvider),
        durationSec: item.durationSec,
        releaseDate: item.createdAt ?? null,
        contentType: item.contentType ?? null,
        embed: {
          provider: toEmbedPlaybackProvider(item.embedProvider),
          embedUri: item.embedUri,
        },
      };
    }
    return null;
  }
  const isHls = item.audioUrl.includes('.m3u8');
  return {
    id: `sound:${item.id}`,
    kind: 'sound',
    title: item.title,
    artist: item.artistName ?? slug ?? 'Unknown',
    coverUrl: item.bannerUrl ?? undefined,
    streamUrl: item.audioUrl,
    contentType: item.contentType ?? null,
    protocol: isHls ? 'hls' : 'https',
    channelSlug: slug,
    sourceProvider: item.sourceProvider ?? 'tahti',
    durationSec: item.durationSec,
    releaseDate: item.createdAt ?? null,
    peaks: item.peaks ?? null,
  };
}

export function mockChatAccess(): ChatAccess {
  return {
    chatEnabled: true,
    fanChatEnabled: true,
    isSupporter: false,
    canJoinFanChat: false,
    subscribersOnly: false,
    canPostInChat: true,
  };
}

function buildMockChatHistory(slug: string): ChatMessage[] {
  const now = Date.now();
  return [
    {
      id: `${slug}-m1`,
      handle: 'listener',
      text: 'Loving this set',
      ts: now - 120_000,
    },
    {
      id: `${slug}-m2`,
      handle: slug.slice(0, 12) || 'host',
      text: 'Welcome — Nuclear × Tahti chat POC',
      ts: now - 60_000,
      channelRole: 'owner',
    },
  ];
}

function buildMockFanTiers(username: string): FanTiersResponse {
  const channel = mockChannel(username);
  return {
    artist: {
      id: `artist-${username}`,
      displayName: channel.user.displayName,
      username: channel.user.username,
      bio: channel.user.bio,
      avatarUrl: channel.user.avatarUrl,
    },
    tiers: [
      {
        id: 'tier-1',
        name: 'Supporter',
        amountCents: 500,
        description: 'Name in the credits + supporter badge in chat.',
        perks: ['Supporter badge', 'Early archive drops'],
      },
      {
        id: 'tier-2',
        name: 'Patron',
        amountCents: 1500,
        description: 'Everything in Supporter plus fan chat access.',
        perks: ['Fan chat', 'Monthly note from the artist'],
      },
    ],
    paymentsReady: true,
  };
}

export function mockTransparencyYtd(): TransparencyYtd {
  return {
    year: String(new Date().getFullYear()),
    byCategory: {
      REVENUE_SUBSCRIPTION: '420000',
      REVENUE_GRANT_INBOUND: '150000',
      COST_INFRASTRUCTURE: '180000',
      COST_OPERATIONS: '90000',
      GRANT_DISBURSEMENT: '200000',
    },
    runningSurplus: '100000',
    monthsFinalized: 6,
  };
}

export function mockTransparencyGrants(
  year = new Date().getFullYear(),
): TransparencyGrantReport {
  return {
    year,
    totalCents: '200000',
    grantCount: 2,
    disbursedAt: `${year}-03-01T12:00:00.000Z`,
    grants: [
      {
        publishedAs: 'Artist grant A',
        units: 1,
        amountCents: '120000',
        state: 'PUBLISHED',
      },
      {
        publishedAs: 'Artist grant B',
        units: 1,
        amountCents: '80000',
        state: 'PUBLISHED',
      },
    ],
  };
}

export function mockTransparencyLedger(): TransparencyLedgerEntry[] {
  return [
    {
      id: '1',
      description: 'Member subscriptions',
      category: 'REVENUE_SUBSCRIPTION',
      amountCents: '40000',
      createdAt: '2026-07-01T10:00:00.000Z',
    },
    {
      id: '2',
      description: 'Hosting',
      category: 'COST_INFRASTRUCTURE',
      amountCents: '-15000',
      createdAt: '2026-07-02T10:00:00.000Z',
    },
  ];
}

export function mockTransparencyResolutions(
  year = new Date().getFullYear(),
): BoardResolution[] {
  return [
    {
      id: 'resolution-1',
      title: 'Adopt updated grant disbursement schedule',
      body: 'The board resolves to disburse artist grants quarterly instead of annually, starting the following fiscal quarter.',
      votedAt: `${year}-02-10T18:00:00.000Z`,
      outcome: 'PASSED',
      voteFor: 4,
      voteAgainst: 0,
      voteAbstain: 1,
      publishedAt: `${year}-02-11T09:00:00.000Z`,
    },
    {
      id: 'resolution-2',
      title: 'Decline overnight broadcast blackout proposal',
      body: 'The board resolves not to adopt a mandatory overnight broadcast blackout window, following member feedback against the proposal.',
      votedAt: `${year}-04-03T18:00:00.000Z`,
      outcome: 'FAILED',
      voteFor: 1,
      voteAgainst: 4,
      voteAbstain: 0,
      publishedAt: `${year}-04-04T09:00:00.000Z`,
    },
  ];
}

function buildMockAnnouncements(): Announcement[] {
  return [
    {
      id: '3',
      headline: 'Fan subscriptions now support tiers',
      summary:
        'Artists can define multiple fan subscription tiers with custom perks and pricing.',
      authorName: 'Tahti team',
      publishedAt: '2026-08-05T09:00:00.000Z',
    },
    {
      id: '2',
      headline: 'Fixed HLS stalls on channel reconnect',
      summary:
        'Live channels now recover cleanly after a network drop instead of freezing on the last frame.',
      authorName: 'Tahti team',
      publishedAt: '2026-07-22T14:30:00.000Z',
    },
    {
      id: 'governing',
      headline: 'Looking for governing members',
      summary:
        'Tahti ry needs board and association members who care about independent music infrastructure. Help steer grants, studio tools and community radio — not as a brand, as a cooperative.\n\nAsk for more info from Help → Contact support, or write the board if you already know you want in.',
      imageUrl: '/artwork-presets/artwork-12.webp',
      authorName: 'Tahti team',
      publishedAt: '2026-12-01T10:00:00.000Z',
    },
    {
      id: '1',
      headline: 'Tahti is open. Come find your next favourite.',
      summary:
        'The doors are open! Discover independent music, tune into community radio and build a collection that sounds like you.\n\nArtists, this is your stage: share your music, tell your story and bring listeners along. No ads. No tracking. Just music and the people who make it.\n\nPress play, explore a new channel and help shape what comes next.',
      imageUrl: '/artwork-presets/artwork-07.webp',
      authorName: 'Tahti team',
      publishedAt: '2026-07-01T08:00:00.000Z',
    },
  ];
}

function feedArtist(slug: string) {
  const channel = mockChannel(slug);
  return {
    username: slug,
    displayName: channel.user.displayName,
    avatarUrl: channel.user.avatarUrl,
  };
}

/** GET /api/me/feed — recent posts/tracks/releases from artists the member
 * follows. Mixes a few of the richer mock stations so it reads like a real
 * timeline instead of one repeated fixture. */
function buildMockFeed(): FeedResponse {
  const moonlight = stationContent('dj-moonlight');
  const cartography = stationContent('midnight-cartography');
  return {
    followingCount: 5,
    items: [
      {
        kind: 'release',
        id: 'feed-1',
        date: '2026-08-14T18:00:00.000Z',
        artist: feedArtist('dj-moonlight'),
        title: moonlight.releases[1].title,
        releaseType: moonlight.releases[1].type,
        artworkUrl: moonlight.releaseArtwork?.[1] ?? null,
        smartLinkSlug: 'dj-moonlight-release-2',
      },
      {
        kind: 'post',
        id: 'feed-2',
        date: '2026-08-13T09:30:00.000Z',
        artist: feedArtist('midnight-cartography'),
        title: 'Thursday show moved an hour later',
        body: 'Starting at 01:00 EEST this week — recording a special Ring Rail segment first. See you after midnight.',
      },
      {
        kind: 'track',
        id: 'feed-3',
        date: '2026-08-12T21:15:00.000Z',
        artist: feedArtist('dj-moonlight'),
        title: moonlight.trackTitles[0],
        bannerUrl: moonlight.trackArtwork?.[0] ?? null,
        channelSlug: 'dj-moonlight',
        audioUrl:
          'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
      },
      {
        kind: 'release',
        id: 'feed-4',
        date: '2026-08-10T12:00:00.000Z',
        artist: feedArtist('kaiku-collective'),
        title:
          stationContent('kaiku-collective').releases[0]?.title ??
          'New release',
        releaseType:
          stationContent('kaiku-collective').releases[0]?.type ?? 'EP',
        artworkUrl: null,
        smartLinkSlug: 'kaiku-collective-release-1',
      },
      {
        kind: 'track',
        id: 'feed-5',
        date: '2026-08-08T19:45:00.000Z',
        artist: feedArtist('midnight-cartography'),
        title: cartography.trackTitles[0],
        bannerUrl: null,
        channelSlug: 'midnight-cartography',
        audioUrl:
          'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
      },
      {
        kind: 'post',
        id: 'feed-6',
        date: '2026-08-05T15:00:00.000Z',
        artist: feedArtist('northern-lights'),
        title: null,
        body: 'Winter field recordings from the Rovaniemi session are archived now — check the catalog for the raw takes.',
      },
    ],
  };
}

/** The Replay tier of GET /api/v1/channels, built from the same channel
 * fixtures the channel page reads. */
export function mockReplayingChannels(): OnAirChannel[] {
  return [...REPLAY_SLUGS].map((slug) => {
    const channel = mockChannel(slug);
    return {
      slug,
      state: channel.state,
      fallbackEnabled: true,
      hlsUrl: channel.hlsUrl,
      nowPlaying: channel.nowPlaying
        ? {
            title: channel.nowPlaying.title,
            artistName: channel.nowPlaying.artistName,
            artworkUrl: channel.nowPlaying.artworkUrl ?? null,
          }
        : null,
      user: {
        username: channel.user.username,
        displayName: channel.user.displayName,
        avatarUrl: channel.user.avatarUrl,
      },
    };
  });
}

export function mockDirectory(): ChannelDirectoryResponse {
  return mockFixture('directory', buildMockDirectory());
}

export function mockSearch(
  q: string,
  type: 'all' | 'tracks' | 'artists' | 'collections' = 'all',
): SearchResponse {
  return mockFixture('search', buildMockSearch(q, type), q, type);
}

export function mockChannel(slug: string): PublicChannel {
  return mockFixture('channel', buildMockChannel(slug), slug);
}

export function mockRadio(): RadioNowPlaying {
  return mockFixture('radio', buildMockRadio());
}

export function mockSoundItems(slug: string): ChannelSoundItem[] {
  return mockFixture('soundItems', buildMockSoundItems(slug), slug);
}

export function mockTrackComments(id: string): TrackComment[] {
  return mockFixture('trackComments', buildMockTrackComments(id), id);
}

export function mockTrackDetail(id: string): PublicTrackDetail | null {
  return mockFixture('trackDetail', buildMockTrackDetail(id), id);
}

export function mockProfile(username: string): PublicProfile {
  const profile = buildMockProfile(username);
  const sum = (key: 'playCount' | 'likeCount' | 'downloadCount') =>
    profile.tracks.reduce((total, track) => total + (track[key] ?? 0), 0);
  const plays = sum('playCount');
  const downloads = sum('downloadCount');
  return mockFixture(
    'profile',
    {
      ...profile,
      totals: {
        plays,
        likes: sum('likeCount'),
        downloads,
      },
      metrics: {
        playsTotal: plays,
        downloads,
      },
    },
    username,
  );
}

export function mockCollection(
  slug: string,
  username = slug.match(/^(.+)-favorites-vault$/)?.[1] ?? 'northern-lights',
): PublicCollection {
  return mockFixture(
    'collection',
    buildMockCollection(slug, username),
    slug,
    username,
  );
}

export function mockSmartLink(smartLinkSlug: string): SmartLinkView {
  return mockFixture(
    'smartLink',
    buildMockSmartLink(smartLinkSlug),
    smartLinkSlug,
  );
}

export function mockVenueProfile(slug: string): VenueProfile | null {
  return mockFixture('venueProfile', buildMockVenueProfile(slug), slug);
}

export function mockChatHistory(slug: string): ChatMessage[] {
  const base = mockFixture('chatHistory', buildMockChatHistory(slug), slug);
  const extras = mockChatStoreMessages(slug);
  if (extras.length === 0) {
    return base;
  }
  return [...base, ...extras].slice(-100);
}

export function mockFanTiers(username: string): FanTiersResponse {
  return mockFixture('fanTiers', buildMockFanTiers(username), username);
}

export function mockAnnouncements(): Announcement[] {
  return mockFixture('announcements', buildMockAnnouncements());
}

export function mockFeed(): FeedResponse {
  return mockFixture('feed', buildMockFeed());
}

export function mockTopTracks(sort: 'asc' | 'desc'): DiscoverTrackItem[] {
  return mockFixture('topTracks', buildMockTopTracks(sort), sort);
}

export function mockLatestTracks(): DiscoverTrackItem[] {
  return mockFixture(
    'latestTracks',
    buildMockLatestTracks().map((track, i) => ({
      ...track,
      peaks: track.peaks ?? mockPeaks(track.id),
      likeCount: track.likeCount ?? (i * 3 + 1) % 6,
      playCount: track.playCount ?? 48 - i * 5,
      downloadCount: track.downloadCount ?? (i * 2) % 7,
    })),
  );
}
