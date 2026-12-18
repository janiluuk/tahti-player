import type {
  ChannelNowPlaying,
  ChannelNowPlayingNext,
} from './channel-now-playing-types';
import type { PublicChannelMetrics } from './public-channel-metrics';
import type { PublicProfileArtist } from './public-profile-artist';

export type ChannelDirectoryItem = {
  slug: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  genres: string[];
  /** Live or replaying — from `/api/v1/channels/directory`. */
  isActive?: boolean;
  /** Older alias; prefer `isActive`. */
  live?: boolean;
  /** Self-selected roles (dj/producer/band/…). */
  artistRoles?: string[];
  /** True while the channel has an active running show. */
  hasActiveShows?: boolean;
};

export function isDirectoryArtistActive(item: ChannelDirectoryItem): boolean {
  return item.isActive === true || item.live === true;
}

export type ChannelDirectoryResponse = {
  items: ChannelDirectoryItem[];
};

export type PublicChannel = {
  slug: string;
  state: 'LIVE' | 'OFFLINE' | string;
  /** ARTIST (default) or RADIO — a radio-station page hides bio/links/
   * subscribe CTA and shows programming instead. Only ever RADIO on
   * system-owned rows like tahti-radio today. */
  channelKind?: 'ARTIST' | 'RADIO';
  /** LISTENER-002: optional next scheduled broadcast, shown on the
   * programming block for RADIO channels. */
  nextBroadcastAt?: string | null;
  nextBroadcastNote?: string | null;
  hlsUrl: string | null;
  /** True only when there's a real ingest signal on the live mount right
   * now — `state === 'LIVE'` alone doesn't distinguish an actual human
   * broadcast from the always-on 24/7 fallback rotation, which also sets
   * state to LIVE. */
  signalConnected?: boolean;
  /** When false, channel chat is off — right rail chat unavailable. */
  chatEnabled?: boolean;
  visualPreset?: string | null;
  visualSettingsJson?: string | null;
  /** Channel page header banner treatment — GRADIENT/SOLID/VIDEO_LOOP. */
  headerStyle?: string | null;
  /** VIDEO_LOOP's clip — reused from the backend's Gallery & backdrop field. */
  videoBackgroundUrl?: string | null;
  galleryMode?: string | null;
  slideshowImages?: string[];
  /** One of `ChannelDesigner`'s 8 `SLIDESHOW_PRESETS` — how the slideshow
   * (2+ `slideshowImages`) transitions between slides. */
  slideshowPreset?: string | null;
  slideshowIntervalSeconds?: number;
  slideshowTransitionMs?: number;
  slideshowAutoplay?: boolean;
  /** PLAT-086: the artist lets the channel page start playing on its own.
   * Missing from an API that predates the setting. */
  autoplayEnabled?: boolean;
  colorSchemeJson?: string | null;
  colorScheme?: {
    accent?: string;
    highlight?: string;
    /** Canonical API key (ColorSchemeSchema). */
    bg?: string;
    text?: string;
    muted?: string;
    /** Legacy aliases — prefer `bg` / `text`. */
    background?: string;
    foreground?: string;
  } | null;
  /** Channel Designer brand accent id (aurora/ember/…) — drives GRADIENT
   * header wash when present on the public channel DTO. */
  brandAccentPreset?: string | null;
  /** Short line shown in a strip across the top of the channel hero. */
  topBarText?: string | null;
  /** Channel Designer page layout (JSON array); null = player default. */
  pageLayoutJson?: string | null;
  /** Artist page blocks the artist switched on/off (JSON object of block id
   * → shown); null = every block shown. */
  artistBlockVisibilityJson?: string | null;
  showSiteSidebar?: boolean;
  showSiteBottomBar?: boolean;
  showSiteHeader?: boolean;
  /** Now-playing title/artist overlay layout — see
   * content/nowPlayingOverlayPresets.ts. Defaults to 'classic' when unset. */
  nowPlayingOverlayStyle?: string | null;
  nowPlayingOverlaySettingsJson?: string | null;
  /** Outbound links shown in the channel page's Links block. */
  channelLinks?: Array<{ label: string; url: string; hidden?: boolean }> | null;
  /** Stylized headline shown in the channel page's Text overlay block.
   * Live API returns these as `textLayer*`; fetchChannel normalizes. */
  textOverlayMode?: string | null;
  textOverlayText?: string | null;
  textOverlayAlign?: string | null;
  /** Headline shown inside the player stage itself (Player design →
   * Overlay tab) — distinct from the channel page's Text overlay block. */
  playerOverlayMode?: string | null;
  playerOverlayText?: string | null;
  playerOverlayAlign?: string | null;
  /** Client/mock look extras — sibling look-extras columns + public GETs
   * expose these; localStorage remains a short-term cache/fallback. */
  usePlayerGradient?: boolean;
  playerColorSchemeJson?: string | null;
  useBackgroundGradient?: boolean;
  backgroundColorSchemeJson?: string | null;
  backgroundVisualPreset?: string | null;
  user: {
    username: string;
    displayName: string;
    bio: string | null;
    avatarUrl: string | null;
    /** Still first frame when `avatarUrl` is an animated GIF. */
    avatarPosterUrl?: string | null;
    /** False hides the header card (avatar, name, stats) on the channel page. */
    showPageHero?: boolean;
    /** False when the artist turned the channel's share button off. */
    showShareButton?: boolean;
    /** True when the artist is a Tahti ry (association) member. */
    isMember?: boolean;
  };
  nowPlaying: ChannelNowPlaying | null;
  nowPlayingNext?: ChannelNowPlayingNext | null;
  /** Tahti Radio: the named show on air, once its tracks are playing. */
  nowPlayingShow?: RadioShowOnAir | null;
  /** From GET /api/v1/u/:username/profile (with the channel fetch). */
  followerCount?: number | null;
  followingCount?: number | null;
  /** Deduplicated plays across public tracks (tahti-org #1026). */
  publicPlays?: number;
  metrics?: PublicChannelMetrics;
};

