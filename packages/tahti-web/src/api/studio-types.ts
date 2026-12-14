/** Artist studio / catalog / editor types (mirrors Tahti /api/me/*). */

import type { SerializedAutomation } from '@tahti-player/audio-editor';

import type { CollectionItemContribution } from './collection-contribution';

export type StudioChannel = {
  slug: string;
  state: string;
  goneLiveAt?: string | null;
  customDomain?: string | null;
  customDomainVerified?: boolean;
};

export type StudioSound = {
  id: string;
  title: string;
  status: string;
  /** Why processing failed, in plain words. Absent from APIs that predate it. */
  processingError?: string | null;
  /** Copyright check: CHECKING keeps a new track unreleased, HELD means it
   * matched a recording that is already out. */
  rightsState?: 'UNCHECKED' | 'CHECKING' | 'CLEAR' | 'HELD' | 'CLEARED';
  durationSec?: number | null;
  sourceFormat?: string | null;
  sourceBitrateKbps?: number | null;
  sourceSampleRateHz?: number | null;
  sourceBitDepth?: number | null;
  sourceChannels?: number | null;
  description?: string | null;
  artistName?: string | null;
  genre?: string | null;
  subGenres?: string[];
  /** Free-form artist labels (mood, series...), case kept as typed. */
  tags?: string[];
  /** Structured "recorded at" venue; `venue` is its summary. */
  venueId?: string | null;
  venue?: {
    id: string;
    slug: string;
    name: string;
    city: string | null;
    countryCode: string | null;
  } | null;
  /** Role-based credits when this track differs from the channel's
   * Members/Credits roster — same role vocabulary as release credits. */
  credits?: ReleaseCredit[] | null;
  contentType?: string | null;
  license?: string | null;
  isPublic?: boolean;
  isFallback?: boolean;
  selectsOptIn?: boolean;
  topListsEligible?: boolean;
  commentsEnabled?: boolean;
  /** Absent from APIs older than tahti-org#659, so callers must not assume a default. */
  downloadsEnabled?: boolean;
  followToDownload?: boolean;
  repostToDownload?: boolean;
  /** Mock-only; the API stores just `isPublic`. */
  visibility?: 'PUBLIC' | 'UNLISTED' | 'PRIVATE' | 'STASH';
  /** Playback gate — set via `setSoundAccess`, not part
   * of the general `patchStudioSound` body. */
  accessMode?: 'FREE' | 'SUBSCRIBERS_ONLY' | 'PURCHASE';
  purchaseTierId?: string | null;
  releasedAt?: string | null;
  pinnedAt?: string | null;
  /** Manually entered values; `effectiveBpm`/`effectiveKey` resolve these
   * against the detected ones when `useDetectedBpmKey` is on. */
  bpm?: number | null;
  musicalKey?: string | null;
  bpmDetected?: number | null;
  keyDetected?: string | null;
  useDetectedBpmKey?: boolean;
  mixVersion?: string | null;
  isAiGenerated?: boolean;
  effectiveBpm?: number | null;
  effectiveKey?: string | null;
  createdAt?: string;
  updatedAt?: string;
  /** Public totals from GET /api/me/sound (tahti-org #1014). */
  likeCount?: number;
  playCount?: number;
  downloadCount?: number;
  commentCount?: number;
  bannerUrl?: string | null;
  /** Wide backdrop image — real Prisma/API field name is `backgroundUrl`
   * (ChannelSoundItem.backgroundUrl); named to match here on purpose so the
   * request/response bodies round-trip without a translation layer. */
  backgroundUrl?: string | null;
  /** Set for EMBED_ONLY items imported by reference (hearthis.at, Mixcloud,
   * Spotify, Bandcamp) — Tahti holds no audio file, so playback only works
   * through the provider's own widget, not the normal editor-source stream. */
  embedProvider?:
    'HEARTHIS' | 'MIXCLOUD' | 'SPOTIFY' | 'BANDCAMP' | 'MIKSERI' | null;
  embedUri?: string | null;
  /** Original provider page URL when the import stored one. */
  embedSourceUrl?: string | null;
  /** Copy pushed to the artist's own hearthis.at account, if any. */
  hearthisExportStatus?:
    'pending' | 'submitted' | 'delivered' | 'failed' | null;
  /** [0..255] amplitude buckets for the real waveform — null/absent when not yet decoded. */
  peaks?: number[] | null;
  tracklist?: TracklistEntry[] | null;
};

