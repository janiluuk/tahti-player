import { Link } from '@tanstack/react-router';
import { RotateCcwIcon } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

import { useTranslation, type TFunction } from '@tahti-player/i18n';
import { Badge, Button, InlineError, Select } from '@tahti-player/ui';

import {
  fetchFanSubPayouts,
  retryFanSubPayout,
  type AdminFanSubPayout,
  type AdminFanSubPayoutState,
} from '../../../api/admin';
import { ListingDate } from '../../../components/ListingDate';
import {
  PageEmpty,
  PageError,
  PageLoading,
} from '../../../components/PageStates';
import { StudioPanel } from '../../../components/StudioPanel';

function payoutFilters(t: TFunction<['web', 'admin']>) {
  return [
    { id: '', label: t('admin:adminCoopText.pendingAndFailed') },
    { id: 'FAILED', label: t('admin:adminCoopText.failed') },
    { id: 'PENDING', label: t('admin:adminCoopText.pending') },
  ];
}

function formatEur(cents: number): string {
  return `€${(cents / 100).toLocaleString('fi-FI', { minimumFractionDigits: 2 })}`;
}

function PayoutPeriod({ payout }: { payout: AdminFanSubPayout }) {
  return (
    <>
      <ListingDate value={payout.forPeriodStart} />
      {' – '}
      <ListingDate value={payout.forPeriodEnd} />
    </>
  );
}

export function FanSubPayoutQueue({ onChanged }: { onChanged?: () => void }) {
  const { t } = useTranslation(['web', 'admin']);
  const [state, setState] = useState<'' | AdminFanSubPayoutState>('');
  const [rows, setRows] = useState<AdminFanSubPayout[] | null>(null);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [retrying, setRetrying] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    void fetchFanSubPayouts(state || undefined).then((result) => {
      if (cancelled) {
        return;
      }
      setRows(result.data?.payouts ?? null);
      setTotal(result.data?.total ?? 0);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [state]);

  useEffect(() => load(), [load]);

  const retry = async (payout: AdminFanSubPayout) => {
    setRetrying(payout.id);
    setError(null);
    const result = await retryFanSubPayout(payout.id);
    setRetrying(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    load();
    onChanged?.();
  };

  return (
    <StudioPanel
      title={t('admin:fanSubPayoutQueue.payoutQueue')}
      description={t(
        'admin:fanSubPayoutQueue.fanSubscriptionPayoutsWaitingFor',
      )}
      action={
        <Select
          label={t('admin:fanSubPayoutQueue.show')}
          value={state}
          onValueChange={(value) =>
            setState(value as '' | AdminFanSubPayoutState)
          }
          options={payoutFilters(t)}
        />
      }
    >
      {error ? <InlineError className="mb-3">{error}</InlineError> : null}
      {loading && !rows ? (
        <PageLoading label={t('admin:loading.loadingPayouts')} />
      ) : !rows ? (
        <PageError
          title={t('admin:loadErrors.couldnTLoadPayouts')}
          onRetry={() => void load()}
        />
      ) : rows.length === 0 ? (
        <PageEmpty title={t('admin:empties.nothingToPayOut')} />
      ) : (
        <>
          <ul
            className="divide-border divide-y text-sm"
            data-testid="payout-queue"
          >
            {rows.map((payout) => (
              <li
                key={payout.id}
                className="flex flex-wrap items-center justify-between gap-3 py-2"
              >
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2">
                    <Link
                      to="/u/$username"
                      params={{ username: payout.artistUsername }}
                      className="relative font-semibold hover:underline pointer-coarse:before:absolute pointer-coarse:before:-inset-x-1 pointer-coarse:before:-inset-y-3 pointer-coarse:before:content-['']"
                    >
                      {payout.artistDisplayName}
                    </Link>
                    <Badge
                      variant="pill"
                      color={payout.state === 'FAILED' ? 'red' : 'orange'}
                    >
                      {payout.state === 'FAILED'
                        ? t('admin:fanSubPayoutQueueStates.failed')
                        : t('admin:fanSubPayoutQueueStates.pending')}
                    </Badge>
                  </span>
                  <span className="text-foreground-secondary block text-xs">
                    {t('admin:fanSubPayoutQueueBatch33.from', {
                      name: payout.subscriberDisplayName,
                    })}{' '}
                    · <PayoutPeriod payout={payout} />
                  </span>
                </span>
                <span className="flex items-center gap-3">
                  <span className="font-semibold tabular-nums">
                    {formatEur(payout.netToArtistCents)}
                  </span>
                  {payout.state === 'FAILED' ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={retrying !== null}
                      aria-label={t(
                        'admin:fanSubPayoutQueueLabels.retryPayoutToArtistdisplayname',
                        { artistDisplayName: payout.artistDisplayName },
                      )}
                      onClick={() => void retry(payout)}
                    >
                      <RotateCcwIcon size={14} aria-hidden className="mr-1.5" />
                      {retrying === payout.id
                        ? t('admin:fanSubPayoutQueueStates.retrying')
                        : t('admin:fanSubPayoutQueueStates.retry')}
                    </Button>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
          {total > rows.length ? (
            <p className="text-foreground-secondary mt-2 text-xs">
              {t('admin:fanSubPayoutQueueBatch33.showingNewest', {
                shown: rows.length,
                total,
              })}
            </p>
          ) : null}
        </>
      )}
    </StudioPanel>
  );
}
