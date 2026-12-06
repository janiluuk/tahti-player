import { SendIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button } from '@tahti-player/ui';

import {
  fetchDistributionStatus,
  type DistributionPlatformMode,
} from '../../../api/distribution';
import type {
  RevelatorBillingStatus,
  RevelatorRoyaltyReportRow,
} from '../../../api/studio-types';
import { ConfirmDialog } from '../../../components/ConfirmDialog';
import { ListingDate } from '../../../components/ListingDate';
import {
  PageEmpty,
  PageError,
  PageLoading,
} from '../../../components/PageStates';
import { dateLocaleTag } from '../../../lib/locale';
import { studioT } from '../../../lib/webT';
import { euros } from './distribution-helpers';

export function DeliveryTab({
  revelatorStatus,
  revelatorId,
  billing,
  busy,
  canSubmit,
  confirmSubmit,
  setConfirmSubmit,
  onSubmit,
  showRoyalties,
  royaltiesLoaded,
  royalties,
  royaltiesError = null,
  onRetryRoyalties,
  exportSubmitEnabled = true,
  exportProviderName = 'Revelator',
}: {
  revelatorStatus: string | null;
  revelatorId: string | null;
  billing: RevelatorBillingStatus | null;
  busy: boolean;
  canSubmit: boolean;
  confirmSubmit: boolean;
  setConfirmSubmit: (open: boolean) => void;
  onSubmit: () => void;
  showRoyalties: boolean;
  royaltiesLoaded: boolean;
  royalties: RevelatorRoyaltyReportRow[];
  royaltiesError?: string | null;
  onRetryRoyalties?: () => void;
  /** From `GET /api/me/export-plugins` capabilities.submit for revelator. */
  exportSubmitEnabled?: boolean;
  exportProviderName?: string;
}) {
  const [platforms, setPlatforms] = useState<DistributionPlatformMode[]>([]);
  const [platformsError, setPlatformsError] = useState<string | null>(null);
  const { t } = useTranslation(['web', 'studio']);
  const [platformsAttempt, setPlatformsAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void fetchDistributionStatus().then((result) => {
      if (!cancelled) {
        setPlatformsError(
          result.meta.source === 'api' ? (result.meta.reason ?? null) : null,
        );
        setPlatforms(result.data);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [platformsAttempt]);

  const stubPlatforms = platforms.filter((row) => row.mode === 'stub');
  const revelatorStub = stubPlatforms.some((row) => row.id === 'revelator');

  return (
    <div className="flex flex-col gap-3">
      {platformsError ? (
        <PageError
          title={t('studio:loadErrors.couldNotCheckPlatformStatus')}
          description={platformsError}
          onRetry={() => setPlatformsAttempt((n) => n + 1)}
        />
      ) : null}
      {stubPlatforms.length > 0 ? (
        <div
          role="status"
          className="border-accent-amber bg-accent-amber/10 text-foreground rounded-md border px-3 py-2 text-xs"
        >
          {t('studio:studioMoneyText.platformStubMode', {
            platforms: stubPlatforms
              .map((row) => `${row.label} (${row.detail})`)
              .join('; '),
          })}
        </div>
      ) : null}
      <p className="text-foreground-secondary text-xs">
        {t('studio:deliveryTab.submitsCatalogMetadataToRevelator')}
      </p>
      {revelatorStatus && (
        <p className="text-xs">
          {t('studio:studioMoneyText.status')}{' '}
          <strong>{revelatorStatus}</strong>
          {revelatorId && (
            <span className="text-foreground-secondary">
              {' '}
              {t('studio:studioMoneyText.revelatorId', { id: revelatorId })}
            </span>
          )}
        </p>
      )}
      {billing && !billing.paid && (
        <p className="text-foreground-secondary text-xs">
          {billing.feeCents === 0 && billing.studioIncludedRemaining != null
            ? t('studio:studioMoneyText.includedSlot', {
                count: billing.studioIncludedRemaining,
              })
            : t('studio:studioMoneyText.distributionFee', {
                fee: euros(billing.feeCents),
              })}
        </p>
      )}
      {billing?.paid && (
        <p className="text-foreground-secondary text-xs">
          {billing.waived ? (
            t('studio:studioMoneyText.feeWaived')
          ) : (
            <>
              {t('studio:studioMoneyText.feePaid')}
              {billing.distributionPaidAt ? (
                <>
                  {' '}
                  <ListingDate value={billing.distributionPaidAt} />
                </>
              ) : null}
            </>
          )}
        </p>
      )}
      <Button
        size="sm"
        className="self-start"
        disabled={busy || !canSubmit || revelatorStub || !exportSubmitEnabled}
        onClick={() => setConfirmSubmit(true)}
      >
        {!busy && <SendIcon size={14} aria-hidden className="mr-1.5" />}
        {busy
          ? t('studio:studioBatch30i.submitting')
          : !exportSubmitEnabled
            ? t('studio:studioBatch30i.providerUnavailable', {
                provider: exportProviderName,
              })
            : revelatorStub
              ? t('studio:studioBatch30i.providerStub', {
                  provider: exportProviderName,
                })
              : billing && !billing.paid && billing.feeCents > 0
                ? t('studio:studioBatch30i.payAndSubmit', {
                    fee: euros(billing.feeCents),
                  })
                : t('studio:studioBatch30i.submitTo', {
                    provider: exportProviderName,
                  })}
      </Button>

      <ConfirmDialog
        isOpen={confirmSubmit}
        title={t('studio:studioDistributionSubmit.title')}
        description={
          billing && !billing.paid && billing.feeCents > 0
            ? t('studio:studioDistributionSubmit.descriptionCheckout', {
                amount: euros(billing.feeCents),
              })
            : t('studio:studioDistributionSubmit.descriptionPaid')
        }
        confirmLabel={t('studio:studioDistributionSubmit.confirm')}
        onCancel={() => setConfirmSubmit(false)}
        onConfirm={() => {
          setConfirmSubmit(false);
          onSubmit();
        }}
      />

      {showRoyalties && (
        <div className="border-border border-t pt-3">
          <p className="mb-1 text-xs font-medium">
            {t('studio:deliveryTab.royaltyReports')}
          </p>
          {!royaltiesLoaded ? (
            <PageLoading label={t('loading.loading')} />
          ) : royaltiesError && royalties.length === 0 ? (
            <PageError
              title={t('studio:loadErrors.couldNotLoadRoyaltyReports')}
              description={royaltiesError}
              onRetry={onRetryRoyalties}
            />
          ) : royalties.length === 0 ? (
            <PageEmpty
              title={t('studio:empties.noReportsYet')}
              description={t('studio:empties.syncedMonthlyAfterDspDelivery')}
            />
          ) : (
            <ul className="divide-border divide-y text-xs">
              {royalties.map((row) => (
                <li
                  key={row.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-1.5"
                >
                  <span>{row.periodStart.slice(0, 7)}</span>
                  <span className="text-foreground-secondary">
                    {row.streams != null
                      ? studioT()('studio:statsCounts30j.streams', {
                          n: row.streams.toLocaleString(dateLocaleTag()),
                        })
                      : ''}
                    {euros(row.amountCents)} {row.currency}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
