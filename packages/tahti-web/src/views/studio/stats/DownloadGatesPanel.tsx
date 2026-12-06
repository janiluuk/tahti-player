import { BanIcon, DownloadIcon, Repeat2Icon, UsersIcon } from 'lucide-react';

import { useTranslation } from '@tahti-player/i18n';
import {
  Badge,
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableHead,
  DataTableHeaderCell,
  DataTableRow,
  HorizontalScroll,
  StatTile,
} from '@tahti-player/ui';

import {
  fetchDownloadGateStats,
  type DownloadGateStats,
} from '../../../api/studio-extras/download-gates';
import {
  PageEmpty,
  PageError,
  PageLoading,
} from '../../../components/PageStates';
import { StudioPanel } from '../../../components/StudioPanel';
import { dateLocaleTag } from '../../../lib/locale';
import { apiResult, useSnapshotFetch } from '../../../lib/useSnapshotFetch';
import { STUDIO_METRIC_TONES } from './metricTones';

export function DownloadGatesPanel() {
  const { t } = useTranslation(['web', 'studio']);
  const {
    data: stats,
    loading,
    error,
    retry,
  } = useSnapshotFetch<DownloadGateStats>('download-gate-stats', async () => {
    const stats = apiResult(await fetchDownloadGateStats());
    if (!stats) {
      throw new Error(t('studio:downloadGates.noStats'));
    }
    return stats;
  });

  if (loading) {
    return (
      <StudioPanel title={t('studio:downloadGates.downloadGates')}>
        <PageLoading label={t('studio:loading.loadingDownloadGates')} />
      </StudioPanel>
    );
  }

  if (!stats) {
    return error ? (
      <StudioPanel title={t('studio:downloadGates.downloadGates')}>
        <PageError
          title={t('studio:loadErrors.couldNotLoadDownloadGates')}
          description={error}
          onRetry={retry}
        />
      </StudioPanel>
    ) : null;
  }

  return (
    <StudioPanel
      title={t('studio:downloadGates.downloadGates')}
      description={t('studio:downloadGates.followAndRepostGatesOn')}
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label={t('studio:downloadGates.downloads')}
          tone={STUDIO_METRIC_TONES.downloads}
          icon={<DownloadIcon size={16} />}
          value={stats.totals.countedDownloads.toLocaleString(dateLocaleTag())}
          sublabel={t('studio:downloadGates.passedTheGate')}
        />
        <StatTile
          label={t('studio:downloadGates.blocked')}
          tone={STUDIO_METRIC_TONES.gateBlocked}
          icon={<BanIcon size={16} />}
          value={stats.totals.blockedAttempts.toLocaleString(dateLocaleTag())}
          sublabel={t('studio:downloadGates.stoppedAtAGate')}
        />
        <StatTile
          label={t('studio:downloadGates.reposts')}
          tone={STUDIO_METRIC_TONES.reposts}
          icon={<Repeat2Icon size={16} />}
          value={stats.totals.repostAcks.toLocaleString(dateLocaleTag())}
          sublabel={t('studio:downloadGates.toUnlockADownload')}
        />
        <StatTile
          label={t('studio:downloadGates.followers')}
          tone={STUDIO_METRIC_TONES.followers}
          icon={<UsersIcon size={16} />}
          value={stats.artistFollowerCount.toLocaleString(dateLocaleTag())}
          sublabel={t('studio:downloadGates.currentAudience')}
        />
      </div>
      {stats.items.length === 0 ? (
        <PageEmpty
          title={t('studio:empties.noGatedTracks')}
          description={t('studio:empties.turnOnAFollowOrRepost')}
        />
      ) : (
        <HorizontalScroll
          label={t('studio:downloadGates.gatedDownloads')}
          className="mt-4"
        >
          <DataTable className="min-w-[32rem]" data-testid="download-gates">
            <DataTableHead>
              <DataTableRow>
                <DataTableHeaderCell>
                  {t('studio:downloadGates.track')}
                </DataTableHeaderCell>
                <DataTableHeaderCell>
                  {t('studio:downloadGates.gate')}
                </DataTableHeaderCell>
                <DataTableHeaderCell className="text-right">
                  {t('studio:downloadGates.downloads')}
                </DataTableHeaderCell>
                <DataTableHeaderCell className="text-right">
                  {t('studio:downloadGates.blocked')}
                </DataTableHeaderCell>
                <DataTableHeaderCell className="text-right">
                  {t('studio:downloadGates.reposts')}
                </DataTableHeaderCell>
              </DataTableRow>
            </DataTableHead>
            <DataTableBody>
              {stats.items.map((item) => (
                <DataTableRow key={item.soundId}>
                  <DataTableCell className="font-semibold">
                    {item.title}
                  </DataTableCell>
                  <DataTableCell>
                    <div className="flex flex-wrap gap-1">
                      {item.followToDownload && (
                        <Badge variant="pill" color="blue">
                          {t('studio:downloadGates.follow')}
                        </Badge>
                      )}
                      {item.repostToDownload && (
                        <Badge variant="pill" color="purple">
                          {t('studio:downloadGates.repost')}
                        </Badge>
                      )}
                    </div>
                  </DataTableCell>
                  <DataTableCell className="text-right tabular-nums">
                    {item.countedDownloadCount}
                  </DataTableCell>
                  <DataTableCell className="text-right tabular-nums">
                    {item.blockedDownloadAttempts}
                  </DataTableCell>
                  <DataTableCell className="text-right tabular-nums">
                    {item.repostAckCount}
                  </DataTableCell>
                </DataTableRow>
              ))}
            </DataTableBody>
          </DataTable>
        </HorizontalScroll>
      )}
    </StudioPanel>
  );
}
