import { webT } from '../lib/webT';
import type { FetchMeta } from './client';
import {
  allowMockFallback,
  apiErrorMeta,
  isStudioMock,
  mockFallbackMeta,
} from './mode';
import { requestJson } from './request-json';

export type FanTierRow = {
  id: string;
  name: string;
  amountCents: number;
  description?: string | null;
  perks?: string[] | null;
  active?: boolean;
};

/** Active tier as listed on an artist's public profile; `description` and
 * `perks` are absent from older API builds. */
export type PublicFanTier = Omit<FanTierRow, 'active'>;

let mockTiers: FanTierRow[] = [
  {
    id: 'tier-mock-1',
    name: 'Supporter',
    amountCents: 500,
    description: 'Mock fan tier',
    perks: ['FAN_CHAT', 'FAN_NEWSLETTER'],
    active: true,
  },
];

export async function fetchMyFanTiers(): Promise<{
  data: FanTierRow[];
  meta: FetchMeta;
}> {
  if (isStudioMock()) {
    return {
      data: mockTiers.map((t) => ({ ...t })),
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const { data } = await requestJson<FanTierRow[]>('/api/me/fan-tiers');
    return { data: Array.isArray(data) ? data : [], meta: { source: 'api' } };
  } catch (err) {
    if (allowMockFallback()) {
      return {
        data: mockTiers.map((t) => ({ ...t })),
        meta: mockFallbackMeta(err),
      };
    }
    return { data: [], meta: apiErrorMeta(err) };
  }
}

export async function createFanTier(input: {
  name: string;
  amountCents: number;
  description?: string;
  perks?: string[];
}): Promise<{ ok: true; data?: FanTierRow } | { ok: false; error: string }> {
  if (isStudioMock()) {
    const row: FanTierRow = {
      id: `tier-mock-${Date.now()}`,
      name: input.name,
      amountCents: input.amountCents,
      description: input.description ?? null,
      perks: input.perks ?? [],
      active: true,
    };
    mockTiers = [row, ...mockTiers];
    return { ok: true, data: row };
  }
  try {
    const { data } = await requestJson<FanTierRow>('/api/me/fan-tiers', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : webT()('apiErrors.createFailed'),
    };
  }
}

export async function setFanTierActive(
  id: string,
  active: boolean,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isStudioMock()) {
    mockTiers = mockTiers.map((t) => (t.id === id ? { ...t, active } : t));
    return { ok: true };
  }
  try {
    await requestJson(`/api/me/fan-tiers/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ active }),
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : webT()('apiErrors.updateFailed'),
    };
  }
}
