import {
  BarChart3Icon,
  Music2Icon,
  PaletteIcon,
  RadioIcon,
  UserRoundIcon,
  UsersIcon,
} from 'lucide-react';

import { useTranslation } from '@tahti-player/i18n';

import { Group, StudioActionTile } from './HomeTiles';

/** One shortcut tile per Studio top tab, each saying what that tab holds. */
export function MusicAudienceGrids() {
  const { t } = useTranslation(['web', 'studio']);

  return (
    <Group title={t('studio:studioHomeView.studio')}>
      <div className="grid grid-cols-1 gap-2 @lg:grid-cols-2 @4xl:grid-cols-1">
        <StudioActionTile
          to="/studio/sounds"
          icon={Music2Icon}
          label={t('studio.music')}
          subtitle={t('studio:uxFollowupsStudio.homeMusicSubtitle')}
          color="bg-primary"
        />
        <StudioActionTile
          to="/studio/broadcast"
          icon={RadioIcon}
          label={t('studio.goLive')}
          subtitle={t('studio:uxFollowupsStudio.homeBroadcastSubtitle')}
          color="bg-accent-red"
        />
        <StudioActionTile
          to="/studio/channel"
          icon={PaletteIcon}
          label={t('studio.channel')}
          subtitle={t('studio:uxFollowupsStudio.homeChannelSubtitle')}
          color="bg-accent-orange"
        />
        <StudioActionTile
          to="/studio/fans"
          icon={UsersIcon}
          label={t('studio.fans')}
          subtitle={t('studio:uxFollowupsStudio.homeFansSubtitle')}
          color="bg-accent-blue"
        />
        <StudioActionTile
          to="/studio/stats"
          icon={BarChart3Icon}
          label={t('studio.stats')}
          subtitle={t('studio:uxFollowupsStudio.homeStatsSubtitle')}
          color="bg-accent-cyan"
        />
        <StudioActionTile
          to="/studio/profile"
          icon={UserRoundIcon}
          label={t('studio.profile')}
          subtitle={t('studio:uxFollowupsStudio.homeProfileSubtitle')}
          color="bg-accent-purple"
        />
      </div>
    </Group>
  );
}