export type TracklistEntry = {
  id: string;
  title: string;
  artist?: string | null;
  /** Tahti member handle; saving this creates a tracklist mention. */
  artistUsername?: string | null;
  startSec?: number | null;
};

export type StudioSoundPatch = {
  title?: string;
  description?: string;
  artistName?: string | null;
  genre?: string | null;
  subGenres?: string[];
  tags?: string[];
  credits?: ReleaseCredit[] | null;
  venueId?: string | null;
  contentType?: string;
  license?: string;
  isPublic?: boolean;
  isFallback?: boolean;
  selectsOptIn?: boolean;
  topListsEligible?: boolean;
  commentsEnabled?: boolean;
  downloadsEnabled?: boolean;
  followToDownload?: boolean;
  repostToDownload?: boolean;
  bpm?: number | null;
  musicalKey?: string | null;
  useDetectedBpmKey?: boolean;
  mixVersion?: string | null;
  isAiGenerated?: boolean;
  /** ISO datetime; the API rejects null, so omit it to keep the stored date. */
  releasedAt?: string;
  pinned?: boolean;
  bannerUrl?: string | null;
  backgroundUrl?: string | null;
  replaceFallbackItemId?: string;
  tracklist?: TracklistEntry[] | null;
};

export type FingerprintMatch = {
  acoustidId: string;
  score: number;
  recordingId?: string;
  title?: string;
  artist?: string;
};

export type StudioReleaseTrackStem = {
  id: string;
  role: 'vocals' | 'drums' | 'bass' | 'other' | string;
  status: string;
  durationSec?: number | null;
  audioUrl?: string | null;
  createdAt?: string;
};

export type StudioReleaseTrack = {
  id: string;
  position: number;
  title: string;
  status?: string;
  durationSec?: number | null;
  soundId?: string | null;
  sourceKey?: string | null;
  fingerprintMatch?: FingerprintMatch | null;
  credits?: TrackCredit[] | null;
  stems?: StudioReleaseTrackStem[];
};

export const TRACK_CREDIT_ROLES = [
  'vocals',
  'guitars',
  'bass',
  'drums',
  'keys',
  'synths',
  'strings',
  'brass',
  'programming',
  'writer',
  'composer',
  'producer',
  'mixing',
  'mastering',
  'engineer',
  'featuring',
] as const;

export type TrackCredit = {
  role: string;
  name: string;
  artistUsername?: string;
};

export type StudioRelease = {
  id: string;
  title: string;
  type: string;
  state: string;
  releaseDate: string;
  description?: string | null;
  artworkUrl?: string | null;
  visualPreset?: string | null;
  colorSchemeJson?: string | null;
  smartLinkSlug: string;
  smartLinkViewCount?: number;
  smartLinkTargets?: Record<string, string> | null;
  /** Absent until the API returns it; the studio hides the toggle then. */
  showPoweredByFooter?: boolean;
  tracks?: StudioReleaseTrack[];
  _count?: { tracks: number };
  upc?: string | null;
  revelatorId?: string | null;
  revelatorStatus?: string | null;
  /** Set while the release is pinned to the top of the artist's public profile. */
  pinnedAt?: string | null;
};

export type StudioReleaseList = {
  page: number;
  limit: number;
  total: number;
  releases: StudioRelease[];
};

export type StudioCollectionItem = {
  id: string;
  position: number;
  soundId?: string | null;
  releaseId?: string | null;
  sound?: {
    id: string;
    title: string;
    durationSec?: number | null;
    genre?: string | null;
    /** Set for EMBED_ONLY items — Tahti holds only the reference, so the
     * provider's widget is the only way to play them. */
    embedProvider?:
      'HEARTHIS' | 'MIXCLOUD' | 'SPOTIFY' | 'BANDCAMP' | 'MIKSERI' | null;
    embedUri?: string | null;
    artist?: { username: string; displayName: string } | null;
    /** Gated playback link from the collection route; the editor's own
     * source route only serves the owner's tracks. */
    audioUrl?: string | null;
    createdAt?: string | null;
    bannerUrl?: string | null;
    peaks?: number[] | null;
  } | null;
  audioUrl?: string | null;
  release?: {
    id: string;
    title: string;
    smartLinkSlug?: string;
    releaseDate?: string | null;
    artworkUrl?: string | null;
  } | null;
  /** Another artist's track that has since gone private. */
  unavailable?: boolean;
} & CollectionItemContribution;

