import type { FetchMeta } from '../client';
import { isForceMock, withMockFallback } from '../mode';
import { requestJson } from '../request-json';

export type RecentSound = {
  id: string;
  title: string;
  durationSec: number | null;
  createdAt: string;
};

/** Sample uploads for the anonymous Studio preview and offline demos. */
const MOCK_RECENT_SOUNDS: RecentSound[] = [
  {
    id: 'arch-1',
    title: 'Midnight Broadcast',
    durationSec: 3600,
    createdAt: '2026-10-18T20:00:00.000Z',
  },
  {
    id: 'arch-2',
    title: 'Night Drive Sessions',
    durationSec: 2412,
    createdAt: '2026-10-14T19:30:00.000Z',
  },
];

const MOCK_FAN_PAYOUT = { thisMonthNetCents: 1240 };

/** The artist's newest uploads (`GET /api/me/sound/recent`, two rows). */
export async function fetchRecentSounds(): Promise<{
  data: RecentSound[];
  meta: FetchMeta;
}> {
  if (isForceMock()) {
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
  if (isForceMock()) {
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
