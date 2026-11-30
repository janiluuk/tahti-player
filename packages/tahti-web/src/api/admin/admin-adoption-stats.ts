import { getJson } from '../http';
import { isForceMock } from '../mode';

export type AdminDailyPoint = { date: string; count: number };

type PeriodCount = {
  total: number;
  last7d: number;
  previous7d: number;
  period: number;
  previousPeriod: number;
};

export type AdminAdoptionStats = {
  days: number;
  registrations: PeriodCount & { series: AdminDailyPoint[] };
  uploads: PeriodCount & {
    series: AdminDailyPoint[];
    privateInPeriod: number;
    failedInPeriod: number;
  };
  uploaders: {
    activeInPeriod: number;
    newInPeriod: number;
    repeatInPeriod: number;
  };
  funnel: {
    registered: number;
    verified: number;
    uploaded: number;
    published: number;
  };
  activation: {
    cohortSize: number;
    uploadedWithin7d: number;
    rate: number | null;
    medianHoursToFirstUpload: number | null;
  };
  verificationRate: number | null;
  listens: { last7d: number; previous7d: number };
};

export type TrendDirection = 'up' | 'down' | 'flat' | 'none';

export type Trend = {
  direction: TrendDirection;
  percent: number | null;
};

export function trendOf(current: number, previous: number): Trend {
  if (previous === 0) {
    return current === 0
      ? { direction: 'flat', percent: 0 }
      : { direction: 'up', percent: null };
  }
  const percent = Math.round(((current - previous) / previous) * 100);
  return {
    direction: percent > 0 ? 'up' : percent < 0 ? 'down' : 'flat',
    percent,
  };
}

export function formatRate(rate: number | null): string {
  return rate === null ? '—' : `${Math.round(rate * 100)}%`;
}

export function formatHours(hours: number | null): string {
  if (hours === null) {
    return '—';
  }
  if (hours < 1) {
    return `${Math.round(hours * 60)} min`;
  }
  if (hours < 48) {
    return `${Math.round(hours * 10) / 10} h`;
  }
  return `${Math.round(hours / 24)} d`;
}

function mockSeries(days: number, step: number): AdminDailyPoint[] {
  const today = Date.UTC(2026, 10, 30);
  return Array.from({ length: days }, (_, index) => ({
    date: new Date(today - (days - 1 - index) * 86_400_000)
      .toISOString()
      .slice(0, 10),
    count: (index * step) % 9,
  }));
}

export async function fetchAdminAdoptionStats(
  days = 30,
): Promise<AdminAdoptionStats | null> {
  if (isForceMock()) {
    return {
      days,
      registrations: {
        total: 412,
        last7d: 38,
        previous7d: 29,
        period: 131,
        previousPeriod: 104,
        series: mockSeries(days, 5),
      },
      uploads: {
        total: 1290,
        last7d: 64,
        previous7d: 71,
        period: 248,
        previousPeriod: 230,
        series: mockSeries(days, 7),
        privateInPeriod: 31,
        failedInPeriod: 4,
      },
      uploaders: { activeInPeriod: 52, newInPeriod: 21, repeatInPeriod: 29 },
      funnel: { registered: 131, verified: 104, uploaded: 37, published: 33 },
      activation: {
        cohortSize: 96,
        uploadedWithin7d: 27,
        rate: 0.28,
        medianHoursToFirstUpload: 20.5,
      },
      verificationRate: 0.79,
      listens: { last7d: 5120, previous7d: 4630 },
    };
  }
  try {
    return await getJson<AdminAdoptionStats>(
      `/api/admin/stats/adoption?days=${days}`,
    );
  } catch {
    return null;
  }
}
