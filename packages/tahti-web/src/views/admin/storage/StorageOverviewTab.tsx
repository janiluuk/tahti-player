import { CloudIcon, ExternalLinkIcon, HardDriveIcon } from 'lucide-react';
import { useMemo } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { ButtonLink, DonutChart, Meter, Tooltip } from '@tahti-player/ui';

import {
  fetchAdminFiles,
  fetchAdminStorage,
  type AdminFileRow,
  type AdminStorageOverview,
  type AdminStorageUserRow,
} from '../../../api/admin';
import {
  PageEmpty,
  PageError,
  PageLoading,
} from '../../../components/PageStates';
import { StudioPanel } from '../../../components/StudioPanel';
import { contentTypeLabel } from '../../../content/contentTypes';
import {
  formatBytes,
  formatQuota,
  usagePercent,
} from '../../../lib/storageFormat';
import { useSnapshotFetch } from '../../../lib/useSnapshotFetch';
import { DiskSpaceCard, QuotaEditor, STORAGE_TYPE_COLORS } from './shared';
import { StorageBackendsPanel } from './StorageBackendsPanel';

function TopUsersChart({ users }: { users: AdminStorageUserRow[] }) {
  const { t } = useTranslation(['web', 'admin']);
  const top = useMemo(
    () => [...users].sort((a, b) => b.usedBytes - a.usedBytes).slice(0, 8),
    [users],
  );
  const max = Math.max(...top.map((u) => u.usedBytes), 1);

  if (top.length === 0) {
    return <PageEmpty title={t('admin:empties.noUsageRecorded')} />;
  }

  return (
    <div className="flex flex-col gap-3">
      {top.map((u) => (
        <div key={u.userId} className="text-sm">
          <div className="flex items-baseline justify-between gap-2">
            <Tooltip
              content={`${u.displayName} @${u.username}`}
              side="top"
              wrapperClassName="min-w-0"
            >
              <span className="min-w-0 truncate font-medium">
                {u.displayName}{' '}
                <span className="text-foreground-secondary font-normal">
                  @{u.username}
                </span>
              </span>
            </Tooltip>
            <span className="text-foreground-secondary shrink-0 text-xs">
              {formatBytes(u.usedBytes)}
              {u.unlimited
                ? ` · ${t('admin:storageOverviewTabBatch32.unlimitedQuota')}`
                : ''}
            </span>
          </div>
          <Meter
            value={u.usedBytes}
            max={max}
            aria-label={t(
              'admin:storageOverviewTabLabels.storageUsedByDisplayname',
              {
                displayName: u.displayName,
              },
            )}
            aria-valuetext={formatBytes(u.usedBytes)}
            className="mt-1"
          />
        </div>
      ))}
    </div>
  );
}

