import { useTranslation } from '@tahti-player/i18n';
import { Tabs } from '@tahti-player/ui';

import type { FollowListDirection } from '../../api/follows';
import { FollowListDialog } from '../../components/FollowListDialog';
import { useFollowList } from '../../lib/useFollowList';

const DIRECTIONS: FollowListDirection[] = ['followers', 'following'];

export function ArtistFollowListDialog({
  username,
  artistName,
  direction,
  onDirectionChange,
  onClose,
}: {
  username: string;
  artistName: string;
  direction: FollowListDirection | null;
  onDirectionChange: (direction: FollowListDirection) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation(['web', 'channel']);
  const list = useFollowList(username, direction);
  return (
    <FollowListDialog
      isOpen={direction !== null}
      title={
        direction === 'following'
          ? t('channel:artistProfilePageBatch30.following')
          : t('channel:artistProfilePageBatch30.followers')
      }
      emptyMessage={
        direction === 'following'
          ? t('channel:artistProfilePageBatch30.followsNoOne', {
              name: artistName,
            })
          : t('channel:artistProfilePageBatch30.noFollowers', {
              name: artistName,
            })
      }
      header={
        <Tabs.Root
          variant="underline"
          selectedIndex={Math.max(
            0,
            DIRECTIONS.indexOf(direction ?? 'followers'),
          )}
          onChange={(index) => {
            const next = DIRECTIONS[index];
            if (next) {
              onDirectionChange(next);
            }
          }}
        >
          <Tabs.List aria-label={artistName} className="mb-2">
            <Tabs.Tab>
              {t('channel:artistProfilePageBatch30.followers')}
            </Tabs.Tab>
            <Tabs.Tab>
              {t('channel:artistProfilePageBatch30.following')}
            </Tabs.Tab>
          </Tabs.List>
        </Tabs.Root>
      }
      users={list.users}
      loading={list.loading}
      error={list.error}
      hasMore={list.hasMore}
      onLoadMore={list.loadMore}
      onClose={onClose}
    />
  );
}
