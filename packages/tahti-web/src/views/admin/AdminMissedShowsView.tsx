import {
  AlertTriangleIcon,
  CheckIcon,
  EyeIcon,
  ListFilterIcon,
  XIcon,
} from 'lucide-react';
import { useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, Tooltip } from '@tahti-player/ui';

import {
  fetchAdminMissedShows,
  updateAdminMissedShow,
  type AdminMissedShow,
  type AdminMissedShowStatus,
} from '../../api/admin';
import { ListingDate } from '../../components/ListingDate';
import { PageEmpty, PageError, PageLoading } from '../../components/PageStates';
import { StudioPanel } from '../../components/StudioPanel';
import { apiResult, useSnapshotFetch } from '../../lib/useSnapshotFetch';
import { ModerationTabs } from './moderation/ModerationTabs';

const FILTER_IDS = [
  'ALL',
  'OPEN',
  'REVIEWING',
  'ACTIONED',
  'DISMISSED',
] as const satisfies ReadonlyArray<AdminMissedShowStatus | 'ALL'>;

const FILTER_LABEL_KEYS: Record<(typeof FILTER_IDS)[number], string> = {
  ALL: 'admin:adminMissedShows.filterAll',
  OPEN: 'admin:adminMissedShows.filterOpen',
  REVIEWING: 'admin:adminMissedShows.filterReviewing',
  ACTIONED: 'admin:adminMissedShows.filterActioned',
  DISMISSED: 'admin:adminMissedShows.filterDismissed',
};

const FILTER_TAB_ICONS = {
  ALL: ListFilterIcon,
  OPEN: AlertTriangleIcon,
  REVIEWING: EyeIcon,
  ACTIONED: CheckIcon,
  DISMISSED: XIcon,
};

export function AdminMissedShowsPanel() {
  const { t } = useTranslation(['web', 'admin']);
  const [filter, setFilter] = useState<(typeof FILTER_IDS)[number]>('ALL');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const snapshot = useSnapshotFetch<AdminMissedShow[]>(
    `admin-missed-shows:${filter}`,
    async () =>
      apiResult(
        await fetchAdminMissedShows(filter === 'ALL' ? undefined : filter),
      ),
  );
  const flags = snapshot.data ?? [];
  const { loading } = snapshot;
  const setFlags = (
    update: (current: AdminMissedShow[]) => AdminMissedShow[],
  ) => snapshot.mutate((current) => update(current ?? []));

  const setStatus = async (
    flag: AdminMissedShow,
    status: AdminMissedShowStatus,
  ) => {
    setBusyId(flag.id);
    const result = await updateAdminMissedShow(flag.id, status);
    setBusyId(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setFlags((current) =>
      current.map((item) => (item.id === flag.id ? { ...item, status } : item)),
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <StudioPanel>
        <ModerationTabs
          activeId={filter}
          items={FILTER_IDS.map((id) => ({
            id,
            label: t(
              FILTER_LABEL_KEYS[id] as 'admin:adminMissedShows.filterAll',
            ),
            icon: FILTER_TAB_ICONS[id],
          }))}
          ariaLabel={t('admin:adminMissedShows.statusAria')}
          onChange={(id) => {
            setFilter(id as (typeof FILTER_IDS)[number]);
          }}
        />
      </StudioPanel>

      <StudioPanel
        title={t('admin:adminMissedShows.queueTitle', { count: flags.length })}
      >
        {loading ? (
          <PageLoading label={t('admin:adminMissedShows.loading')} />
        ) : error ? (
          <PageError description={error} />
        ) : flags.length === 0 ? (
          <PageEmpty title={t('admin:adminPages.missedShowsEmpty')} />
        ) : (
          <ul className="divide-border divide-y">
            {flags.map((flag) => (
              <li
                key={flag.id}
                className="flex flex-wrap items-start gap-3 py-3 first:pt-0 last:pb-0"
              >
                <AlertTriangleIcon
                  size={17}
                  aria-hidden
                  className="text-accent-orange-strong mt-0.5 shrink-0"
                />
                <div className="min-w-0 flex-1 basis-40">
                  <div className="font-medium">
                    {flag.scheduledLiveShow.title}
                  </div>
                  <div className="text-foreground-secondary text-xs">
                    {flag.channel.displayName} · @{flag.channel.username}
                  </div>
                  <div className="text-foreground-secondary mt-1 text-xs">
                    {t('admin:adminBatch30j.scheduledDetected')}{' '}
                    <ListingDate value={flag.scheduledLiveShow.startAt} /> ·{' '}
                    {t('admin:adminBatch30j.detected')}{' '}
                    <ListingDate value={flag.detectedAt} />
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap gap-1.5">
                  {flag.status !== 'REVIEWING' && (
                    <Tooltip
                      content={t('admin:adminMissedShows.markReviewing')}
                      side="top"
                    >
                      <Button
                        size="icon-sm"
                        variant="secondary"
                        aria-label={t(
                          'admin:adminMissedShowsViewLabels.markTitleAsReviewing',
                          { title: flag.scheduledLiveShow.title },
                        )}
                        disabled={busyId === flag.id}
                        onClick={() => void setStatus(flag, 'REVIEWING')}
                      >
                        <EyeIcon size={14} aria-hidden />
                      </Button>
                    </Tooltip>
                  )}
                  {flag.status !== 'ACTIONED' && (
                    <Tooltip
                      content={t('admin:adminMissedShows.markActioned')}
                      side="top"
                    >
                      <Button
                        size="icon-sm"
                        variant="secondary"
                        aria-label={t(
                          'admin:adminMissedShowsViewLabels.markTitleAsActioned',
                          { title: flag.scheduledLiveShow.title },
                        )}
                        disabled={busyId === flag.id}
                        onClick={() => void setStatus(flag, 'ACTIONED')}
                      >
                        <CheckIcon size={14} aria-hidden />
                      </Button>
                    </Tooltip>
                  )}
                  {flag.status !== 'DISMISSED' && (
                    <Tooltip
                      content={t('admin:adminMissedShows.dismiss')}
                      side="top"
                    >
                      <Button
                        size="icon-sm"
                        variant="secondary"
                        aria-label={t(
                          'admin:adminMissedShowsViewLabels.dismissTitle',
                          { title: flag.scheduledLiveShow.title },
                        )}
                        disabled={busyId === flag.id}
                        onClick={() => void setStatus(flag, 'DISMISSED')}
                      >
                        <XIcon size={14} aria-hidden />
                      </Button>
                    </Tooltip>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </StudioPanel>
    </div>
  );
}