function StorageTypeBreakdown({ files }: { files: AdminFileRow[] }) {
  const { t } = useTranslation(['web', 'admin']);
  const breakdown = useMemo(() => {
    const totals = new Map<string, number>();
    files.forEach((file) => {
      const type = contentTypeLabel(file.contentType);
      totals.set(type, (totals.get(type) ?? 0) + (file.sizeBytes ?? 0));
    });
    return [...totals.entries()]
      .map(([type, bytes]) => ({ type, bytes }))
      .sort((a, b) => b.bytes - a.bytes);
  }, [files]);

  const totalBytes = breakdown.reduce((total, item) => total + item.bytes, 0);

  return (
    <StudioPanel
      title={t('admin:storageOverview.storageByFileType')}
      description={t('admin:storageOverview.howTotalStoredFileUsage')}
    >
      {breakdown.length === 0 || totalBytes === 0 ? (
        <PageEmpty title={t('admin:empties.noFileUsageRecorded')} />
      ) : (
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
          <DonutChart
            segments={breakdown.map((item, index) => ({
              id: item.type,
              value: item.bytes,
              color: STORAGE_TYPE_COLORS[index % STORAGE_TYPE_COLORS.length],
            }))}
            centerLabel={t('admin:storageOverviewTabBatch32.totalUsage')}
            centerValue={formatBytes(totalBytes)}
            aria-label={t('admin:storageOverviewTabBatch32.breakdownLabel', {
              total: formatBytes(totalBytes),
            })}
          />
          <ul className="flex w-full flex-col gap-3 text-sm">
            {breakdown.map((item, index) => (
              <li key={item.type} className="flex items-center gap-2">
                <span
                  className="size-2.5 shrink-0 rounded-full"
                  style={{
                    backgroundColor:
                      STORAGE_TYPE_COLORS[index % STORAGE_TYPE_COLORS.length],
                  }}
                  aria-hidden
                />
                <span className="min-w-0 flex-1 truncate">{item.type}</span>
                <span className="shrink-0 font-semibold">
                  {formatBytes(item.bytes)}
                </span>
                <span className="text-foreground-secondary w-12 shrink-0 text-right text-xs">
                  {Math.round((item.bytes / totalBytes) * 100)}%
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </StudioPanel>
  );
}

export function StorageOverviewTab() {
  const { t } = useTranslation(['web', 'admin']);
  const snapshot = useSnapshotFetch<{
    overview: AdminStorageOverview | null;
    files: AdminFileRow[];
  }>('admin-storage-overview', async () => {
    const [storageResult, filesResult] = await Promise.all([
      fetchAdminStorage(),
      fetchAdminFiles(),
    ]);
    return { overview: storageResult.data, files: filesResult.data };
  });
  const overview = snapshot.data?.overview ?? null;
  const files = snapshot.data?.files ?? [];
  const { loading, retry: reload } = snapshot;

  if (loading) {
    return (
      <StudioPanel>
        <PageLoading label={t('admin:loading.loadingStorage')} />
      </StudioPanel>
    );
  }

  if (!overview) {
    return (
      <StudioPanel>
        <PageError
          description={t('admin:loadErrors.couldNotLoadStorageUsage')}
        />
      </StudioPanel>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 md:grid-cols-2">
        <DiskSpaceCard
          icon={HardDriveIcon}
          title={t('admin:storageOverview.localServerDisk')}
          space={overview.localDisk}
        />
        <DiskSpaceCard
          icon={CloudIcon}
          title={t('admin:storageOverview.objectStorage')}
          space={overview.objectStorage}
        />
      </div>

      <StorageBackendsPanel />

      <StorageTypeBreakdown files={files} />

      <StudioPanel
        title={t('admin:storageOverview.topUsersByStorageUsage')}
        description={t(
          'admin:storageOverview.theHeaviestStorageAccountsAcross',
        )}
      >
        <TopUsersChart users={overview.users} />
      </StudioPanel>

      <StudioPanel
        title={t('admin:storageOverview.allUsers')}
        description={t('admin:storageOverview.quotaVsUsageForEvery')}
      >
        <div className="mb-4 flex flex-wrap gap-6">
          <div>
            <div className="text-foreground-secondary text-xs">
              {t('admin:storageOverview.totalUsed')}
            </div>
            <div className="text-lg font-semibold">
              {formatBytes(overview.totalUsedBytes)}
            </div>
          </div>
          <div>
            <div className="text-foreground-secondary text-xs">
              {t('admin:storageOverview.totalQuota')}
            </div>
            <div className="text-lg font-semibold">
              {formatBytes(overview.totalQuotaBytes)}
            </div>
          </div>
          <div>
            <div className="text-foreground-secondary text-xs">
              {t('admin:storageOverview.usersWithUsage')}
            </div>
            <div className="text-lg font-semibold">{overview.userCount}</div>
          </div>
        </div>

        {overview.users.length === 0 ? (
          <PageEmpty title={t('admin:empties.noUsageRecorded')} />
        ) : (
          <ul className="divide-border divide-y">
            {overview.users.map((row) => {
              const pct = usagePercent(
                row.usedBytes,
                row.quotaBytes,
                row.unlimited,
              );
              return (
                <li
                  key={row.userId}
                  className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-medium">
                      {row.displayName}{' '}
                      <span className="text-foreground-secondary font-normal">
                        @{row.username}
                      </span>
                    </div>
                    <div className="text-foreground-secondary text-xs">
                      {t('admin:storageOverviewTabBatch32.usedOfQuota', {
                        used: formatBytes(row.usedBytes),
                        quota: formatQuota(row.quotaBytes, row.unlimited),
                      })}
                      {pct != null ? (
                        <>
                          {' · '}
                          <span
                            className={
                              pct > 100 ? 'text-accent-red-strong' : ''
                            }
                          >
                            {Math.round(pct)}%
                          </span>
                        </>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <QuotaEditor
                      userId={row.userId}
                      quotaBytes={row.quotaBytes}
                      displayName={row.displayName}
                      onSaved={reload}
                    />
                    <Tooltip
                      content={t('admin:storageOverview.viewFiles')}
                      side="top"
                    >
                      <ButtonLink
                        to="/admin/storage/$userId"
                        params={{ userId: row.userId }}

                        size="icon-sm"
                        variant="secondary"
                        aria-label={t(
                          'admin:storageOverviewTabLabels.viewDisplaynameSFiles',
                          { displayName: row.displayName },
                        )}
                      >
                        <ExternalLinkIcon size={14} aria-hidden />
                      </ButtonLink>
                    </Tooltip>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </StudioPanel>
    </div>
  );
}
