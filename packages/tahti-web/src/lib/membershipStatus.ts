import { i18n } from '@tahti-player/i18n';

import type { MembershipStatus } from '../api/types';

const RAW_LABEL_KEYS = {
  PENDING_EMAIL: 'web:membershipStatus.pendingEmail',
  PENDING_PAYMENT: 'web:membershipStatus.pendingPayment',
  ACTIVE: 'web:membershipStatus.active',
  SUSPENDED: 'web:membershipStatus.suspended',
  RESIGNED: 'web:membershipStatus.resigned',
} as const;

/**
 * Membership settings shouldn't leak the raw backend enum (e.g.
 * `PENDING_EMAIL`) — a member who is demonstrably already using their
 * account (verified email or otherwise marked a member) reads as "Active"
 * regardless of what the status column says; anything else falls back to
 * a human-readable version of the raw status.
 */
export function membershipStatusLabel(
  membership: Pick<MembershipStatus, 'status' | 'isMember' | 'emailVerified'>,
): string {
  if (membership.isMember || membership.emailVerified) {
    return i18n.t('web:membershipStatus.active');
  }
  return Object.hasOwn(RAW_LABEL_KEYS, membership.status)
    ? i18n.t(RAW_LABEL_KEYS[membership.status as keyof typeof RAW_LABEL_KEYS])
    : membership.status;
}
