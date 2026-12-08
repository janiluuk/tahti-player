import type { MyContentReport } from './content-reports';

export const MOCK_MY_REPORTS: MyContentReport[] = [
  {
    id: 'rep-mine-1',
    targetType: 'CHANNEL',
    targetLabel: 'aurora-static-official',
    targetUrl: '/channel/aurora-static-official',
    reason: 'IMPERSONATION',
    status: 'REVIEWING',
    createdAt: '2026-12-05T10:00:00.000Z',
    resolvedAt: null,
  },
  {
    id: 'rep-mine-2',
    targetType: 'SOUND_ITEM',
    targetLabel: 'Night Drive (copy)',
    targetUrl: '/t/arch-sub-9',
    reason: 'COPYRIGHT',
    status: 'ACTIONED',
    createdAt: '2026-11-20T08:00:00.000Z',
    resolvedAt: '2026-11-21T09:30:00.000Z',
  },
];

export const MOCK_ABOUT_ME: MyContentReport[] = [
  {
    id: 'rep-about-1',
    targetType: 'SOUND_ITEM',
    targetLabel: 'Night Drive',
    targetUrl: '/t/arch-sub-1',
    reason: 'COPYRIGHT',
    status: 'DISMISSED',
    createdAt: '2026-11-02T08:00:00.000Z',
    resolvedAt: '2026-11-03T12:00:00.000Z',
  },
];
