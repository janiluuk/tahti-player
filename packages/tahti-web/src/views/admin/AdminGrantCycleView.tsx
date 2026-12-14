import { Link, useParams } from '@tanstack/react-router';
import { CheckIcon } from 'lucide-react';
import { useMemo, useState } from 'react';

import { i18n, useTranslation } from '@tahti-player/i18n';
import {
  Badge,
  Button,
  ButtonAnchor,
  ButtonLink,
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableHead,
  DataTableHeaderCell,
  DataTableRow,
  HorizontalScroll,
  InlineError,
  SectionShell,
  Tooltip,
  ViewShell,
} from '@tahti-player/ui';

import {
  fetchAdminGrantHistory,
  fetchAdminGrantPreview,
  runAdminGrantCycle,
  type AdminGrantHistoryDetail,
  type AdminGrantPreview,
} from '../../api/admin';
import { AdminGate } from '../../components/AdminGate';
import { AdminPageLayout } from '../../components/AdminNav';
import { PageEmpty, PageError, PageLoading } from '../../components/PageStates';
import { StudioPanel } from '../../components/StudioPanel';
import { grantStateLabel } from '../../lib/grantState';
import { dateLocaleTag, formatEuros } from '../../lib/locale';
import { useSnapshotFetch } from '../../lib/useSnapshotFetch';

const MIN_UNITS = 5;

const formatEur = (cents: number) =>
  `€${(cents / 100).toLocaleString('fi-FI', { minimumFractionDigits: 2 })}`;

const formatEurString = (cents: string) =>
  formatEur(Number.parseInt(cents, 10));

