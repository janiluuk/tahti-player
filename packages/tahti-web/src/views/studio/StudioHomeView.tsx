import { Link } from '@tanstack/react-router';
import { PlusIcon, RadioIcon, UploadCloudIcon } from 'lucide-react';

import { useTranslation } from '@tahti-player/i18n';
import { Badge, Button, ButtonLink, ViewShell } from '@tahti-player/ui';

import { PageEmpty, PageError } from '../../components/PageStates';
import { StudioGate } from '../../components/StudioGate';
import { accountRoleLabel, getAccountRole } from '../../lib/accountRoles';
import { FirstRunCard } from './home/FirstRunCard';
import { Group, HomeTileStagger } from './home/HomeTiles';
import { MusicAudienceGrids } from './home/MusicAudienceGrids';
import { RecentActivitySection } from './home/RecentActivitySection';
import { RecentBroadcastRow } from './home/RecentBroadcastRow';
import { UpcomingShowsSection } from './home/UpcomingShowsSection';
import { useStudioHome } from './home/useStudioHome';

export function StudioHomeView() {
  const { t } = useTranslation(['web', 'studio']);
  const state = useStudioHome();
  const {
    user,
    openChannelSetup,
    channel,
    recentBroadcasts,
    broadcastsError,
    reloadOverview,
    hasEmptyDiscography,
  } = state;
  const showBroadcasts =
    recentBroadcasts.length > 0 ||
    Boolean(broadcastsError) ||
    !hasEmptyDiscography;

  return (
    <StudioGate requireChannel={false}>
      <div className="studio-page-layout flex min-w-0 flex-col gap-6">
        <ViewShell
          title={t('studio:studioHomeView.studio')}
          classes={{ root: '@container px-0 pt-0', content: 'gap-6' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            {user ? (
              <div
                role="group"
                aria-label={t('studio:studioHomeView.accountStatus')}
                className="flex flex-wrap items-center gap-2"
              >
                <Badge variant="pill" color="purple">
                  {accountRoleLabel(getAccountRole(user))}
                </Badge>
                <Badge
                  variant="pill"
                  color={user.isMember ? 'green' : 'secondary'}
                >
                  {user.isMember
                    ? t('studio:studioHomeViewStates.member')
                    : t('studio:studioHomeViewStates.communityAccount')}
                </Badge>
              </div>
            ) : null}
            {channel ? (
              <div className="flex flex-wrap gap-2">
                <ButtonLink to="/studio/upload" size="sm">
                  <UploadCloudIcon size={16} aria-hidden className="mr-2" />
                  {t('studio:studioHomeGrid.upload')}
                </ButtonLink>
                <ButtonLink
                  to="/studio/releases"
                  search={{ create: true }}
                  size="sm"
                  variant="tertiary"
                >
                  <PlusIcon size={16} aria-hidden className="mr-2" />
                  {t('studio:librarySmartLinksView.createRelease')}
                </ButtonLink>
                <ButtonLink to="/studio/go-live" size="sm" variant="tertiary">
                  <RadioIcon size={16} aria-hidden className="mr-2" />
                  {t('studio:studioHub.goLive')}
                </ButtonLink>
              </div>
            ) : null}
          </div>
          {!channel ? (
            <div className="flex flex-col items-start gap-3">
              <p className="text-foreground-secondary text-sm">
                {t('studio:studioHomeView.createChannelToUnlock')}
              </p>
              <Button type="button" size="sm" onClick={openChannelSetup}>
                {t('studio:studioHomeView.createYourChannel')}
              </Button>
            </div>
          ) : null}

          {!channel ? null : (
            <HomeTileStagger>
              <FirstRunCard state={state} />
              <UpcomingShowsSection state={state} />
              <div className="grid min-w-0 items-start gap-6 @4xl:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
                <div className="flex min-w-0 flex-col gap-6">
                  <RecentActivitySection />
                  {showBroadcasts ? (
                    <Group title={t('studio:studioHub.recentBroadcasts')}>
                      {broadcastsError && recentBroadcasts.length === 0 ? (
                        <PageError
                          title={t('studio:studioHub.broadcastsLoadError')}
                          description={broadcastsError}
                          onRetry={reloadOverview}
                        />
                      ) : recentBroadcasts.length === 0 ? (
                        <PageEmpty
                          className="border-border rounded-xl border"
                          title={t('studio:studioHub.noBroadcastsTitle')}
                          description={t(
                            'studio:studioHub.noBroadcastsDescription',
                          )}
                          action={
                            <ButtonLink to="/studio/go-live">
                              {t('studio:studioHub.goLive')}
                            </ButtonLink>
                          }
                        />
                      ) : (
                        <div className="border-border overflow-hidden rounded-xl border">
                          <ul>
                            {recentBroadcasts.slice(0, 3).map((broadcast) => (
                              <RecentBroadcastRow
                                key={broadcast.id}
                                broadcast={broadcast}
                              />
                            ))}
                          </ul>
                          <div className="border-border border-t px-4 py-3">
                            <Link
                              to="/studio/recordings"
                              className="text-foreground-secondary text-xs underline-offset-2 hover:underline"
                            >
                              {t('studio:studioHub.viewAllRecordings')}
                            </Link>
                          </div>
                        </div>
                      )}
                    </Group>
                  ) : null}
                </div>
                <MusicAudienceGrids />
              </div>
            </HomeTileStagger>
          )}
        </ViewShell>
      </div>
    </StudioGate>
  );
}
