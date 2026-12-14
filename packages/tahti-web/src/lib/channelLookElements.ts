import type { TFunction } from '@tahti-player/i18n';

import {
  CHANNEL_PAGE_ITEM_META,
  type ChannelPageItemType,
} from './channelPageLayout';
import { channelT } from './webT';

export type ChannelLookElementId =
  | 'releases'
  | 'tracks'
  | 'latest'
  | 'feed'
  | 'news'
  | 'player'
  | 'bio'
  | 'shows'
  | 'gallery'
  | 'backdrop';

export type ArtistLookBlockId = Exclude<ChannelLookElementId, 'backdrop'>;

export type ChannelLookElement = {
  id: ChannelLookElementId;
  label: string;
  hint: string;
  layoutType: ChannelPageItemType | null;
  canDisable: boolean;
};

export function channelLookElements(
  t: TFunction<['web', 'channel']>,
): readonly ChannelLookElement[] {
  return [
    {
      id: 'releases',
      label: t('channel:channelLookElements.releases'),
      hint: t('channel:channelLookElements.fullDiscographyOnTheArtist'),
      layoutType: null,
      canDisable: true,
    },
    {
      id: 'tracks',
      label: t('channel:channelLookElements.tracks'),
      hint: CHANNEL_PAGE_ITEM_META.sound.hint,
      layoutType: 'sound',
      canDisable: true,
    },
    {
      id: 'latest',
      label: t('channel:channelLookElements.latest'),
      hint: t('channel:channelLookElements.newestReleasesHighlightedOnThe'),
      layoutType: null,
      canDisable: true,
    },
    {
      id: 'feed',
      label: t('channel:channelLookElements.feed'),
      hint: t('channel:channelLookElements.artistUpdatesAndCreditsOn'),
      layoutType: null,
      canDisable: true,
    },
    {
      id: 'news',
      label: t('channel:channelLookElements.news'),
      hint: t('channel:channelLookElements.pinnedChannelAnnouncements'),
      layoutType: null,
      canDisable: true,
    },
    {
      id: 'player',
      label: t('channel:channelLookElements.player'),
      hint: t('channel:channelLookElements.liveStageVisualizerGradientAnd'),
      layoutType: 'hero',
      canDisable: true,
    },
    {
      id: 'bio',
      label: t('channel:channelLookElements.bioWidgets'),
      hint: t('channel:channelLookElements.fullBioDiscoWidgetsAnd'),
      layoutType: null,
      canDisable: true,
    },
    {
      id: 'shows',
      label: t('channel:channelLookElements.liveShows'),
      hint: t('channel:channelLookElements.upcomingAndPastTahtiRadio'),
      layoutType: 'events',
      canDisable: true,
    },
    {
      id: 'gallery',
      label: t('channel:channelLookElements.gallery'),
      hint: t('channel:channelLookElements.pressKitImageGalleryTab'),
      layoutType: null,
      canDisable: true,
    },
    {
      id: 'backdrop',
      label: t('channel:channelLookElements.background'),
      hint: t('channel:channelLookElements.pageBannerHeaderStyleAnd'),
      layoutType: null,
      canDisable: false,
    },
  ];
}

const DEFAULT_ARTIST_LOOK_VISIBILITY: Record<ArtistLookBlockId, boolean> = {
  releases: true,
  tracks: true,
  latest: true,
  feed: true,
  news: true,
  player: true,
  bio: true,
  shows: true,
  gallery: true,
};

export function isChannelLookElementId(
  value: string | null | undefined,
): value is ChannelLookElementId {
  return channelLookElements(channelT()).some(
    (element) => element.id === value,
  );
}

export function isArtistLookBlockId(
  value: string | null | undefined,
): value is ArtistLookBlockId {
  return (
    isChannelLookElementId(value) &&
    channelLookElements(channelT()).find((element) => element.id === value)
      ?.canDisable === true
  );
}

function artistLookStorageKey(slug: string) {
  return `tahti.artistLookBlocks.${slug}`;
}

function withDefaultVisibility(
  parsed: unknown,
): Record<ArtistLookBlockId, boolean> | null {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return null;
  }
  return {
    ...DEFAULT_ARTIST_LOOK_VISIBILITY,
    ...Object.fromEntries(
      Object.entries(parsed).filter(
        ([key, value]) =>
          isArtistLookBlockId(key) && typeof value === 'boolean',
      ),
    ),
  };
}

/** This browser's copy for `slug`, or every block shown. */
export function loadArtistLookVisibility(
  slug: string,
): Record<ArtistLookBlockId, boolean> {
  if (!slug) {
    return { ...DEFAULT_ARTIST_LOOK_VISIBILITY };
  }
  try {
    const raw = localStorage.getItem(artistLookStorageKey(slug));
    return (
      (raw ? withDefaultVisibility(JSON.parse(raw)) : null) ?? {
        ...DEFAULT_ARTIST_LOOK_VISIBILITY,
      }
    );
  } catch {
    return { ...DEFAULT_ARTIST_LOOK_VISIBILITY };
  }
}

export function hasLocalArtistLookVisibility(slug: string): boolean {
  try {
    return !!slug && localStorage.getItem(artistLookStorageKey(slug)) != null;
  } catch {
    return false;
  }
}

/** The visibility a channel response carries in `artistBlockVisibilityJson`,
 * or null when it is unset or unreadable. */
export function parseArtistLookVisibility(
  json: string | null | undefined,
): Record<ArtistLookBlockId, boolean> | null {
  if (!json) {
    return null;
  }
  try {
    return withDefaultVisibility(JSON.parse(json));
  } catch {
    return null;
  }
}

/** What the artist page shows: the channel's saved choice, else this
 * browser's copy, else every block. */
export function resolveArtistLookVisibility(
  slug: string,
  serverJson: string | null | undefined,
): Record<ArtistLookBlockId, boolean> {
  return (
    parseArtistLookVisibility(serverJson) ?? loadArtistLookVisibility(slug)
  );
}

export function saveArtistLookVisibility(
  slug: string,
  visibility: Record<ArtistLookBlockId, boolean>,
): void {
  if (!slug) {
    return;
  }
  try {
    localStorage.setItem(
      artistLookStorageKey(slug),
      JSON.stringify(visibility),
    );
  } catch {
    return;
  }
}
