import {
  CalendarCheckIcon,
  CircleDollarSignIcon,
  Clock3Icon,
  DownloadIcon,
  UsersIcon,
} from 'lucide-react';
import type { FC, ReactNode } from 'react';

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
} from '@tahti-player/ui';

import type { FanPayoutStats } from '../api/revenue';
import { dateLocaleTag, formatEuros } from '../lib/locale';
import type { RevenueOrderRow } from '../lib/revenueOrders';
import { ListingDate } from './ListingDate';
import { PageEmpty } from './PageStates';

type FanSubscriptionStatsProps = {
  stats: FanPayoutStats;
  orders: RevenueOrderRow[];
  exportUrl?: string;
  footnote?: ReactNode;
};

function payoutStateColor(
  state: string,
): 'green' | 'orange' | 'red' | 'secondary' {
  if (state === 'PAID' || state === 'COMPLETED') {
    return 'green';
  }
  if (state === 'FAILED') {
    return 'red';
  }
  if (state === 'PENDING' || state === 'PROCESSING') {
    return 'orange';
  }
  return 'secondary';
}

const FanStat: FC<{
  label: string;
  value: string;
  icon: typeof UsersIcon;
}> = ({ label, value, icon: Icon }) => (
  <div
    role="group"
    aria-label={`${label}: ${value}`}
    className="border-border bg-background flex max-w-full min-w-0 flex-col gap-2 overflow-hidden rounded-lg border p-3"
  >
    <span className="text-foreground-secondary flex min-w-0 items-center gap-2 text-[11px] font-semibold tracking-wide break-words uppercase">
      <Icon size={14} aria-hidden className="text-primary-strong shrink-0" />
      {label}
    </span>
    <strong className="font-display text-2xl font-extrabold tabular-nums">
      {value}
    </strong>
  </div>
);

export const FanSubscriptionStats: FC<FanSubscriptionStatsProps> = ({
  stats,
  orders,
  exportUrl,
  footnote,
}) => {
  const { t } = useTranslation(['web', 'studio']);
  return (
    <section
      aria-label={t('studio:fanSubStats.fanSubscriptionSummary')}
      className="@container flex max-w-full min-w-0 flex-col gap-4"
    >
      <div
        data-tour-id="revenue-stats"
        data-testid="fan-order-stats"
        className="grid min-w-0 grid-cols-1 gap-2 @[16rem]:grid-cols-2 @xl:grid-cols-[repeat(4,minmax(0,1fr))]"
      >
        <FanStat
          label={t('studio:fanSubStats.activeSubscribers')}
          value={stats.activeSubscribers.toLocaleString(dateLocaleTag())}
          icon={UsersIcon}
        />
        <FanStat
          label={t('studio:fanSubStats.thisMonth')}
          value={formatEuros(stats.thisMonthNetCents)}
          icon={CircleDollarSignIcon}
        />
        <FanStat
          label={t('studio:fanSubStats.paidOutYtd')}
          value={formatEuros(stats.paidYtdNetCents)}
          icon={CalendarCheckIcon}
        />
        <FanStat
          label={t('studio:fanSubStats.pendingPayouts')}
          value={stats.pending.toLocaleString(dateLocaleTag())}
          icon={Clock3Icon}
        />
      </div>

      <div className="text-foreground-secondary flex flex-wrap items-center justify-between gap-2 text-xs">
        <p>
          {t('studio:fanSubStats.paidLast30Days', {
            count: stats.paidLast30Days,
          })}
          {' · '}
          {stats.failed > 0 ? (
            <span className="text-accent-red-strong">
              {t('studio:fanSubStats.failedPayouts', { count: stats.failed })}
            </span>
          ) : (
            t('studio:fanSubStats.noFailedPayouts')
          )}
        </p>
        {exportUrl ? (
          <a
            href={exportUrl}
            className="text-foreground inline-flex items-center gap-1.5 font-semibold underline-offset-2 hover:underline"
          >
            <DownloadIcon size={14} aria-hidden />
            {t('studio:fanSubStats.exportSubscribers')}
          </a>
        ) : null}
      </div>

      <div data-tour-id="revenue-orders" data-testid="fan-order-list">
        <h3 className="mb-2 text-sm font-bold">
          {t('studio:fanSubStats.payoutHistory')}
        </h3>
        <HorizontalScroll label={t('studio:fanSubStats.payoutHistory')}>
          <DataTable className="min-w-[520px]">
            <DataTableHead>
              <DataTableRow>
                <DataTableHeaderCell>
                  {t('studio:fanSubStats.date')}
                </DataTableHeaderCell>
                <DataTableHeaderCell>
                  {t('studio:fanSubStats.description')}
                </DataTableHeaderCell>
                <DataTableHeaderCell>
                  {t('studio:fanSubStats.gross')}
                </DataTableHeaderCell>
                <DataTableHeaderCell>
                  {t('studio:fanSubStats.netToYou')}
                </DataTableHeaderCell>
                <DataTableHeaderCell>
                  {t('studio:fanSubStats.state')}
                </DataTableHeaderCell>
              </DataTableRow>
            </DataTableHead>
            <DataTableBody>
              {orders.length === 0 ? (
                <DataTableRow>
                  <DataTableCell colSpan={5} className="py-4">
                    <PageEmpty title={t('empties.noPayouts')} />
                  </DataTableCell>
                </DataTableRow>
              ) : (
                orders.map((order) => (
                  <DataTableRow key={order.id}>
                    <DataTableCell className="text-foreground-secondary">
                      <ListingDate value={order.date.toISOString()} />
                    </DataTableCell>
                    <DataTableCell className="min-w-44 font-medium">
                      {order.description}
                    </DataTableCell>
                    <DataTableCell className="tabular-nums">
                      {order.grossCents == null
                        ? '—'
                        : formatEuros(order.grossCents)}
                    </DataTableCell>
                    <DataTableCell className="font-semibold tabular-nums">
                      {order.state === 'PENDING'
                        ? '—'
                        : formatEuros(order.netCents)}
                    </DataTableCell>
                    <DataTableCell>
                      <Badge
                        variant="pill"
                        color={payoutStateColor(order.state)}
                      >
                        {t(`studio:fanSubStats.states.${order.state}`, {
                          defaultValue: order.state,
                        })}
                      </Badge>
                    </DataTableCell>
                  </DataTableRow>
                ))
              )}
            </DataTableBody>
          </DataTable>
        </HorizontalScroll>
        {footnote ? (
          <p className="text-foreground-secondary mt-3 text-xs">{footnote}</p>
        ) : null}
      </div>
    </section>
  );
};
