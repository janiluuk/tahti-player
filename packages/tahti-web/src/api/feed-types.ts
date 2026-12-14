import type { PostCategory } from './community-stories';

/** GET /api/me/feed — recent activity from artists the current user follows. */
export type FeedArtist = {
  username: string;
  displayName: string;
  avatarUrl: string | null;
};

export type FeedItem =
  | {
      kind: 'post';
      id: string;
      date: string;
      artist: FeedArtist;
      title: string | null;
      body: string;
      images?: string[];
      linkUrl?: string | null;
      linkLabel?: string | null;
      /** Sent once tahti-org ships post categories; older APIs leave it out. */
      category?: PostCategory;
    }
  | {
      kind: 'track';
      id: string;
      date: string;
      artist: FeedArtist;
      title: string;
      bannerUrl: string | null;
      channelSlug: string;
      /** Present when the track is independently playable from the feed. */
      audioUrl?: string | null;
      peaks?: number[] | null;
    }
  | {
      kind: 'release';
      id: string;
      date: string;
      artist: FeedArtist;
      title: string;
      releaseType: string;
      artworkUrl: string | null;
      /** Presigned 640 px copy of `artworkUrl` for cards. */
      artworkThumbUrl?: string | null;
      smartLinkSlug: string | null;
    }
  | {
      kind: 'repost';
      /** `<reposter id>:<sound id>`. */
      id: string;
      soundId: string;
      date: string;
      /** Who reposted it. */
      artist: FeedArtist;
      title: string;
      /** TRACK, DJ_SET, … */
      contentType: string;
      bannerUrl: string | null;
      channelSlug: string;
      /** Whose track it is. */
      trackArtist: FeedArtist;
      audioUrl?: string | null;
      peaks?: number[] | null;
    };

export type RepostFeedItem = Extract<FeedItem, { kind: 'repost' }>;

export type FeedResponse = {
  items: FeedItem[];
  followingCount: number;
};
