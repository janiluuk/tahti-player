/** GET /api/v1/search response shapes. */

export type SearchTrackResult = {
  id: string;
  title: string;
  artistName: string;
  channelSlug: string;
  durationSec: number | null;
  coverUrl: string | null;
  artistUsername?: string | null;
  /** Stream for this viewer (tahti-org#1038); null when gated or embed-only. */
  audioUrl?: string | null;
  gate?: { reason: 'SUBSCRIBERS_ONLY' | 'PURCHASE'; tierId?: string } | null;
  embedProvider?: string | null;
  embedUri?: string | null;
  /** [0..255] amplitude buckets for the row waveform. */
  peaks?: number[] | null;
};

export type SearchArtistResult = {
  username: string;
  displayName: string;
  avatarUrl: string | null;
  channelSlug: string | null;
};

export type SearchCollectionResult = {
  slug: string;
  name: string;
  coverUrl: string | null;
  /** Presigned 640 px copy of `coverUrl` for grids and rows. */
  coverThumbUrl?: string | null;
  ownerUsername: string;
  ownerDisplayName: string;
};

export type SearchResponse = {
  tracks: SearchTrackResult[];
  artists: SearchArtistResult[];
  collections: SearchCollectionResult[];
};
