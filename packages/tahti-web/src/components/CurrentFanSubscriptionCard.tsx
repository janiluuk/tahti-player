import { useTranslation } from '@tahti-player/i18n';
import { Button } from '@tahti-player/ui';

import type { FanSubscriptionRow } from '../api/types';
import {
  fanSubscriptionStatusLabel,
  isCanceledAtPeriodEnd,
} from '../lib/fanSubscriptionStatus';
import { useSettingsModalStore } from '../stores/settingsModalStore';
import { ListingDate } from './ListingDate';

function formatEur(cents: number) {
  return `€${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
}

export function CurrentFanSubscriptionCard({
  subscription,
}: {
  subscription: FanSubscriptionRow;
}) {
  const { t } = useTranslation(['web', 'account']);
  const periodEnd = subscription.currentPeriodEnd;
  return (
    <div
      className="border-border bg-background flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4"
      data-testid="current-fan-subscription"
    >
      <div>
        <div className="font-display text-lg font-bold">
          {t('account:currentFanSubscriptionCardText.subscribedTo', {
            tier: subscription.tierName,
          })}
        </div>
        <div className="text-foreground-secondary text-sm">
          {t('account:currentFanSubscriptionCardText.perMonth', {
            amount: formatEur(subscription.amountCents),
          })}
          {periodEnd ? (
            isCanceledAtPeriodEnd(subscription) ? (
              `, ${fanSubscriptionStatusLabel(subscription)}`
            ) : (
              <>
                , {t('account:currentFanSubscriptionCardText.renews')}{' '}
                <ListingDate value={periodEnd} />
              </>
            )
          ) : null}
        </div>
      </div>
      <Button
        size="sm"
        variant="secondary"
        onClick={() =>
          useSettingsModalStore
            .getState()
            .open('account', undefined, undefined, 'subscriptions')
        }
      >
        {t('account:currentFanSubscriptionCardText.manageSubscription')}
      </Button>
    </div>
  );
}
