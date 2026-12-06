import {
  CalendarDaysIcon,
  CompassIcon,
  MapPinIcon,
  NewspaperIcon,
  PartyPopperIcon,
  UsersIcon,
  UsersRoundIcon,
} from 'lucide-react';

import type { ParseKeys } from '@tahti-player/i18n';

import type { DiscoverTab } from '../lib/discoverTabs';

export const DISCOVER_TABS: Array<{
  id: DiscoverTab;
  labelKey: ParseKeys<['web', 'discover']>;
  icon: typeof CompassIcon;
}> = [
  {
    id: 'discover',
    labelKey: 'discover:discover.tabDiscover',
    icon: CompassIcon,
  },
  { id: 'feed', labelKey: 'discover:discover.tabFeed', icon: NewspaperIcon },
  {
    id: 'events',
    labelKey: 'discover:discoverEvents.tab',
    icon: CalendarDaysIcon,
  },
  {
    id: 'parties',
    labelKey: 'discover:discover.tabParties',
    icon: PartyPopperIcon,
  },
  { id: 'artists', labelKey: 'discover:discover.tabArtists', icon: UsersIcon },
  {
    id: 'groups',
    labelKey: 'discover:discover.tabGroups',
    icon: UsersRoundIcon,
  },
  { id: 'venues', labelKey: 'discover:discover.tabVenues', icon: MapPinIcon },
];

export function discoverTabLabelKey(
  tab: DiscoverTab,
): ParseKeys<['web', 'discover']> {
  return (
    DISCOVER_TABS.find((item) => item.id === tab)?.labelKey ??
    'discover:discover.tabDiscover'
  );
}