export type RadioShowOnAir = {
  id: string;
  name: string;
  description: string | null;
  coverUrl: string | null;
  endsAt: string;
};

export type RadioNowPlaying = {
  live: boolean;
  channel: null | {
    slug: string;
    displayName?: string;
    hlsUrl?: string | null;
    title?: string | null;
    artworkUrl?: string | null;
    visualPreset?: string | null;
  };
};

export type { RadioRecentlyPlayedItem } from './radio-public';

/** Public archive row from GET /api/channels/:slug/items */
export type ChannelSoundItem = {
  id: string;
  title: string;
  contentType?: string | null;
  artistName?: string | null;
  durationSec?: number | null;
  bannerUrl?: string | null;
  audioUrl?: string | null;
  genre?: string | null;
  createdAt?: string;
  commentCount?: number;
  likeCount?: number;
  playCount?: number;
  downloadCount?: number;
  /** [0..255] amplitude buckets for the row waveform. */
  peaks?: number[] | null;
  /** False = the artist turned downloads off. */
  downloadsEnabled?: boolean;
  /** Origin provider when imported (soundcloud, bandcamp, …). */
  sourceProvider?: string | null;
  /** Present when API serializes Stage pins (profile always; channel items may omit). */
  pinnedAt?: string | null;
  /** Set for items Tahti references but never hosts (EMBED_ONLY) — the API
   * already returns these (see routes/channels/items.ts), this type just
   * hadn't declared them. */
  embedProvider?:
    'HEARTHIS' | 'MIXCLOUD' | 'SPOTIFY' | 'BANDCAMP' | 'MIKSERI' | null;
  embedUri?: string | null;
  /** Owning channel when the row is a curated pick shown on another channel. */
  channelSlug?: string | null;
};

export type TrackComment = {
  id: string;
  body: string;
  authorUsername: string;
  authorDisplayName: string;
  authorAvatarUrl: string | null;
  createdAt: string;
  /** Set on a reply: the top-level comment it answers. */
  parentId?: string | null;
  /** The commenter asked the artist something. */
  isQuestion?: boolean;
};

export type { PublicProfileArtist } from './public-profile-artist';