export type CollectionTrackSortMode =
  'MANUAL' | 'TIME' | 'TIME_DESC' | 'NAME' | 'NAME_DESC';

export type StudioCollection = {
  id?: string;
  slug: string;
  name: string;
  description?: string | null;
  type?: string;
  style?: string;
  isPublic?: boolean;
  visibility?: 'PUBLIC' | 'UNLISTED' | 'PRIVATE';
  releaseDate?: string | null;
  genres?: string[];
  /** Public playlists only — logged-in listeners can add catalog tracks. */
  collaborative?: boolean;
  /** How the public page orders tracks; the owner GET always returns drag order. */
  trackSortMode?: CollectionTrackSortMode;
  coverUrl?: string | null;
  /** Presigned 640 px copy of `coverUrl` for grids and rows. */
  coverThumbUrl?: string | null;
  backdropUrl?: string | null;
  items?: StudioCollectionItem[];
  itemCount?: number;
  isFeatured?: boolean;
  publicProfileOrder?: number;
  createdAt?: string;
};

export type EditorProjectRow = {
  id: string;
  title: string;
  soundId?: string | null;
  updatedAt: string;
};

export type EditorProjectDetail = EditorProjectRow & {
  timeline?: EditorTimeline | null;
  sources?: Array<{ id: string; title: string; url?: string }>;
};

export type EditorTimelineClip = {
  id: string;
  sourceSoundId: string;
  startSec: number;
  sourceOffsetSec: number;
  durationSec: number;
};

export type EditorTimelineTrack = {
  id: string;
  name: string;
  color: string;
  gainDb: number;
  muted: boolean;
  solo: boolean;
  clips: EditorTimelineClip[];
};

export type EditorTimeline = {
  version: 1;
  durationSec: number;
  tracks: EditorTimelineTrack[];
  /** Multitrack automation lanes. The API stores `timeline` as free-form JSON
   * (capped at 500 kB), so this rides along without its own field. */
  automation?: SerializedAutomation;
};

export type EditCut = { start: number; end: number };

/** Addable mastering plugins in the pro editor's chain -- gain and
 * loudness normalization are always-on quick controls, not chain
 * members. */
export type ProEditorPluginId = 'eq' | 'comp' | 'limiter' | 'filter';

export type EditList = {
  version: 1;
  sourceDuration: number;
  cuts: EditCut[];
  /** Order the active plugins render/process in -- a subset of the
   * addable ProEditorPluginId set. Absent on older drafts; callers treat
   * that the same as an empty chain. */
  pluginChain?: ProEditorPluginId[];
  fades: Array<{
    type: 'in' | 'out';
    at: number;
    duration: number;
    curve?: 'tri' | 'exp';
  }>;
  gainDb: number;
  eq: {
    enabled: boolean;
    bands: Array<{ freq: number; gainDb: number; q: number }>;
  };
  comp: {
    enabled: boolean;
    thresholdDb: number;
    ratio: number;
    attackMs: number;
    releaseMs: number;
    makeupDb: number;
  };
  limiter: { enabled: boolean; ceilingDb: number; releaseMs: number };
  filter: {
    enabled: boolean;
    mode: 'highpass' | 'highshelf' | 'lowpass' | 'lowshelf';
    freq: number;
    slope: '12db' | '24db' | 'brickwall';
  };
  loudnorm: { enabled: boolean; targetLufs: number; targetTp: number };
  highPassHz: number;
  lowPassHz: number;
  /** Editor markers; saved with the draft, not rendered. Absent on older
   * drafts. */
  markers?: Array<{ at: number; label?: string }>;
};

export type EditorDraft = {
  editList: EditList;
  updatedAt: string | null;
  tracklist?: unknown;
  editorPeaks?: {
    sampleRate: number;
    durationSec: number;
    levels: number[][];
    zeroCrossingsSec?: number[];
    silenceRegionsSec?: Array<{ start: number; end: number }>;
    /** Long sources: signed URL to min/max int8 pairs per channel, every
     * 1/bucketsPerSec seconds. */
    fine?: {
      url: string;
      bucketsPerSec: number;
      channels: number;
      bucketCount: number;
    };
  } | null;
};

