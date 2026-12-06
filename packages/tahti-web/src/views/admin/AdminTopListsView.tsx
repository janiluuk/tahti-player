import { useNavigate } from '@tanstack/react-router';
import { ListFilterIcon } from 'lucide-react';
import { useState } from 'react';

import { useTranslation, type TFunction } from '@tahti-player/i18n';
import {
  Button,
  FilterBar,
  FilterChips,
  TopList,
  ViewShell,
} from '@tahti-player/ui';

import {
  fetchAdminTopLists,
  type AdminTopListBucket,
  type AdminTopListDimension,
  type AdminTopListPeriod,
  type AdminTopListSort,
} from '../../api/admin';
import { AdminGate } from '../../components/AdminGate';
import { AdminPageLayout } from '../../components/AdminNav';
import { PageEmpty, PageError, PageLoading } from '../../components/PageStates';
import { StudioPanel } from '../../components/StudioPanel';
import {
  formatListenCount,
  rankingBucketTitle,
} from '../../lib/topListEntries';
import { apiResult, useSnapshotFetch } from '../../lib/useSnapshotFetch';
import { usePlayerStore } from '../../stores/playerStore';

function periods(
  t: TFunction<['web', 'admin']>,
): { id: AdminTopListPeriod; label: string }[] {
  return [
    { id: 'month', label: t('admin:adminTopListsViewMore.month') },
    { id: 'half_year', label: t('admin:adminTopListsViewMore.halfYear') },
    { id: 'all_time', label: t('admin:adminTopListsViewMore.allTime') },
  ];
}

function dimensions(
  t: TFunction<['web', 'admin']>,
): { id: AdminTopListDimension; label: string }[] {
  return [
    { id: 'type', label: t('admin:adminTopListsViewMore.byType') },
    { id: 'genre', label: t('admin:adminTopListsViewMore.byGenre') },
  ];
}

function sorts(
  t: TFunction<['web', 'admin']>,
): { id: AdminTopListSort; label: string }[] {
  return [
    { id: 'desc', label: t('admin:adminTopListsViewMore.mostListened') },
    { id: 'asc', label: t('admin:adminTopListsViewMore.leastListened') },
  ];
}

export function AdminTopListsView() {
  const { t } = useTranslation(['web', 'admin']);
  const navigate = useNavigate();
  const play = usePlayerStore((state) => state.play);
  const [period, setPeriod] = useState<AdminTopListPeriod>('month');
  const [dimension, setDimension] = useState<AdminTopListDimension>('type');
  const [sort, setSort] = useState<AdminTopListSort>('desc');
  const [query, setQuery] = useState('');
  const [excluded, setExcluded] = useState<string[]>([]);
  const snapshot = useSnapshotFetch<AdminTopListBucket[]>(
    `admin-top-lists:${period}:${dimension}:${sort}`,
    async () => {
      const result = await fetchAdminTopLists(period, dimension, sort);
      setExcluded(result.excludedUsernames ?? []);
      return apiResult(result);
    },
  );
  const buckets = snapshot.data ?? [];
  const { loading, error: loadError, retry } = snapshot;

  const normalizedQuery = query.trim().toLowerCase();
  const visibleBuckets = buckets
    .map((bucket) => ({
      ...bucket,
      entries: bucket.entries.filter((entry) => {
        if (!normalizedQuery) {
          return true;
        }
        return [entry.title, entry.artistName, entry.channelSlug].some(
          (value) => value.toLowerCase().includes(normalizedQuery),
        );
      }),
    }))
    .filter((bucket) => bucket.entries.length > 0);

  return (
    <AdminGate>
      <div className="admin-page-layout px-1 py-2">
        <AdminPageLayout current="/admin/top-lists">
          <ViewShell
            title={t('admin:adminTopListsView.topLists')}
            subtitle={t('admin:adminPages.topListsDescription')}
            classes={{ root: 'px-0 pt-0', content: 'gap-4' }}
          >
            <div className="flex flex-col gap-3">
              <FilterBar
                className="max-w-xl"
                searchValue={query}
                onSearchChange={setQuery}
                searchPlaceholder={t(
                  'admin:adminTopListsView.searchTitleArtistOrChannel',
                )}
                searchLabel={t('admin:adminTopListsView.searchTopLists')}
              />
              <div className="flex flex-wrap items-center gap-2">
                <ListFilterIcon
                  size={15}
                  aria-hidden
                  className="text-foreground-secondary"
                />
                <FilterChips
                  items={periods(t)}
                  selected={period}
                  onChange={(id) => setPeriod(id as AdminTopListPeriod)}
                  aria-label={t('admin:adminTopListsView.topListPeriod')}
                />
                <FilterChips
                  items={dimensions(t)}
                  selected={dimension}
                  onChange={(id) => setDimension(id as AdminTopListDimension)}
                  aria-label={t('admin:adminTopListsView.topListGrouping')}
                />
                <FilterChips
                  items={sorts(t)}
                  selected={sort}
                  onChange={(id) => setSort(id as AdminTopListSort)}
                  aria-label={t('admin:adminTopListsView.topListOrder')}
                />
              </div>
              {excluded.length > 0 ? (
                <p
                  className="text-foreground-secondary text-xs"
                  data-testid="top-lists-excluded"
                >
                  {t('admin:adminTopListsView.excludedAccounts', {
                    names: excluded.map((name) => `@${name}`).join(', '),
                  })}
                </p>
              ) : null}
            </div>

            {loading ? (
              <StudioPanel>
                <PageLoading label={t('admin:loading.loadingTopLists')} />
              </StudioPanel>
            ) : loadError && buckets.length === 0 ? (
              <StudioPanel>
                <PageError
                  title={t('admin:loadErrors.couldNotLoadTopLists')}
                  description={loadError}
                  onRetry={retry}
                />
              </StudioPanel>
            ) : visibleBuckets.length === 0 ? (
              <StudioPanel>
                <PageEmpty
                  title={
                    normalizedQuery
                      ? t(
                          'admin:adminTopListsViewStates.noMatchingTopListEntries',
                        )
                      : t('admin:adminTopListsViewStates.noListensYet')
                  }
                  description={
                    normalizedQuery
                      ? t(
                          'admin:adminTopListsViewStates.tryAnotherSearchPeriodOr',
                        )
                      : t(
                          'admin:adminTopListsViewStates.noListensRecordedForThis',
                        )
                  }
                  action={
                    normalizedQuery ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setQuery('')}
                      >
                        {t('admin:adminTopListsView.clearSearch')}
                      </Button>
                    ) : undefined
                  }
                />
              </StudioPanel>
            ) : (
              visibleBuckets.map((bucket) => (
                <StudioPanel key={bucket.bucket}>
                  <TopList
                    title={rankingBucketTitle(bucket.bucket)}
                    headingLevel={2}
                    formatValue={formatListenCount}
                    entries={bucket.entries.map((entry) => ({
                      id: entry.soundId,
                      label: entry.title,
                      sublabel: entry.artistName,
                      value: entry.listens,
                      onClick: () => {
                        if (entry.audioUrl) {
                          play({
                            id: `sound:${entry.soundId}`,
                            kind: 'sound',
                            title: entry.title,
                            artist: entry.artistName,
                            streamUrl: entry.audioUrl,
                            protocol: 'https',
                            channelSlug: entry.channelSlug,
                          });
                          return;
                        }
                        void navigate({
                          to: '/studio/sounds/$id',
                          params: { id: entry.soundId },
                        });
                      },
                    }))}
                  />
                </StudioPanel>
              ))
            )}
          </ViewShell>
        </AdminPageLayout>
      </div>
    </AdminGate>
  );
}