export type PublicProfileTrack = {
  id: string;
  title: string;
  artistName?: string | null;
  durationSec?: number | null;
  bannerUrl?: string | null;
  playUrl?: string | null;
  /** Embed-only tracks have no `playUrl`; the provider widget plays them. */
  embedProvider?:
    'HEARTHIS' | 'MIXCLOUD' | 'SPOTIFY' | 'BANDCAMP' | 'MIKSERI' | null;
  embedUri?: string | null;
  releaseSlug?: string | null;
  /** Same field as ChannelSoundItem.createdAt -- carried onto the profile track
   * DTO so the catalog table can show a release date. */
  createdAt?: string;
  /** `TRACK`, `DJ_SET`, … — DJ sets are listed in their own section. */
  contentType?: string | null;
  /** Stage pin — GET /api/v1/u/:username/profile */
  pinned?: boolean;
  pinnedAt?: string | null;
  /** Optional public engagement totals returned by newer profile APIs. */
  likeCount?: number;
  commentCount?: number;
  repostCount?: number;
  playCount?: number;
  downloadCount?: number;
  genre?: string | null;
  /** [0..255] amplitude buckets for the row waveform. */
  peaks?: number[] | null;
  /** False = the artist turned downloads off. */
  downloadsEnabled?: boolean;
  accessMode?: 'FREE' | 'SUBSCRIBERS_ONLY' | 'PURCHASE';
  purchaseTierId?: string | null;
};

export type PublicProfileRelease = {
  id: string;
  title: string;
  type?: string;
  artworkUrl?: string | null;
  /** Presigned 640 px copy of `artworkUrl` for grids and cards. */
  artworkThumbUrl?: string | null;
  smartLinkSlug?: string | null;
  releaseDate?: string | null;
  genre?: string | null;
  description?: string | null;
  pinned?: boolean;
  pinnedAt?: string | null;
  tracks?: Array<{
    id?: string;
    position: number;
    title: string;
    durationSec?: number | null;
    soundId?: string | null;
    playUrl?: string | null;
    stems?: Array<{
      id: string;
      role: string;
      durationSec?: number | null;
      audioUrl?: string | null;
      playUrl?: string | null;
    }>;
  }>;
};

export type PublicProfileCollection = {
  slug: string;
  name: string;
  type: string;
  style: string;
  description: string | null;
  coverUrl: string | null;
  /** Presigned 640 px copy of `coverUrl` for grids and rows. */
  coverThumbUrl?: string | null;
  isFeatured: boolean;
  itemCount: number;
  url: string;
  rssUrl: string;
};

export type PublicProfile = import('./purchase-tiers').ProfileStore & {
  artist: PublicProfileArtist;
  channel: { slug: string; state: string; artistKind?: string } | null;
  releases: PublicProfileRelease[];
  tracks: PublicProfileTrack[];
  fanTiers: import('./fan-tiers').PublicFanTier[];
  collections: PublicProfileCollection[];
  links: {
    channel: string | null;
    subscribe: string;
    feeds: { sound: string | null };
    presskit: string;
  };
  backgroundMusicUrl?: string | null;
  totals?: {
    plays?: number;
    likes: number;
    downloads?: number;
  };
  metrics?: PublicChannelMetrics;
  /** Resolved short Link page (apex `/u/:username`). */
  linkPage?: import('./link-page').PublicLinkPage;
};

export type CollectionSound = {
  id: string;
  title: string;
  durationSec?: number | null;
  bannerUrl?: string | null;
  audioUrl?: string | null;
  channel?: { slug: string } | null;
  /** Set for items Tahti references but never hosts (EMBED_ONLY) — the
   * provider's widget supplies the audio and artwork. */
  embedProvider?:
    'HEARTHIS' | 'MIXCLOUD' | 'SPOTIFY' | 'BANDCAMP' | 'MIKSERI' | null;
  embedUri?: string | null;
  createdAt?: string;
  genre?: string | null;
  /** [0..255] amplitude buckets for the row waveform. */
  peaks?: number[] | null;
  downloadsEnabled?: boolean;
  likeCount?: number;
  playCount?: number;
  downloadCount?: number;
  commentCount?: number;
};

