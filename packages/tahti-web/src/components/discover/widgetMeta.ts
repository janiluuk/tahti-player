import {
  AwardIcon,
  CalendarDaysIcon,
  ClockIcon,
  DicesIcon,
  Disc3Icon,
  FlameIcon,
  HeadphonesIcon,
  HeartIcon,
  ListMusicIcon,
  ShuffleIcon,
  SparklesIcon,
  StarIcon,
  TrendingDownIcon,
  TrendingUpIcon,
  type CompassIcon,
} from 'lucide-react';

import type { ParseKeys } from '@tahti-player/i18n';

import type { DiscoverFilters } from '../../api/discover';
import type { DiscoverTrackItem } from '../../api/types';
import {
  DJ_SET_CONTENT_TYPES,
  isDjSet,
  TRACK_CONTENT_TYPES,
} from '../../lib/contentKind';
import type { DiscoverWidgetId } from '../../stores/discoverStore';

export function pickRandomTrack(
  pool: DiscoverTrackItem[],
  excludeId: string | null,
): DiscoverTrackItem[] {
  const candidates =
    pool.length > 1 ? pool.filter((item) => item.id !== excludeId) : pool;
  const pick = candidates[Math.floor(Math.random() * candidates.length)];
  return pick ? [pick] : [];
}

export const WIDGET_LABEL_KEYS: Record<
  DiscoverWidgetId,
  ParseKeys<['web', 'discover']>
> = {
  'this-week-most-played': 'discover:discover.widgets.thisWeekMostPlayed',
  'this-week-least-played': 'discover:discover.widgets.thisWeekLeastPlayed',
  'new-to-you': 'discover:discover.widgets.newToYou',
  'latest-tracks': 'discover:discover.widgets.latestTracks',
  'latest-dj-sets': 'discover:discover.widgets.latestDjSets',
  'most-played': 'discover:discover.widgets.mostPlayed',
  loved: 'discover:discover.widgets.loved',
  'artist-of-the-week': 'discover:discover.widgets.artistOfTheWeek',
  'random-artist': 'discover:discover.widgets.randomArtist',
  'public-playlists': 'discover:discover.widgets.publicPlaylists',
  'tahti-selects': 'discover:discover.widgets.tahtiSelects',
  'latest-releases': 'discover:discover.widgets.latestReleases',
  'random-track': 'discover:discover.widgets.randomTrack',
  'upcoming-events': 'discover:discover.widgets.upcomingEvents',
};

/** What each widget shows, for the Add widget menu. */
export const WIDGET_MENU: Record<
  DiscoverWidgetId,
  { icon: typeof CompassIcon; descriptionKey: ParseKeys<['web', 'discover']> }
> = {
  'this-week-most-played': {
    icon: TrendingUpIcon,
    descriptionKey: 'discover:discover.widgetDescriptions.thisWeekMostPlayed',
  },
  'this-week-least-played': {
    icon: TrendingDownIcon,
    descriptionKey: 'discover:discover.widgetDescriptions.thisWeekLeastPlayed',
  },
  'new-to-you': {
    icon: SparklesIcon,
    descriptionKey: 'discover:discover.widgetDescriptions.newToYou',
  },
  'latest-tracks': {
    icon: ClockIcon,
    descriptionKey: 'discover:discover.widgetDescriptions.latestTracks',
  },
  'latest-dj-sets': {
    icon: HeadphonesIcon,
    descriptionKey: 'discover:discover.widgetDescriptions.latestDjSets',
  },
  'most-played': {
    icon: FlameIcon,
    descriptionKey: 'discover:discover.widgetDescriptions.mostPlayed',
  },
  loved: {
    icon: HeartIcon,
    descriptionKey: 'discover:discover.widgetDescriptions.loved',
  },
  'artist-of-the-week': {
    icon: StarIcon,
    descriptionKey: 'discover:discover.widgetDescriptions.artistOfTheWeek',
  },
  'random-artist': {
    icon: ShuffleIcon,
    descriptionKey: 'discover:discover.widgetDescriptions.randomArtist',
  },
  'public-playlists': {
    icon: ListMusicIcon,
    descriptionKey: 'discover:discover.widgetDescriptions.publicPlaylists',
  },
  'tahti-selects': {
    icon: AwardIcon,
    descriptionKey: 'discover:discover.widgetDescriptions.tahtiSelects',
  },
  'latest-releases': {
    icon: Disc3Icon,
    descriptionKey: 'discover:discover.widgetDescriptions.latestReleases',
  },
  'random-track': {
    icon: DicesIcon,
    descriptionKey: 'discover:discover.widgetDescriptions.randomTrack',
  },
  'upcoming-events': {
    icon: CalendarDaysIcon,
    descriptionKey: 'discover:discover.widgetDescriptions.upcomingEvents',
  },
};

export const TOP_LIST_WIDGET_IDS = new Set<DiscoverWidgetId>([
  'this-week-most-played',
  'this-week-least-played',
  'most-played',
]);

type EmptyKey =
  | 'discover:discover.emptyLoved'
  | 'discover:discover.emptyPlaylists'
  | 'discover:discover.emptySelects'
  | 'discover:discover.emptyReleases'
  | 'discover:discover.emptyDjSets'
  | 'discover:discover.emptyGenres'
  | 'discover:discover.emptyEvents'
  | 'discover:discover.emptyDefault'
  | 'discover:discover.emptyChartWeek'
  | 'discover:discover.emptyChartWeekFiltered'
  | 'discover:discover.emptyChartAllTime'
  | 'discover:discover.emptyChartAllTimeFiltered';

/** What an empty widget says: charts tell a quiet week from filters that
 * match nothing, so an empty chart never reads as broken. */
export function widgetEmptyKey(
  id: DiscoverWidgetId,
  filtered: boolean,
): EmptyKey {
  switch (id) {
    case 'this-week-most-played':
    case 'this-week-least-played':
      return filtered
        ? 'discover:discover.emptyChartWeekFiltered'
        : 'discover:discover.emptyChartWeek';
    case 'most-played':
      return filtered
        ? 'discover:discover.emptyChartAllTimeFiltered'
        : 'discover:discover.emptyChartAllTime';
    case 'loved':
      return 'discover:discover.emptyLoved';
    case 'public-playlists':
      return 'discover:discover.emptyPlaylists';
    case 'tahti-selects':
      return 'discover:discover.emptySelects';
    case 'latest-releases':
      return 'discover:discover.emptyReleases';
    case 'latest-dj-sets':
      return 'discover:discover.emptyDjSets';
    case 'random-track':
      return 'discover:discover.emptyGenres';
    case 'upcoming-events':
      return 'discover:discover.emptyEvents';
    default:
      return 'discover:discover.emptyDefault';
  }
}

/** Filters for the latest-uploads widgets, both keeping the genre filter:
 * Latest DJ sets only asks for DJ sets, Latest tracks never does (the
 * listener's other type picks stay, else tracks and remixes). */
export function latestWidgetFilters(
  id: DiscoverWidgetId,
  filters: DiscoverFilters,
): DiscoverFilters {
  if (id === 'latest-dj-sets') {
    return { ...filters, contentTypes: DJ_SET_CONTENT_TYPES };
  }
  const picked = filters.contentTypes.filter((type) => !isDjSet(type));
  return {
    ...filters,
    contentTypes: picked.length > 0 ? picked : TRACK_CONTENT_TYPES,
  };
}
