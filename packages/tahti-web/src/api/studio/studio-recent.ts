import type { FetchMeta } from '../client';
import { isStudioMock, withMockFallback } from '../mode';
import { requestJson } from '../request-json';
import { MOCK_FAN_PAYOUT, MOCK_RECENT_SOUNDS } from './studio-recent-mock';

export type RecentSound = {
  id: string;
  title: string;
  durationSec: number | null;
  createdAt: string;
};

/** The artist's newest uploads (`GET /api/me/sound/recent`, two rows). */
export async function fetchRecentSounds(): Promise<{
  data: RecentSound[];
  meta: FetchMeta;
}> {
  if (isStudioMock()) {
    return {
      data: MOCK_RECENT_SOUNDS,
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const { data } = await requestJson<RecentSound[]>('/api/me/sound/recent');
    return { data: Array.isArray(data) ? data : [], meta: { source: 'api' } };
  } catch (err) {
    return withMockFallback<RecentSound[]>(
      err,
      () => [...MOCK_RECENT_SOUNDS],
      () => [],
    );
  }
}

/** Fan-subscription income paid out this month
 * (`GET /api/me/fan-sub-payouts/summary`, the dashboard's slim read). */
export async function fetchFanPayoutSummary(): Promise<{
  data: { thisMonthNetCents: number } | null;
  meta: FetchMeta;
}> {
  if (isStudioMock()) {
    return {
      data: { ...MOCK_FAN_PAYOUT },
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const { data } = await requestJson<{ thisMonthNetCents?: number }>(
      '/api/me/fan-sub-payouts/summary',
    );
    return {
      data: { thisMonthNetCents: data.thisMonthNetCents ?? 0 },
      meta: { source: 'api' },
    };
  } catch (err) {
    return withMockFallback<{ thisMonthNetCents: number } | null>(
      err,
      () => ({ ...MOCK_FAN_PAYOUT }),
      () => null,
    );
  }
}