export type CollectionItem = {
  id?: string;
  position: number;
  /** 1-based place on the album, counting only items the viewer can see. */
  trackNumber?: number;
  sound: CollectionSound | null;
  release: {
    id: string;
    title: string;
    type?: string;
    smartLinkSlug?: string | null;
    artworkUrl?: string | null;
    description?: string | null;
  } | null;
};

export type PublicCollection = {
  slug: string;
  name: string;
  description?: string | null;
  coverUrl?: string | null;
  backdropUrl?: string | null;
  videoBackgroundUrl?: string | null;
  galleryMode?: string | null;
  slideshowImages?: string[];
  visualPreset?: string | null;
  isPublic: boolean;
  collaborative: boolean;
  user: { username: string; displayName: string };
  items: CollectionItem[];
  links: { page: string; rss: string };
};

export type VenueDirectoryItem = {
  id: string;
  slug: string;
  name: string;
  city: string | null;
  countryCode: string | null;
  capacity: number | null;
  description: string | null;
  externalLinks?: Record<string, string> | null;
  photos?: string[];
};

export type VenueUpcomingBroadcast = {
  id: string;
  startAt: string;
  endAt: string | null;
  description: string | null;
  state?: 'SCHEDULED' | 'LIVE' | 'COMPLETED' | 'CANCELED';
};

export type VenueRecording = {
  id: string;
  title: string;
  artistName: string;
  channelSlug: string;
  durationSec: number | null;
  coverUrl: string | null;
  releasedAt: string;
};

export type VenueProfile = VenueDirectoryItem & {
  address: string;
  latitude: number | null;
  longitude: number | null;
  broadcasts: VenueUpcomingBroadcast[];
  /** Absent from APIs that predate venue recordings. */
  recordings?: VenueRecording[];
};

/** Provider whose own widget plays an EMBED_ONLY track through the shared
 * player (lowercase, matching `TahtiPlayable.sourceProvider`); mirrors the
 * uppercase `EmbedProvider` in lib/embedSrc that the API surfaces carry. */
export type EmbedPlaybackProvider =
  'hearthis' | 'mixcloud' | 'spotify' | 'bandcamp' | 'mikseri';

/** Playable item in the Tahti listen client (live channel, radio, or archive URL). */
export type TahtiPlayable = {
  id: string;
  kind: 'live' | 'radio' | 'sound';
  title: string;
  artist: string;
  coverUrl?: string;
  streamUrl: string;
  protocol: 'hls' | 'https';
  embed?: {
    provider: EmbedPlaybackProvider;
    embedUri: string;
  };
  channelSlug?: string;
  /** Nuclear ProviderRef.provider — e.g. tahti, soundcloud, bandcamp, spotify. */
  sourceProvider?: string;
  durationSec?: number | null;
  /** ISO date this track/release went live — shown as a "Released" column
   * in track listings when present. */
  releaseDate?: string | null;
  /** True only for a `live`/`radio` playable that's an actual human
   * broadcast right now, not a 24/7 fallback rotation (which shares the
   * same `kind` and channel `state: 'LIVE'`). Drives the LIVE badge. */
  isRealLive?: boolean;
  /** Optional [0..255] amplitude buckets when known at play time — drives
   * the bottom player bar / Discover overlay waveform instead of synthetic
   * noise. Lost across queue rebuilds unless `currentPeaks` is also set. */
  peaks?: number[] | null;
  /** `TRACK`, `DJ_SET`, … when the source row carries it. */
  contentType?: string | null;
};

export type ChatMessage = {
  id: string;
  handle: string;
  text: string;
  ts: number;
  supporter?: boolean;
  channelRole?: 'owner' | 'moderator' | null;
  countryCode?: string | null;
  system?: boolean;
};

export type ChatAccess = {
  /** Missing on APIs older than the chat-off flag; treat as on. */
  chatEnabled?: boolean;
  artistUsername?: string;
  fanChatEnabled: boolean;
  isSupporter: boolean;
  canJoinFanChat: boolean;
  subscribersOnly: boolean;
  canPostInChat: boolean;
};

