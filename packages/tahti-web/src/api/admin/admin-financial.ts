import { i18n } from '@tahti-player/i18n';

import type { FetchMeta } from '../client';
import { apiBase, getJson, mutate } from '../http';
import { failMeta, isForceMock } from '../mode';

// ── Financial ───────────────────────────────────────────────────────────────

export type AdminLedgerEntry = {
  id: string;
  category: string;
  amountCents: number;
  description: string;
  externalRef?: string | null;
  periodStart?: string;
  periodEnd?: string;
  createdAt: string;
};

export type NewLedgerEntry = {
  category: string;
  amountCents: number;
  description: string;
  externalRef?: string;
  periodStart: string;
  periodEnd: string;
};

const OUTFLOW_CATEGORIES = new Set(['GRANT_DISBURSEMENT']);

export function isLedgerOutflow(category: string): boolean {
  return category.startsWith('COST_') || OUTFLOW_CATEGORIES.has(category);
}

export function validateLedgerEntry(entry: NewLedgerEntry): string | null {
  if (!Number.isInteger(entry.amountCents) || entry.amountCents <= 0) {
    return i18n.t('admin:adminApiErrors.enterTheAmountAsAPositive');
  }
  if (!entry.description.trim()) {
    return i18n.t('admin:adminApiErrors.addADescription');
  }
  if (!entry.periodStart || !entry.periodEnd) {
    return i18n.t('admin:adminApiErrors.setThePeriodTheEntryCovers');
  }
  if (entry.periodEnd < entry.periodStart) {
    return i18n.t('admin:adminApiErrors.thePeriodMustEndOnOr');
  }
  return null;
}

export type AdminFinancialOverview = {
  entries: AdminLedgerEntry[];
  activeFanSubCount: number;
  mrrCents: number;
  pendingPayouts: { count: number; totalNetCents: number };
  failedPayouts: { count: number; totalNetCents: number };
};

export const LEDGER_CATEGORIES = [
  'REVENUE_SUBSCRIPTION',
  'REVENUE_DISTRIBUTION',
  'REVENUE_GRANT_INBOUND',
  'REVENUE_DONATION',
  'COST_INFRASTRUCTURE',
  'COST_DISTRIBUTION_PASSTHROUGH',
  'COST_OPERATIONS',
  'COST_SALARY',
  'COST_AUDIT',
  'COST_PROFESSIONAL_SERVICES',
  'GRANT_DISBURSEMENT',
  'RESERVE_TRANSFER',
] as const;

function mockFinancialOverview(): AdminFinancialOverview {
  return {
    entries: [
      {
        id: 'ledg-1',
        category: 'REVENUE_SUBSCRIPTION',
        amountCents: 48200,
        description: 'Fan subscriptions — July settlement',
        createdAt: '2026-08-02T09:00:00.000Z',
      },
      {
        id: 'ledg-2',
        category: 'COST_INFRASTRUCTURE',
        amountCents: 21500,
        description: 'UpCloud + fiber — August',
        createdAt: '2026-08-01T09:00:00.000Z',
      },
      {
        id: 'ledg-3',
        category: 'COST_SALARY',
        amountCents: 180000,
        description: 'Ops contractor — August',
        createdAt: '2026-08-01T09:00:00.000Z',
      },
      {
        id: 'ledg-4',
        category: 'REVENUE_DONATION',
        amountCents: 12000,
        description: 'Member donation drive',
        createdAt: '2026-07-28T09:00:00.000Z',
      },
    ],
    activeFanSubCount: 214,
    mrrCents: 482000,
    pendingPayouts: { count: 3, totalNetCents: 61200 },
    failedPayouts: { count: 1, totalNetCents: 4200 },
  };
}

let mockFinancialState: AdminFinancialOverview | null = null;

export function ledgerYears(now = new Date(), count = 6): number[] {
  const current = now.getUTCFullYear();
  return Array.from({ length: count }, (_, index) => current - index);
}

export function adminLedgerExportCsvUrl(year: number): string {
  return `${apiBase()}/api/admin/ledger/export.csv?year=${year}`;
}