export type EditorSource = {
  url: string;
  durationSec: number | null;
  title: string;
  sourceKey?: string;
  sourceFileSizeBytes?: number;
};

/** GET /api/me/releases/:id/revelator — M7 DSP submission status. */
export type RevelatorReleaseStatus = {
  revelatorId: string | null;
  revelatorStatus: string | null;
  title: string;
};

/** GET /api/me/releases/:id/revelator/billing — distribution fee status. */
export type RevelatorBillingStatus = {
  paid: boolean;
  feeCents: number;
  waived: boolean;
  studioIncludedRemaining: number | null;
  distributionPaidAt: string | null;
};

export type RevelatorCheckoutResponse =
  | { checkoutUrl: string; sessionId: string }
  | { paid: true; feeCents: number; waived: boolean };

export type RevelatorSubmitAccepted = {
  releaseId: string;
  revelatorStatus: 'pending';
};

export type RevelatorRoyaltyReportRow = {
  id: string;
  releaseId: string;
  releaseTitle: string;
  periodStart: string;
  periodEnd: string;
  amountCents: number;
  currency: string;
  streams: number | null;
  syncedAt: string;
};

export const RELEASE_CREDIT_ROLES = [
  'writer',
  'composer',
  'performer',
  'producer',
  'remixer',
  'engineer',
  'label',
] as const;

export type ReleaseCreditRole = (typeof RELEASE_CREDIT_ROLES)[number];

export type ReleaseCredit = {
  role: ReleaseCreditRole;
  name: string;
  artistUsername?: string;
};

export type ReleaseChecklistItem = {
  id: string;
  label: string;
  done: boolean;
  hint?: string;
};

/** GET/PATCH /api/me/releases/:id/catalog */
export type ReleaseCatalog = {
  id: string;
  title: string;
  type: string;
  state: string;
  releaseDate: string;
  description: string | null;
  artworkUrl: string | null;
  smartLinkSlug: string;
  smartLinkTargets: Record<string, string> | null;
  upc: string | null;
  musicbrainzReleaseId: string | null;
  musicbrainzArtistId: string | null;
  discogsReleaseId: string | null;
  pLine: string | null;
  cLine: string | null;
  labelImprint: string | null;
  credits: ReleaseCredit[] | null;
  revelatorId: string | null;
  revelatorStatus: string | null;
  tracks: Array<{
    id: string;
    position: number;
    title: string;
    isrc: string | null;
    musicbrainzRecordingId?: string | null;
    durationSec: number | null;
  }>;
  checklist: ReleaseChecklistItem[];
};

export type ReleaseCatalogPatch = {
  upc?: string | null;
  musicbrainzReleaseId?: string | null;
  musicbrainzArtistId?: string | null;
  discogsReleaseId?: string | null;
  pLine?: string | null;
  cLine?: string | null;
  labelImprint?: string | null;
  credits?: ReleaseCredit[];
};

export type SpotifyArtistProfile = {
  artistId: string;
  name: string;
  imageUrl: string | null;
};

export type SpotifyProfileStatus = {
  configured: boolean;
  profile: SpotifyArtistProfile | null;
};

export function createDefaultEditList(sourceDuration: number): EditList {
  return {
    version: 1,
    sourceDuration: Math.max(sourceDuration, 0.001),
    cuts: [],
    fades: [],
    pluginChain: [],
    gainDb: 0,
    eq: {
      enabled: false,
      bands: [
        { freq: 80, gainDb: 0, q: 1 },
        { freq: 1200, gainDb: 0, q: 1 },
        { freq: 9000, gainDb: 0, q: 1 },
      ],
    },
    comp: {
      enabled: false,
      thresholdDb: -18,
      ratio: 3,
      attackMs: 25,
      releaseMs: 250,
      makeupDb: 0,
    },
    limiter: { enabled: false, ceilingDb: -1, releaseMs: 50 },
    filter: { enabled: false, mode: 'highpass', freq: 80, slope: '12db' },
    loudnorm: { enabled: false, targetLufs: -14, targetTp: -1.5 },
    highPassHz: 0,
    lowPassHz: 0,
    markers: [],
  };
}
