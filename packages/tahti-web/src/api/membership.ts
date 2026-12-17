import { webT } from '../lib/webT';
import { requestJson } from './client-request';
import {
  issueMockVerification,
  mockAccountNeedsVerification,
} from './lazy-mock/mock-mailbox';
import { mockFixture } from './lazy-mock/mock-overrides';
import {
  listMockPurchases,
  listMockSubscriptions,
  mockCancelSubscription,
} from './lazy-mock/mock-session';
import { apiErrorMeta, isForceMock, type FetchMeta } from './mode';
import type {
  FanSubscriptionRow,
  MembershipStatus,
  PurchaseRow,
} from './types';

async function getJson<T>(path: string): Promise<T> {
  const { data } = await requestJson<T>(path);
  return data;
}

export async function fetchMembership(): Promise<{
  data: MembershipStatus | null;
  meta: FetchMeta;
}> {
  if (isForceMock()) {
    return {
      data: mockFixture('membership', {
        status: 'ACTIVE',
        isMember: true,
        memberNumber: 42,
        memberSince: '2025-01-01T00:00:00.000Z',
        tier: 'ARTIST',
        priceCents: 4000,
        emailVerified: true,
      }),
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const data = await getJson<MembershipStatus>('/api/me/membership');
    return { data, meta: { source: 'api' } };
  } catch (err) {
    return { data: null, meta: apiErrorMeta(err) };
  }
}

export async function startMembershipCheckout(opts?: {
  successPath?: string;
  cancelPath?: string;
}): Promise<
  | { ok: true; checkoutUrl: string }
  | { ok: true; activated: true; memberNumber?: number }
  | { ok: false; error: string }
> {
  if (isForceMock()) {
    return {
      ok: true,
      activated: true,
      memberNumber: 99,
    };
  }
  try {
    const { data } = await requestJson<{
      checkoutUrl?: string | null;
      activated?: boolean;
      memberNumber?: number;
      error?: string;
    }>('/api/me/membership/checkout', {
      method: 'POST',
      body: JSON.stringify({
        successPath:
          opts?.successPath ?? '/settings/account?membership=success',
        cancelPath: opts?.cancelPath ?? '/signup/payment?membership=canceled',
      }),
    });
    if (data.checkoutUrl) {
      return { ok: true, checkoutUrl: data.checkoutUrl };
    }
    if (data.activated) {
      return {
        ok: true,
        activated: true,
        memberNumber: data.memberNumber,
      };
    }
    return {
      ok: false,
      error: data.error ?? webT()('membershipApiLeftovers.checkoutNoUrl'),
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : webT()('membershipApiLeftovers.checkoutFailed'),
    };
  }
}

/** POST /api/me/membership/portal — Stripe Customer Portal (receipts, payment method, cancel). */
export async function startMembershipPortal(): Promise<
  { ok: true; portalUrl: string } | { ok: false; error: string }
> {
  if (isForceMock()) {
    return { ok: true, portalUrl: 'https://billing.stripe.com/mock-session' };
  }
  try {
    const { data } = await requestJson<{ portalUrl?: string; error?: string }>(
      '/api/me/membership/portal',
      { method: 'POST' },
    );
    if (data.portalUrl) {
      return { ok: true, portalUrl: data.portalUrl };
    }
    return {
      ok: false,
      error: data.error ?? webT()('membershipApiLeftovers.portalNoUrl'),
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : webT()('membershipApiLeftovers.portalFailed'),
    };
  }
}

/** GET /api/v1/fansubs/portal — Stripe Customer Portal for the listener's
 * fan subscriptions (payment method, receipts). 400 without an active one. */
export async function startFanSubscriptionsPortal(): Promise<
  { ok: true; portalUrl: string } | { ok: false; error: string }
> {
  if (isForceMock()) {
    return { ok: true, portalUrl: 'https://billing.stripe.com/mock-session' };
  }
  try {
    const { data } = await requestJson<{ portalUrl?: string; error?: string }>(
      '/api/v1/fansubs/portal',
    );
    if (data.portalUrl) {
      return { ok: true, portalUrl: data.portalUrl };
    }
    return {
      ok: false,
      error: data.error ?? webT()('membershipApiLeftovers.portalNoUrl'),
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : webT()('membershipApiLeftovers.portalFailed'),
    };
  }
}

/** POST /api/auth/resend-verification — re-sends the email confirmation link.
 * Works signed out with only the address; the API answers the same message
 * whether or not the address has an unverified account. Needs
 * `hcaptchaToken` when the API enforces hCaptcha. */
export async function resendVerificationEmail(
  email: string,
  hcaptchaToken?: string,
): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  if (isForceMock()) {
    if (mockAccountNeedsVerification(email)) {
      issueMockVerification(email);
    }
    return {
      ok: true,
      message: webT()('membershipApiLeftovers.mockVerificationSent'),
    };
  }
  try {
    const { data } = await requestJson<{ message?: string; error?: string }>(
      '/api/auth/resend-verification',
      { method: 'POST', body: JSON.stringify({ email, hcaptchaToken }) },
    );
    return {
      ok: true,
      message:
        data.message ?? webT()('membershipApiLeftovers.verificationSent'),
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : webT()('membershipApiLeftovers.resendFailed'),
    };
  }
}

