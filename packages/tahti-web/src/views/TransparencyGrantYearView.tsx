import 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableHead,
  DataTableHeaderCell,
  DataTableRow,
  ViewShell,
} from '@tahti-player/ui';

import { fetchTransparencyGrants } from '../api/client';
import type { TransparencyGrantReport } from '../api/types';
import { PageBackLink } from '../components/PageBackLink';
import { PageEmpty, PageError, PageLoading } from '../components/PageStates';
import { grantStateLabel } from '../lib/grantState';
import { formatEuros } from '../lib/locale';
import { useSnapshotFetch } from '../lib/useSnapshotFetch';

function centsLabel(raw: string | number) {
  const n = Number(raw);
  return Number.isFinite(n) ? formatEuros(n) : String(raw);
}

export function TransparencyGrantYearView({ year }: { year: number }) {
  const { t } = useTranslation(['web', 'governance']);
  const snapshot = useSnapshotFetch<TransparencyGrantReport>(
    `transparency-grants:${year}`,
    async () => (await fetchTransparencyGrants(year)).data,
  );
  const { data: report, loading, retry } = snapshot;
  const failed = snapshot.error !== null && report === null;

  return (
    <ViewShell
      title={t('governance:transparencyGrantYearViewLabels.grantReportYear', {
        year,
      })}
      classes={{ root: 'px-0 pt-0 mx-auto max-w-3xl' }}
    >
      <PageBackLink
        to="/transparency"
        label={t('governance:transparencyGrantYearView.transparency')}
      />
      {loading ? (
        <PageLoading label={t('loading.loadingGrantReport')} />
      ) : failed ? (
        <PageError
          title={t(
            'governance:transparencyGrantYearViewLabels.couldNotLoadTheYear',
            {
              year,
            },
          )}
          onRetry={retry}
        />
      ) : !report ? (
        <PageEmpty
          title={t(
            'governance:transparencyGrantYearViewLabels.noGrantReportIsAvailable',
            {
              year,
            },
          )}
        />
      ) : (
        <section className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Stat
              label={t('governance:transparencyGrantYearView.total')}
              value={centsLabel(report.totalCents)}
            />
            <Stat
              label={t('governance:transparencyGrantYearView.grants')}
              value={String(report.grantCount)}
            />
            <Stat
              label={t('governance:transparencyGrantYearView.disbursed')}
              value={report.disbursedAt ? report.disbursedAt.slice(0, 10) : '—'}
            />
          </div>
          {report.grants.length === 0 ? (
            <PageEmpty title={t('empties.noGrantsThisYear')} />
          ) : (
            <DataTable>
              <DataTableHead>
                <DataTableRow>
                  <DataTableHeaderCell>
                    {t('governance:transparencyGrantYearView.publishedAs')}
                  </DataTableHeaderCell>
                  <DataTableHeaderCell>
                    {t('governance:transparencyGrantYearView.amount')}
                  </DataTableHeaderCell>
                  <DataTableHeaderCell>
                    {t('governance:transparencyGrantYearView.state')}
                  </DataTableHeaderCell>
                </DataTableRow>
              </DataTableHead>
              <DataTableBody>
                {report.grants.map((grant) => (
                  <DataTableRow
                    key={`${grant.publishedAs}-${grant.amountCents}`}
                  >
                    <DataTableCell>{grant.publishedAs}</DataTableCell>
                    <DataTableCell>
                      {centsLabel(grant.amountCents)}
                    </DataTableCell>
                    <DataTableCell className="text-foreground-secondary text-xs">
                      {grantStateLabel(grant.state)}
                    </DataTableCell>
                  </DataTableRow>
                ))}
              </DataTableBody>
            </DataTable>
          )}
        </section>
      )}
    </ViewShell>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-border bg-background rounded-lg border p-3">
      <div className="text-foreground-secondary text-[10px] tracking-wide uppercase">
        {label}
      </div>
      <div className="font-display mt-1 text-lg font-bold">{value}</div>
    </div>
  );
}
