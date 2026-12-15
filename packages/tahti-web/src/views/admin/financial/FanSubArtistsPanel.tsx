import { Link } from '@tanstack/react-router';

import { i18n, useTranslation } from '@tahti-player/i18n';
import {
  Badge,
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableHead,
  DataTableHeaderCell,
  DataTableRow,
  HorizontalScroll,
} from '@tahti-player/ui';

import { fetchFanSubArtists, type AdminFanSubArtist } from '../../../api/admin';
import {
  PageEmpty,
  PageError,
  PageLoading,
} from '../../../components/PageStates';
import { StudioPanel } from '../../../components/StudioPanel';
import { useSnapshotFetch } from '../../../lib/useSnapshotFetch';
import { formatEur } from './LedgerPanel';

export function FanSubArtistsPanel() {
  const { t } = useTranslation(['web', 'admin']);
  const {
    data: rows,
    loading,
    retry: load,
  } = useSnapshotFetch<AdminFanSubArtist[]>(
    'admin-fan-sub-artists',
    async () => {
      const result = await fetchFanSubArtists();
      if (!result.data) {
        throw new Error(i18n.t('admin:batch57.fanSubArtistsUnavailable'));
      }
      return result.data;
    },
  );

  return (
    <StudioPanel
      title={t('admin:fanSubArtistsPanel.fanSubscriptionsByArtist')}
      description={t(
        'admin:fanSubArtistsPanel.activeSubscribersMonthlyRevenueAnd',
      )}
    >
      {loading && !rows ? (
        <PageLoading label={t('loading.loadingArtists')} />
      ) : !rows ? (
        <PageError
          title={t('admin:loadErrors.couldnTLoadArtists')}
          onRetry={load}
        />
      ) : rows.length === 0 ? (
        <PageEmpty title={t('admin:empties.noActiveFanSubscriptions')} />
      ) : (
        <HorizontalScroll
          label={t('admin:fanSubArtistsPanel.fanSubscriptionsByArtist')}
        >
          <DataTable data-testid="fansub-artists">
            <DataTableHead>
              <DataTableRow>
                <DataTableHeaderCell>
                  {t('admin:fanSubArtistsPanel.artist')}
                </DataTableHeaderCell>
                <DataTableHeaderCell className="text-right">
                  {t('admin:fanSubArtistsPanel.subscribers')}
                </DataTableHeaderCell>
                <DataTableHeaderCell className="text-right">
                  MRR
                </DataTableHeaderCell>
                <DataTableHeaderCell className="text-right">
                  {t('admin:fanSubArtistsPanel.paidOut')}
                </DataTableHeaderCell>
                <DataTableHeaderCell>Stripe</DataTableHeaderCell>
              </DataTableRow>
            </DataTableHead>
            <DataTableBody>
              {rows.map((row) => (
                <DataTableRow key={row.artistUserId}>
                  <DataTableCell>
                    <Link
                      to="/u/$username"
                      params={{ username: row.username }}
                      className="relative font-semibold hover:underline pointer-coarse:before:absolute pointer-coarse:before:-inset-x-1 pointer-coarse:before:-inset-y-3 pointer-coarse:before:content-['']"
                    >
                      {row.displayName || row.username}
                    </Link>
                  </DataTableCell>
                  <DataTableCell className="text-right tabular-nums">
                    {row.activeSubscriberCount}
                  </DataTableCell>
                  <DataTableCell className="text-right tabular-nums">
                    {formatEur(row.mrrCents)}
                  </DataTableCell>
                  <DataTableCell className="text-right tabular-nums">
                    {formatEur(row.totalPaidCents)}
                  </DataTableCell>
                  <DataTableCell>
                    {row.stripeConnectChargesEnabled ? (
                      <Badge variant="pill" color="green">
                        {t('admin:fanSubArtistsPanel.ready')}
                      </Badge>
                    ) : (
                      <Badge variant="pill" color="red">
                        {row.stripeConnectAccountId
                          ? t('admin:fanSubArtistsPanelStates.onboarding')
                          : t('admin:fanSubArtistsPanelStates.notConnected')}
                      </Badge>
                    )}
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
