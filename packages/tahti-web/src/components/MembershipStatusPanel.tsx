import { useState } from 'react';

import { i18n, useTranslation } from '@tahti-player/i18n';
import { Alert, Badge, Box, Button, InlineError } from '@tahti-player/ui';

import {
  resendVerificationEmail,
  startMembershipCheckout,
  startMembershipPortal,
} from '../api/client';
import type { MembershipStatus } from '../api/types';
import { membershipStatusLabel } from '../lib/membershipStatus';
import { assignStripeRedirectUrl } from '../lib/stripeRedirect';
import { ListingDate } from './ListingDate';

function euros(cents: number): string {
  return `€${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
}

/**
 * Ported from the studio dashboard's MembershipPanel
 * (apps/web/src/app/dashboard/membership-panel.tsx) — same states and
 * actions (pay, manage billing, resend verification), rebuilt on
 * tahti-web's own API client and design system rather than Next.js server
 * actions. Replaces the read-only membership `<dl>` that used to sit in
 * AccountView's Membership tab.
 */
export function MembershipStatusPanel({
  membership,
  userEmail,
  onChange,
}: {
  membership: MembershipStatus;
  userEmail: string;
  onChange: () => void;
}) {
  const { t } = useTranslation(['web', 'settings']);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resendBusy, setResendBusy] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);

  function pay() {
    setError(null);
    setMessage(null);
    setBusy(true);
    void startMembershipCheckout({
      successPath: '/settings/account?membership=success',
      cancelPath: '/settings/account?membership=canceled',
    }).then((res) => {
      setBusy(false);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      if ('checkoutUrl' in res && res.checkoutUrl) {
        if (!assignStripeRedirectUrl(res.checkoutUrl)) {
          setError(i18n.t('web:batch52.checkoutNotStripe'));
        }
        return;
      }
      if ('activated' in res && res.activated) {
        setMessage(
          res.memberNumber != null
            ? t('settings:membershipStatusPanelBatch35.activatedWithNumber', {
                number: res.memberNumber,
              })
            : t('settings:membershipStatusPanelBatch35.activated'),
        );
        onChange();
      }
    });
  }

  function openPortal() {
    setError(null);
    setBusy(true);
    void startMembershipPortal().then((res) => {
      setBusy(false);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (!assignStripeRedirectUrl(res.portalUrl)) {
        setError(i18n.t('web:batch52.billingNotStripe'));
      }
    });
  }

  function resend() {
    setResendBusy(true);
    setResendMessage(null);
    void resendVerificationEmail(userEmail).then((res) => {
      setResendBusy(false);
      setResendMessage(res.ok ? res.message : res.error);
    });
  }

  if (membership.isMember) {
    const renewalDueAt = membership.renewalDueAt;

    return (
      <Box variant="tertiary" className="flex-col items-start gap-3">
        <Badge variant="pill" color="green">
          {t('settings:membershipStatusPanelBatch35.activeMember', {
            number: membership.memberNumber ?? '—',
          })}
        </Badge>
        <p className="text-foreground-secondary text-sm">
          {t('settings:membershipStatus.thankYouForSupportingThe')}
        </p>
        {membership.subscriptionMigrationRequired && (
          <Alert tone="warning" className="text-foreground">
            {t('settings:membershipStatus.yourMembershipUsesTheLegacy')}
          </Alert>
        )}
        {renewalDueAt &&
          !membership.hasStripeSubscription &&
          !membership.subscriptionMigrationRequired && (
            <p className="text-foreground-secondary text-sm">
              {t('settings:membershipStatus.renewalDueAround')}{' '}
              <ListingDate value={renewalDueAt} />
              {t('settings:membershipStatusPanelBatch35.renewalDueTail')}
            </p>
          )}
        {membership.hasStripeSubscription && renewalDueAt && (
          <p className="text-foreground-secondary text-sm">
            {t('settings:membershipStatus.nextRenewalAround')}{' '}
            <ListingDate value={renewalDueAt} />{' '}
            {t('settings:membershipStatusPanelBatch35.stripeSubscription')}
          </p>
        )}
        {error && <InlineError>{error}</InlineError>}
        {membership.hasStripeSubscription ? (
          <Button
            size="sm"
            variant="ghost"
            disabled={busy}
            onClick={openPortal}
          >
            {busy
              ? t('settings:membershipStatusPanelStates.opening')
              : t('settings:membershipStatusPanelStates.manageBilling')}
          </Button>
        ) : membership.subscriptionMigrationRequired ? (
          <Button size="sm" disabled={busy} onClick={pay}>
            {busy
              ? t('settings:membershipStatusPanelBatch35.processing')
              : t(
                  'settings:membershipStatusPanelBatch35.subscribeAutoRenewal',
                  {
                    price: euros(membership.priceCents ?? 0),
                  },
                )}
          </Button>
        ) : null}
      </Box>
    );
  }

  const lapsed = membership.status === 'SUSPENDED';
  const pendingEmail = membership.status === 'PENDING_EMAIL';

  return (
    <Box variant="warning" className="flex-col items-start gap-3">
      <div>
        <h3 className="font-display font-bold">
          {lapsed
            ? t('settings:membershipStatusPanelStates.renewYourMembership')
            : t('settings:membershipStatusPanelStates.completeYourMembership')}
        </h3>
        <p className="text-foreground-secondary mt-1 text-sm">
          {t('settings:membershipStatusPanelBatch35.intro', {
            price: euros(membership.priceCents ?? 0),
          })}
        </p>
      </div>
      <Badge
        variant="pill"
        color={lapsed ? 'red' : 'yellow'}
        data-testid="membership-status"
      >
        {membershipStatusLabel(membership)}
      </Badge>
      {lapsed && (
        <InlineError announce={false}>
          {t('settings:membershipStatus.yourMembershipLapsedRenewTo')}
        </InlineError>
      )}
      {pendingEmail && (
        <div className="flex flex-col gap-2">
          <InlineError announce={false}>
            {t('settings:membershipStatus.verifyYourEmailBeforeCompleting')}
          </InlineError>
          {resendMessage && <p className="text-sm">{resendMessage}</p>}
          <Button
            size="sm"
            variant="ghost"
            disabled={resendBusy}
            onClick={resend}
          >
            {resendBusy
              ? t('settings:membershipStatusPanelStates.sending')
              : t(
                  'settings:membershipStatusPanelStates.resendVerificationEmail',
                )}
          </Button>
        </div>
      )}
      {error && <InlineError>{error}</InlineError>}
      {message && <p className="text-sm">{message}</p>}
      <Button
        disabled={busy || !membership.emailVerified || pendingEmail}
        onClick={pay}
      >
        {busy
          ? t('settings:membershipStatusPanelBatch35.processing')
          : t('settings:membershipStatusPanelBatch35.payPerYear', {
              price: euros(membership.priceCents ?? 0),
            })}
      </Button>
    </Box>
  );
}
