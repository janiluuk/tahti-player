import type { RecentSound } from './studio-recent';

/** Sample uploads for the anonymous Studio preview and offline demos. */
export const MOCK_RECENT_SOUNDS: RecentSound[] = [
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

export const MOCK_FAN_PAYOUT = { thisMonthNetCents: 1240 };