export type ChatTokenResponse = {
  token: string;
  handle: string;
  fingerprint?: string;
  supporter?: boolean;
  countryCode?: string | null;
  channelRole?: 'owner' | 'moderator' | null;
};

export type AccountRole = 'BOARD' | 'ARTIST' | 'LISTENER';

export type AuthUser = {
  id: string;
  email: string;
  username: string;
  displayName: string;
  role?: AccountRole;
  roles?: AccountRole[];
  tier?: string;
  avatarUrl?: string | null;
  isMember?: boolean;
  isBoard?: boolean;
  /** False for accounts created with Google/Facebook that never set a
   * password; missing (older API) means true. */
  hasPassword?: boolean;
  channel?: {
    slug: string;
    state: string;
    goneLiveAt?: string | null;
    customDomain?: string | null;
    customDomainVerified?: boolean;
    /** Encoder link; `reconnecting` while a dropped LIVE encoder has until
     * `reconnectDeadline` to come back. */
    ingest?: 'connected' | 'reconnecting' | 'disconnected';
    reconnectDeadline?: string | null;
  } | null;
};

export type FanTierPublic = {
  id: string;
  name: string;
  amountCents: number;
  description?: string | null;
  perks?: string[];
};

export type FanTiersResponse = {
  artist: {
    id: string;
    displayName: string;
    username: string;
    bio: string | null;
    avatarUrl: string | null;
  };
  tiers: FanTierPublic[];
  paymentsReady: boolean;
};

export type TransparencyYtd = {
  year: string;
  byCategory: Record<string, string>;
  runningSurplus: string;
  monthsFinalized: number;
};

export type TransparencyGrantReport = {
  year: number;
  totalCents: string;
  grantCount: number;
  disbursedAt: string | null;
  grants: Array<{
    publishedAs: string;
    units: number;
    amountCents: string;
    state: string;
  }>;
};

export type TransparencyLedgerEntry = {
  id: string;
  description: string;
  category: string;
  amountCents: string;
  createdAt: string;
};

export type FollowListUser = {
  username: string;
  displayName: string;
  avatarUrl: string | null;
};

export type MembershipStatus = {
  status: string;
  isMember: boolean;
  memberNumber?: number | null;
  memberSince?: string | null;
  tier?: string;
  priceCents?: number;
  emailVerified?: boolean;
  renewalDueAt?: string | null;
  hasStripeSubscription?: boolean;
  subscriptionMigrationRequired?: boolean;
};

export type FanSubscriptionRow = {
  id: string;
  tierName: string;
  amountCents: number;
  state: string;
  currentPeriodEnd?: string | null;
  canceledAt?: string | null;
  artist: { username: string; displayName: string };
};

export type PurchaseRow = {
  id: string;
  tierName: string;
  amountCents: number;
  createdAt: string;
  artist: { username: string; displayName: string };
  tracks: { id: string; title: string }[];
};

export type GovernanceMotion = {
  id: string;
  title: string;
  state: string;
  advisory?: boolean;
  openAt?: string | null;
  closeAt?: string | null;
  proposer?: string;
  totalVotes?: number;
  youVoted?: boolean;
  yourChoice?: string | null;
  commentCount?: number;
  eligibleMemberCount?: number | null;
  secondCount?: number;
  youSeconded?: boolean;
  circulatedAt?: string | null;
  tally?: { YES: number; NO: number; ABSTAIN: number };
};

export type GovernanceMotionDraft = {
  id: string;
  state: string;
};

export type GovernanceMotionDetail = GovernanceMotion & {
  description: string;
  meeting?: { id: string; title: string; scheduledAt: string | null } | null;
  agendaItem?: { id: string; position: number; title: string } | null;
};

export type PublicGovernanceMotion = {
  id: string;
  title: string;
  description: string;
  closedAt: string;
  proposer: string;
  voteFor: number;
  voteAgainst: number;
  voteAbstain: number;
};

