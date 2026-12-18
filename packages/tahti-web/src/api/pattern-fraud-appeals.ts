import { webT } from '../lib/webT';
import type { FetchMeta } from './client';
import { getJson, mutate, sendJson } from './http';
import { failMeta, isStudioMock } from './mode';

/** What the daily download scan flagged; the same codes as the
 * PATTERN_FRAUD_FLAGGED notice. */
export const PATTERN_FRAUD_CODES = [
  'BATCH_ACCOUNTS',
  'EVEN_INTERVALS',
  'NETWORK_CLUSTERS',
  'RECIPROCAL_RINGS',
] as const;

export type PatternFraudCode = (typeof PATTERN_FRAUD_CODES)[number];

export type PatternFraudAppealStatus =
  'OPEN' | 'REVIEWING' | 'ACTIONED' | 'DISMISSED';

export type PatternFraudAppeal = {
  id: string;
  code: PatternFraudCode;
  body: string;
  status: PatternFraudAppealStatus;
  channelSlug?: string;
  resolutionNote: string | null;
  resolvedAt: string | null;
  createdAt: string;
};

export type AdminPatternFraudAppeal = PatternFraudAppeal & {
  artistUsername: string;
  artistDisplayName: string;
};

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

export function isPatternFraudCode(value: unknown): value is PatternFraudCode {
  return PATTERN_FRAUD_CODES.includes(value as PatternFraudCode);
}

export function isAppealClosed(status: PatternFraudAppealStatus): boolean {
  return status === 'ACTIONED' || status === 'DISMISSED';
}

let mockAppeals: AdminPatternFraudAppeal[] | null = null;

function mockState(): AdminPatternFraudAppeal[] {
  mockAppeals ??= [
    {
      id: 'appeal-mock-1',
      code: 'EVEN_INTERVALS',
      body: 'A radio show played the track and asked people to download it.',
      status: 'OPEN',
      channelSlug: 'demo',
      artistUsername: 'demo',
      artistDisplayName: 'Demo Artist',
      resolutionNote: null,
      resolvedAt: null,
      createdAt: '2026-12-01T10:00:00.000Z',
    },
  ];
  return mockAppeals;
}

const MOCK_META: FetchMeta = { source: 'mock', reason: 'VITE_FORCE_MOCK' };

/** The signed-in artist's appeals, newest first. */
export async function fetchMyPatternFraudAppeals(): Promise<{
  data: PatternFraudAppeal[];
  meta: FetchMeta;
}> {
  if (isStudioMock()) {
    return {
      data: mockState().filter((row) => row.artistUsername === 'demo'),
      meta: MOCK_META,
    };
  }
  try {
    const data = await getJson<{ appeals: PatternFraudAppeal[] }>(
      '/api/me/pattern-fraud-appeals',
    );
    return { data: data.appeals ?? [], meta: { source: 'api' } };
  } catch (err) {
    return { data: [], meta: failMeta(err) };
  }
}

export async function filePatternFraudAppeal(input: {
  code: PatternFraudCode;
  body: string;
}): Promise<Result<PatternFraudAppeal>> {
  const body = input.body.trim();
  if (isStudioMock()) {
    const created: AdminPatternFraudAppeal = {
      id: `appeal-mock-${Date.now()}`,
      code: input.code,
      body,
      status: 'OPEN',
      channelSlug: 'demo',
      artistUsername: 'demo',
      artistDisplayName: 'Demo Artist',
      resolutionNote: null,
      resolvedAt: null,
      createdAt: new Date().toISOString(),
    };
    mockState().unshift(created);
    return { ok: true, data: created };
  }
  try {
    const data = await sendJson<PatternFraudAppeal>(
      '/api/me/pattern-fraud-appeals',
      'POST',
      { code: input.code, body },
    );
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : webT()('apiErrors.failed'),
    };
  }
}

/** Board: appeals in one status (all when omitted), newest first. */
export async function fetchAdminPatternFraudAppeals(
  status?: PatternFraudAppealStatus,
): Promise<{ data: AdminPatternFraudAppeal[]; meta: FetchMeta }> {
  if (isStudioMock()) {
    return {
      data: mockState().filter((row) => !status || row.status === status),
      meta: MOCK_META,
    };
  }
  try {
    const qs = new URLSearchParams({ limit: '50' });
    if (status) {
      qs.set('status', status);
    }
    const data = await getJson<{ appeals: AdminPatternFraudAppeal[] }>(
      `/api/admin/pattern-fraud-appeals?${qs.toString()}`,
    );
    return { data: data.appeals ?? [], meta: { source: 'api' } };
  } catch (err) {
    return { data: [], meta: failMeta(err) };
  }
}

export async function resolvePatternFraudAppeal(
  id: string,
  status: Exclude<PatternFraudAppealStatus, 'OPEN'>,
  resolutionNote?: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isStudioMock()) {
    const row = mockState().find((item) => item.id === id);
    if (row) {
      row.status = status;
      row.resolutionNote = resolutionNote ?? row.resolutionNote;
      row.resolvedAt = isAppealClosed(status) ? new Date().toISOString() : null;
    }
    return { ok: true };
  }
  return mutate(
    `/api/admin/pattern-fraud-appeals/${encodeURIComponent(id)}`,
    'PATCH',
    resolutionNote ? { status, resolutionNote } : { status },
  );
}
