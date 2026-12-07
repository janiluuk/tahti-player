/** One track row inside a Discover dashboard widget — a common shape the
 * three backing tahti-org endpoints (top-lists, latest-tracks, new-to-you)
 * all get mapped into. */
export type DiscoverTrackItem = {
  id: string;
  title: string;
  artist: string;
  artistUsername?: string | null;
  /** The credited artist's avatar, when they own the channel. */
  artistAvatarUrl?: string | null;
  channelSlug: string;
  coverUrl?: string | null;
  durationSec?: number | null;
  audioUrl?: string | null;
  genre?: string | null;
  /** Only present for the two top-lists-backed widgets. */
  listens?: number;
  /** Aggregate LOVE reactions from the community. */
  loves?: number;
  /** Track-row extras from /api/discover/latest-tracks. */
  peaks?: number[] | null;
  createdAt?: string;
  downloadsEnabled?: boolean;
  likeCount?: number;
  playCount?: number;
  downloadCount?: number;
  commentCount?: number;
  /** Sound content type (`TRACK`, `DJ_SET`, …) when the source carries it. */
  contentType?: string | null;
};

export type DiscoverCollection = {
  slug: string;
  name: string;
  description: string | null;
  coverUrl: string | null;
  /** Presigned 640 px copy of `coverUrl` for grids and rows. */
  coverThumbUrl?: string | null;
  itemCount: number;
  ownerUsername: string;
  ownerDisplayName: string;
};
