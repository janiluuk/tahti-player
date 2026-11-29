import { CirclePlayIcon, MusicIcon, UsersIcon } from 'lucide-react';

import type { PublicProfile } from '../../api/types';
import { type EntitySocialStat } from '../../components/EntitySocialHeader';
import { entityStatLabel, type EntityStatKey } from '../../lib/entityStatLabel';

/** The three key stats in the artist page header (followers, tracks, plays),
 * so the chip row fits a phone; zero and missing counts are left out. */
export function artistProfileHeaderStats({
  profile,
  followerCount,
  onFollowers,
}: {
  profile: PublicProfile;
  followerCount: number | null;
  onFollowers: () => void;
}): EntitySocialStat[] {
  const { artist } = profile;
  const stat = (
    key: EntityStatKey,
    value: number | null | undefined,
    icon: EntitySocialStat['icon'],
    onClick?: () => void,
  ): EntitySocialStat[] =>
    value != null && value > 0
      ? [{ key, label: entityStatLabel(key, value), value, icon, onClick }]
      : [];
  return [
    ...stat(
      'followers',
      artist.followerCount != null
        ? (followerCount ?? artist.followerCount)
        : null,
      UsersIcon,
      onFollowers,
    ),
    ...stat('tracks', profile.tracks.length, MusicIcon),
    ...stat('plays', profile.totals?.plays, CirclePlayIcon),
  ];
}
