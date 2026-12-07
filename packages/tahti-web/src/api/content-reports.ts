import { i18n } from '@tahti-player/i18n';

import type { FetchMeta } from './client';
import { getJson } from './http';
import { failMeta, isForceMock } from './mode';
import { requestJson } from './request-json';

export type ContentReportTarget =
  | 'SOUND_ITEM'
  | 'RELEASE'
  | 'CHANNEL'
  | 'COLLECTION'
  | 'COMMENT'
  | 'DISCUSSION_POST';

export type ContentReportReason =
  | 'COPYRIGHT'
  | 'IMPERSONATION'
  | 'HARASSMENT'
  | 'SPAM'
  | 'ILLEGAL_CONTENT'
  | 'OTHER';

export type ContentReportStatus =
  'OPEN' | 'REVIEWING' | 'ACTIONED' | 'DISMISSED';

/** A report and where it stands. Never who filed it or the board's note. */
export type MyContentReport = {
  id: string;
  targetType: ContentReportTarget | 'MOTION_COMMENT';
  targetLabel: string | null;
  targetUrl: string | null;
  reason: ContentReportReason;
  status: ContentReportStatus;
  createdAt: string;
  resolvedAt: string | null;
};

/** Flag something for the board's moderation queue. No account needed. */
export async function submitContentReport(input: {
  targetType: ContentReportTarget;
  targetId: string;
  reason: ContentReportReason;
  details?: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isForceMock()) {
    return { ok: true };
  }
  const { details, ...target } = input;
  try {
    await requestJson('/api/v1/reports', {
      method: 'POST',
      body: JSON.stringify({
        ...target,
        ...(details?.trim() ? { details: details.trim() } : {}),
      }),
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('web:batch52.couldNotSendReport'),
    };
  }
}

const MOCK_MY_REPORTS: MyContentReport[] = [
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

const MOCK_ABOUT_ME: MyContentReport[] = [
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

async function fetchReports(
  path: string,
  mock: MyContentReport[],
): Promise<{ data: MyContentReport[]; meta: FetchMeta }> {
  if (isForceMock()) {
    return { data: mock, meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' } };
  }
  try {
    const res = await getJson<{ reports: MyContentReport[] }>(path);
    return { data: res.reports, meta: { source: 'api' } };
  } catch (err) {
    return { data: [], meta: failMeta(err) };
  }
}

/** Reports the signed-in user filed. */
export function fetchMyReports() {
  return fetchReports('/api/me/reports', MOCK_MY_REPORTS);
}

/** Reports about the signed-in artist's channel, tracks, releases and collections. */
export function fetchReportsAboutMe() {
  return fetchReports('/api/me/reports/about-me', MOCK_ABOUT_ME);
}