export type GovernanceMeeting = {
  id: string;
  title: string;
  type: 'GENERAL' | 'EXTRAORDINARY_GENERAL' | 'BOARD';
  state:
    'DRAFT' | 'SCHEDULED' | 'HELD' | 'MINUTES_DRAFT' | 'APPROVED' | 'CANCELLED';
  scheduledAt: string | null;
  location: string | null;
  remoteUrl: string | null;
  noticeAt: string | null;
  agenda?: unknown;
  minutesKey: string | null;
  minutesUrl?: string | null;
  minutesApprovedAt: string | null;
  legalHoldAt?: string | null;
  legalHoldReason?: string | null;
  eligibleMemberCount: number | null;
  quorumRequired: number | null;
  attendanceCount: number;
  presentCount: number;
  quorumMet: boolean | null;
  createdAt: string;
  updatedAt: string;
};

export type GovernanceAgendaItem = {
  title: string;
  description?: string;
};

export type GovernanceAttendanceStatus = 'PRESENT' | 'ABSENT' | 'EXCUSED';

export type GovernanceAttendanceItem = {
  id: string;
  memberId: string | null;
  displayName: string;
  status: GovernanceAttendanceStatus;
  recordedAt: string;
};

export type UpsertGovernanceAttendance = {
  memberId?: string | null;
  displayName: string;
  status: GovernanceAttendanceStatus;
};

export type GovernanceMember = {
  memberNumber: number | null;
  displayName: string;
  username: string;
  memberSince: string | null;
  isBoard: boolean;
  channelSlug: string | null;
};

export type GovernanceQuarterlyReport = {
  id: string;
  year: number;
  quarter: number;
  storageKey: string;
  generatedAt: string;
  generatedByDisplayName: string;
  downloadUrl: string | null;
};

export type GovernanceDocument = {
  id: string;
  title: string;
  type:
    | 'BYLAWS'
    | 'POLICY'
    | 'MEETING_NOTICE'
    | 'MINUTES'
    | 'ANNUAL_REPORT'
    | 'FINANCIAL_STATEMENT'
    | 'AUDIT_REPORT'
    | 'OTHER';
  description: string | null;
  version: number;
  effectiveAt: string | null;
  publishedAt: string | null;
  meetingId: string | null;
  downloadUrl: string | null;
  externalUrl: string | null;
  /** The version this one replaces, and the one that replaces it. */
  supersedesId?: string | null;
  supersededById?: string | null;
  archivedAt?: string | null;
  legalHoldAt?: string | null;
  legalHoldReason?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type BoardResolution = {
  id: string;
  title: string;
  body: string;
  votedAt: string;
  outcome: string;
  voteFor: number;
  voteAgainst: number;
  voteAbstain: number;
  publishedAt?: string | null;
  createdAt?: string;
  createdByDisplayName?: string | null;
  legalHoldAt?: string | null;
  legalHoldReason?: string | null;
};

export type FeatureRequestStatus =
  'OPEN' | 'PLANNED' | 'IN_PROGRESS' | 'DONE' | 'DECLINED' | 'DUPLICATE';

/** Member-suggested feature board — GET/POST /api/v1/governance/feature-requests. */
export type FeatureRequest = {
  id: string;
  title: string;
  description: string;
  status: FeatureRequestStatus;
  proposer: string;
  voteCount: number;
  youVoted: boolean;
  commentCount: number;
  reviewNote?: string | null;
  reviewedAt?: string | null;
  mergedIntoId?: string | null;
  mergedIntoTitle?: string | null;
  createdAt: string;
};

/** GET /api/v1/news — public homepage news feed, published from the admin
 * News panel (`/admin/news`), most recent first. */
export type Announcement = {
  id: string;
  headline: string;
  summary: string;
  imageUrl?: string | null;
  linkUrl?: string | null;
  linkLabel?: string | null;
  authorName: string;
  sourceKey?: string | null;
  publishedAt: string;
};

export * from './discover-types';
export * from './channel-now-playing-types';
export * from './embed-types';
export * from './status-types';
export * from './smart-link-types';
export * from './jam-types';
export * from './track-detail-types';
export * from './search-types';
export * from './feed-types';