export async function requestAccountDeletion(
  reason: string,
): Promise<{ ok: true; ticketId: string } | { ok: false; error: string }> {
  if (isForceMock()) {
    return { ok: true, ticketId: 'mock-deletion-001' };
  }
  try {
    const { data } = await requestJson<{ ticketId: string }>(
      '/api/me/account/deletion-request',
      { method: 'POST', body: JSON.stringify({ reason }) },
    );
    return { ok: true, ticketId: data.ticketId };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : webT()('membershipApiLeftovers.deletionFailed'),
    };
  }
}

export async function fetchMySubscriptions(): Promise<{
  data: FanSubscriptionRow[];
  meta: FetchMeta;
}> {
  if (isForceMock()) {
    return {
      data: listMockSubscriptions(),
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const data = await getJson<FanSubscriptionRow[]>('/api/me/subscriptions');
    return { data, meta: { source: 'api' } };
  } catch (err) {
    return { data: [], meta: apiErrorMeta(err) };
  }
}

export async function fetchMyPurchases(): Promise<{
  data: PurchaseRow[];
  meta: FetchMeta;
}> {
  if (isForceMock()) {
    return {
      data: listMockPurchases(),
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const data = await getJson<PurchaseRow[]>('/api/me/purchases');
    return { data, meta: { source: 'api' } };
  } catch (err) {
    return { data: [], meta: apiErrorMeta(err) };
  }
}

/** Cancels at the end of the current billing period: the row turns
 * CANCELED with `canceledAt` set and access runs until `currentPeriodEnd`. */
export async function cancelMySubscription(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isForceMock()) {
    const row = mockCancelSubscription(id);
    if (!row) {
      return {
        ok: false,
        error: webT()('membershipApiLeftovers.subscriptionNotFound'),
      };
    }
    return { ok: true };
  }
  try {
    await requestJson(
      `/api/me/subscriptions/${encodeURIComponent(id)}/cancel`,
      { method: 'POST' },
    );
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : webT()('membershipApiLeftovers.cancelFailed'),
    };
  }
}

export type MembershipInvoice = {
  id: string;
  number: string | null;
  status: string | null;
  amountPaidCents: number;
  currency: string;
  created: string;
  hostedInvoiceUrl: string | null;
  invoicePdf: string | null;
};

export function formatInvoiceAmount(cents: number, currency: string): string {
  try {
    return new Intl.NumberFormat('fi-FI', {
      style: 'currency',
      currency: currency.toUpperCase(),
    }).format(cents / 100);
  } catch {
    return `${(cents / 100).toFixed(2)} ${currency.toUpperCase()}`;
  }
}

export async function fetchMembershipInvoices(): Promise<
  { ok: true; invoices: MembershipInvoice[] } | { ok: false; error: string }
> {
  if (isForceMock()) {
    return {
      ok: true,
      invoices: [
        {
          id: 'in_mock_1',
          number: 'TAHTI-0042',
          status: 'paid',
          amountPaidCents: 4000,
          currency: 'eur',
          created: '2026-01-02T10:00:00.000Z',
          hostedInvoiceUrl: null,
          invoicePdf: null,
        },
      ],
    };
  }
  try {
    const data = await getJson<{ invoices: MembershipInvoice[] }>(
      '/api/me/invoices',
    );
    return { ok: true, invoices: data.invoices };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : webT()('membershipApiLeftovers.invoicesFailed'),
    };
  }
}