export async function fetchAdminFinancial(
  year = new Date().getUTCFullYear(),
): Promise<{
  data: AdminFinancialOverview | null;
  meta: FetchMeta;
}> {
  if (isForceMock()) {
    if (!mockFinancialState) {
      mockFinancialState = mockFinancialOverview();
    }
    return {
      data: mockFinancialState,
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const [ledgerRes, fansubsRes] = await Promise.all([
      getJson<
        (Omit<AdminLedgerEntry, 'amountCents'> & {
          amountCents: number | string;
        })[]
      >(`/api/admin/ledger?year=${year}`),
      getJson<{
        activeFanSubCount: number;
        mrrCents: number;
        pendingPayouts: { count: number; totalNetCents: number };
        failedPayouts: { count: number; totalNetCents: number };
      }>('/api/admin/fansubs/overview'),
    ]);
    return {
      data: {
        entries: ledgerRes.map((entry) => ({
          ...entry,
          amountCents: Number(entry.amountCents),
        })),
        ...fansubsRes,
      },
      meta: { source: 'api' },
    };
  } catch (err) {
    return { data: null, meta: failMeta(err) };
  }
}

export async function createLedgerEntry(
  entry: NewLedgerEntry,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const invalid = validateLedgerEntry(entry);
  if (invalid) {
    return { ok: false, error: invalid };
  }
  if (isForceMock()) {
    const row: AdminLedgerEntry = {
      id: `ledg-${Date.now()}`,
      ...entry,
      createdAt: new Date().toISOString(),
    };
    (mockFinancialState ?? mockFinancialOverview()).entries.unshift(row);
    return { ok: true };
  }
  return mutate('/api/admin/ledger', 'POST', {
    ...entry,
    description: entry.description.trim(),
    externalRef: entry.externalRef?.trim() || undefined,
  });
}

export type AdminFanSubPayoutState = 'PENDING' | 'FAILED';

export type AdminFanSubPayout = {
  id: string;
  state: AdminFanSubPayoutState | 'PAID';
  artistUserId: string;
  artistDisplayName: string;
  artistUsername: string;
  subscriberDisplayName: string;
  subscriberUsername: string;
  netToArtistCents: number;
  grossCents: number;
  forPeriodStart: string;
  forPeriodEnd: string;
  stripeTransferId: string | null;
  paidAt: string | null;
  createdAt: string;
};

let mockPayoutState: AdminFanSubPayout[] | null = null;

function mockPayouts(): AdminFanSubPayout[] {
  if (!mockPayoutState) {
    const base = {
      artistUserId: 'u1',
      artistDisplayName: 'DJ Moonlight',
      artistUsername: 'dj-moonlight',
      forPeriodStart: '2026-08-01T00:00:00.000Z',
      forPeriodEnd: '2026-09-01T00:00:00.000Z',
      stripeTransferId: null,
      paidAt: null,
      createdAt: '2026-09-01T06:00:00.000Z',
    };
    mockPayoutState = [
      {
        ...base,
        id: 'payout-failed-1',
        state: 'FAILED',
        subscriberDisplayName: 'Listener One',
        subscriberUsername: 'listener-one',
        netToArtistCents: 4200,
        grossCents: 5000,
      },
      {
        ...base,
        id: 'payout-pending-1',
        state: 'PENDING',
        subscriberDisplayName: 'Northern Lights',
        subscriberUsername: 'northern-lights',
        netToArtistCents: 20400,
        grossCents: 24000,
      },
    ];
  }
  return mockPayoutState;
}

export async function fetchFanSubPayouts(
  state?: AdminFanSubPayoutState,
): Promise<{
  data: { payouts: AdminFanSubPayout[]; total: number } | null;
  meta: FetchMeta;
}> {
  if (isForceMock()) {
    const payouts = mockPayouts().filter((row) =>
      state ? row.state === state : row.state !== 'PAID',
    );
    return {
      data: {
        payouts: payouts.map((row) => ({ ...row })),
        total: payouts.length,
      },
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const qs = new URLSearchParams({ limit: '100' });
    if (state) {
      qs.set('state', state);
    }
    const data = await getJson<{ total: number; payouts: AdminFanSubPayout[] }>(
      `/api/admin/fansubs/payouts?${qs.toString()}`,
    );
    return {
      data: { payouts: data.payouts ?? [], total: data.total ?? 0 },
      meta: { source: 'api' },
    };
  } catch (err) {
    return { data: null, meta: failMeta(err) };
  }
}

export function retryFanSubPayout(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isForceMock()) {
    const row = mockPayouts().find((payout) => payout.id === id);
    if (!row || row.state !== 'FAILED') {
      return Promise.resolve({
        ok: false,
        error: i18n.t('web:batch58.onlyFailedPayouts'),
      });
    }
    row.state = 'PENDING';
    return Promise.resolve({ ok: true });
  }
  return mutate(
    `/api/admin/fansubs/payouts/${encodeURIComponent(id)}/retry`,
    'POST',
  );
}

export type AdminLegacyMember = {
  id: string;
  memberNumber: number | null;
  displayName: string;
  email: string;
  username: string;
  memberSince: string | null;
};

export async function fetchLegacyMembers(): Promise<
  { ok: true; data: AdminLegacyMember[] } | { ok: false; error: string }
> {
  if (isForceMock()) {
    return {
      ok: true,
      data: [
        {
          id: 'lm-1',
          memberNumber: 7,
          displayName: 'Aino Virtanen',
          email: 'aino@example.fi',
          username: 'aino',
          memberSince: '2024-03-01T00:00:00.000Z',
        },
      ],
    };
  }
  try {
    const data = await getJson<AdminLegacyMember[]>(
      '/api/admin/members/legacy-subscriptions',
    );
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('admin:adminApiErrors.couldNotLoadMembers'),
    };
  }
}

export type AdminFanSubArtist = {
  artistUserId: string;
  displayName: string;
  username: string;
  activeSubscriberCount: number;
  mrrCents: number;
  totalPaidCents: number;
  stripeConnectChargesEnabled: boolean;
  stripeConnectAccountId: string | null;
};

function mockFanSubArtists(): AdminFanSubArtist[] {
  return [
    {
      artistUserId: 'u1',
      displayName: 'DJ Moonlight',
      username: 'dj-moonlight',
      activeSubscriberCount: 12,
      mrrCents: 6000,
      totalPaidCents: 42600,
      stripeConnectChargesEnabled: true,
      stripeConnectAccountId: 'acct_mock_1',
    },
    {
      artistUserId: 'u2',
      displayName: 'Northern Lights',
      username: 'northern-lights',
      activeSubscriberCount: 3,
      mrrCents: 1500,
      totalPaidCents: 0,
      stripeConnectChargesEnabled: false,
      stripeConnectAccountId: null,
    },
  ];
}

export async function fetchFanSubArtists(): Promise<{
  data: AdminFanSubArtist[] | null;
  meta: FetchMeta;
}> {
  if (isForceMock()) {
    return {
      data: mockFanSubArtists(),
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const data = await getJson<AdminFanSubArtist[]>(
      '/api/admin/fansubs/by-artist',
    );
    return { data: Array.isArray(data) ? data : [], meta: { source: 'api' } };
  } catch (err) {
    return { data: null, meta: failMeta(err) };
  }
}