export function AdminGrantCycleView() {
  const { t } = useTranslation(['web', 'admin']);
  const { year: rawYear } = useParams({ strict: false }) as { year: string };
  const year = Number.parseInt(rawYear, 10);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const snapshot = useSnapshotFetch<{
    preview: AdminGrantPreview | null;
    history: AdminGrantHistoryDetail | null;
  }>(`admin-grant-cycle:${year}`, async () => {
    const [previewResult, historyResult] = await Promise.all([
      fetchAdminGrantPreview(year),
      fetchAdminGrantHistory(year),
    ]);
    return { preview: previewResult.data, history: historyResult.data };
  });
  const preview = snapshot.data?.preview ?? null;
  const history = snapshot.data?.history ?? null;
  const { loading, retry: load } = snapshot;

  const eligible = useMemo(
    () => preview?.artists.filter((artist) => artist.units >= MIN_UNITS) ?? [],
    [preview],
  );
  const belowThreshold = (preview?.artists.length ?? 0) - eligible.length;
  const allocatedCents =
    preview?.artists.reduce((sum, artist) => sum + artist.amountCents, 0) ?? 0;
  const sumCheckOk = preview
    ? allocatedCents + preview.unallocatedCents === preview.poolCents
    : false;
  const alreadyRun = Boolean(
    preview?.alreadyRun || (history?.grantCount ?? 0) > 0,
  );

  const run = async () => {
    setRunning(true);
    setError(null);
    const result = await runAdminGrantCycle(year);
    setRunning(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    load();
  };

  return (
    <AdminGate>
      <div className="admin-page-layout px-1 py-2">
        <AdminPageLayout current="/admin/governance" parent="governanceGrants">
          <div className="flex max-w-5xl flex-col gap-6">
            <ViewShell
              title={t('admin:adminGrantCycleViewBatch33.title', { year })}
              subtitle={t('admin:adminGrantCycleViewBatch33.subtitle')}
              classes={{ root: 'px-0 pt-0', content: 'gap-4' }}
            >
              <div className="flex flex-wrap gap-2">
                <ButtonAnchor
                  href={`/tahti-api/api/admin/grants/export.csv?year=${year}`}
                  size="sm"
                  variant="secondary"
                >
                  {t('admin:grantCycle.boardCsv')}
                </ButtonAnchor>
                <ButtonLink
                  to="/admin/governance/$tab"
                  params={{ tab: 'grants' }}
                  size="sm"
                  variant="secondary"
                >
                  {t('admin:grantCycle.allCycles')}
                </ButtonLink>
              </div>

              {loading ? (
                <PageLoading label={t('admin:loading.loadingGrantPreview')} />
              ) : !preview ? (
                <PageError
                  title={t('admin:loadErrors.couldNotLoadTheGrantPreview')}
                  onRetry={load}
                />
              ) : (
                <>
                  <div className="@container">
                    <div className="grid grid-cols-1 gap-3 @md:grid-cols-2 @4xl:grid-cols-4">
                      <StudioPanel title={t('admin:grantCycle.pool')}>
                        <div className="text-xl font-bold">
                          {formatEur(preview.poolCents)}
                        </div>
                      </StudioPanel>
                      <StudioPanel
                        title={t('admin:grantCycle.engagementUnits')}
                      >
                        <div className="text-xl font-bold">
                          {preview.totalUnits.toLocaleString(dateLocaleTag())}
                        </div>
                      </StudioPanel>
                      <StudioPanel
                        title={t(
                          'admin:adminGrantCycleViewLabels.eligibleMinUnits',
                          {
                            MIN_UNITS,
                          },
                        )}
                      >
                        <div className="text-xl font-bold">
                          {eligible.length}
                        </div>
                      </StudioPanel>
                      <StudioPanel title={t('admin:grantCycle.belowThreshold')}>
                        <div className="text-xl font-bold">
                          {belowThreshold}
                        </div>
                      </StudioPanel>
                    </div>
                  </div>

                  <SectionShell
                    title={t('admin:grantCycle.perArtistAllocationPreview')}
                  >
                    {preview.artists.length === 0 ? (
                      <PageEmpty
                        title={t(
                          'admin:adminGrantCycleViewLabels.noArtistActivityInYear',
                          { year },
                        )}
                        description={t(
                          'admin:empties.downloadsAndFanSubscriptionsCountToward',
                        )}
                      />
                    ) : (
                      <HorizontalScroll
                        label={t('admin:grantCycle.perArtistAllocationPreview')}
                      >
                        <DataTable>
                          <DataTableHead>
                            <DataTableRow>
                              <DataTableHeaderCell>
                                {t('admin:grantCycle.artist')}
                              </DataTableHeaderCell>
                              <DataTableHeaderCell>
                                {t('admin:grantCycle.downloads')}
                              </DataTableHeaderCell>
                              <DataTableHeaderCell>
                                {t('admin:grantCycle.fanSubs')}
                              </DataTableHeaderCell>
                              <DataTableHeaderCell>
                                {t('admin:grantCycle.units')}
                              </DataTableHeaderCell>
                              <DataTableHeaderCell>
                                {t('admin:grantCycle.flags')}
                              </DataTableHeaderCell>
                              <DataTableHeaderCell className="text-right">
                                {t('admin:grantCycle.grant')}
                              </DataTableHeaderCell>
                            </DataTableRow>
                          </DataTableHead>
                          <DataTableBody>
                            {[...preview.artists]
                              .sort((left, right) => right.units - left.units)
                              .map((artist) => (
                                <DataTableRow key={artist.userId}>
                                  <DataTableCell>
                                    <Link
                                      to="/u/$username"
                                      params={{ username: artist.username }}
                                      className="hover:underline"
                                    >
                                      {artist.displayName}
                                    </Link>
                                    <div className="text-foreground-secondary text-xs">
                                      @{artist.username}
                                    </div>
                                  </DataTableCell>
                                  <DataTableCell>
                                    {artist.freeDownloads} +{' '}
                                    {artist.paidDownloads}
                                    ×5
                                  </DataTableCell>
                                  <DataTableCell>
                                    {formatEuros(artist.fanSubEuros * 100)}
                                  </DataTableCell>
                                  <DataTableCell>
                                    {artist.units.toLocaleString(
                                      dateLocaleTag(),
                                    )}
                                  </DataTableCell>
                                  <DataTableCell>
                                    {(artist.anomalies ?? []).length === 0 ? (
                                      <span className="text-foreground-secondary text-xs">
                                        —
                                      </span>
                                    ) : (
                                      <div className="flex flex-wrap gap-1">
                                        {(artist.anomalies ?? []).map(
                                          (anomaly) => (
                                            <Tooltip
                                              key={`${artist.userId}-${anomaly.code}`}
                                              content={anomaly.message}
                                            >
                                              <Badge
                                                variant="pill"
                                                color="orange"
                                                className="cursor-help"
                                              >
                                                {anomaly.code.replaceAll(
                                                  '_',
                                                  ' ',
                                                )}
                                              </Badge>
                                            </Tooltip>
                                          ),
                                        )}
                                      </div>
                                    )}
                                  </DataTableCell>
                                  <DataTableCell className="text-right font-medium">
                                    {formatEur(artist.amountCents)}
                                  </DataTableCell>
                                </DataTableRow>
                              ))}
                          </DataTableBody>
                        </DataTable>
                      </HorizontalScroll>
                    )}
                    <p className="text-foreground-secondary mt-3 text-xs">
                      {sumCheckOk
                        ? t('admin:adminCoopText.sumCheckOk')
                        : t('admin:adminCoopText.sumCheckOff')}
                    </p>
                  </SectionShell>

                  {!alreadyRun && (
                    <StudioPanel
                      title={t('admin:grantCycle.approveDisbursement')}
                    >
                      <p className="text-foreground-secondary text-sm">
                        {t('admin:adminGrantCycleViewBatch33.approveNote', {
                          count: eligible.length,
                        })}
                      </p>
                      {error ? (
                        <InlineError className="mt-2">{error}</InlineError>
                      ) : null}
                      <Button
                        className="mt-3"
                        disabled={running || !sumCheckOk}
                        onClick={() => void run()}
                      >
                        {running ? (
                          t('admin:betaTabStates.approving')
                        ) : (
                          <>
                            <CheckIcon
                              size={15}
                              aria-hidden
                              className="mr-1.5"
                            />
                            {t('admin:grantCycle.approveDistribution')}
                          </>
                        )}
                      </Button>
                    </StudioPanel>
                  )}

                  {alreadyRun && history?.grants.length ? (
                    <StudioPanel
                      title={t(
                        'admin:adminGrantCycleViewLabels.disbursedGrantcountRecipients',
                        { grantCount: history.grantCount },
                      )}
                    >
                      <ul className="divide-border divide-y">
                        {history.grants.map((grant, index) => (
                          <li
                            key={`${grant.publishedAs ?? 'anonymous'}-${index}`}
                            className="flex justify-between gap-3 py-2 text-sm"
                          >
                            <span>
                              {grant.publishedAs ??
                                i18n.t('admin:batch57.anonymous')}
                            </span>
                            <span>
                              {formatEurString(grant.amountCents)} ·{' '}
                              {grantStateLabel(grant.state)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </StudioPanel>
                  ) : null}
                </>
              )}
            </ViewShell>
          </div>
        </AdminPageLayout>
      </div>
    </AdminGate>
  );
}
