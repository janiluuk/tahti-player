import type { FetchMeta } from '../client';
import { getJson } from '../http';
import { failMeta, isForceMock } from '../mode';

export type StorageBucketUsage = {
  name: string;
  usedBytes: number;
  objects: number;
  sentBytes: number | null;
  receivedBytes: number | null;
};

/** One self-hosted MinIO. Traffic counters run from `countingSince`. */
export type MinioBackendUsage = {
  id: string;
  label: string;
  reachable: boolean;
  error: string | null;
  capacityBytes: number | null;
  freeBytes: number | null;
  usedBytes: number | null;
  objects: number | null;
  sentBytes: number | null;
  receivedBytes: number | null;
  requests: number | null;
  countingSince: string | null;
  buckets: StorageBucketUsage[];
};

export type R2DailyUsage = {
  date: string;
  classARequests: number;
  classBRequests: number;
  servedBytes: number;
};

export type R2Usage = {
  configured: boolean;
  error: string | null;
  usedBytes: number | null;
  objects: number | null;
  buckets: StorageBucketUsage[];
  days: R2DailyUsage[];
  estimatedMonthlyUsd: number | null;
};

export type AdminStorageUsage = {
  generatedAt: string;
  minio: MinioBackendUsage[];
  r2: R2Usage;
};

const GB = 1024 ** 3;

export function mockStorageUsage(now = new Date()): AdminStorageUsage {
  const day = (offset: number) =>
    new Date(now.getTime() - offset * 86_400_000).toISOString().slice(0, 10);
  return {
    generatedAt: now.toISOString(),
    minio: [
      {
        id: 'vimage',
        label: 'cdn.tahti.live',
        reachable: true,
        error: null,
        capacityBytes: 916 * GB,
        freeBytes: 790 * GB,
        usedBytes: 25.6 * GB,
        objects: 48_210,
        sentBytes: 182 * GB,
        receivedBytes: 3.4 * GB,
        requests: 1_284_000,
        countingSince: new Date(now.getTime() - 9 * 3_600_000).toISOString(),
        buckets: [
          {
            name: 'tahti',
            usedBytes: 14 * GB,
            objects: 9_120,
            sentBytes: 120 * GB,
            receivedBytes: 1.1 * GB,
          },
          {
            name: 'hls-live',
            usedBytes: 9.8 * GB,
            objects: 38_400,
            sentBytes: 61 * GB,
            receivedBytes: 2.3 * GB,
          },
          {
            name: 'backups',
            usedBytes: 1.7 * GB,
            objects: 690,
            sentBytes: 0,
            receivedBytes: 0,
          },
        ],
      },
      {
        id: 'tahti-local',
        label: 'tahti.local',
        reachable: true,
        error: null,
        capacityBytes: 3300 * GB,
        freeBytes: 3290 * GB,
        usedBytes: 13 * GB,
        objects: 9_120,
        sentBytes: 0.2 * GB,
        receivedBytes: 13 * GB,
        requests: 18_300,
        countingSince: new Date(now.getTime() - 9 * 3_600_000).toISOString(),
        buckets: [
          {
            name: 'tahti',
            usedBytes: 13 * GB,
            objects: 9_120,
            sentBytes: 0.2 * GB,
            receivedBytes: 13 * GB,
          },
        ],
      },
    ],
    r2: {
      configured: true,
      error: null,
      usedBytes: 2_634_440,
      objects: 2,
      buckets: [
        {
          name: 'tahti-user-storage',
          usedBytes: 2_634_440,
          objects: 1,
          sentBytes: 0,
          receivedBytes: null,
        },
        {
          name: 'tahti',
          usedBytes: 0,
          objects: 1,
          sentBytes: 0,
          receivedBytes: null,
        },
      ],
      days: Array.from({ length: 30 }, (_, index) => ({
        date: day(29 - index),
        classARequests: index % 7 === 0 ? 9 : 0,
        classBRequests: 20 + ((index * 13) % 17),
        servedBytes: 0,
      })),
      estimatedMonthlyUsd: 0,
    },
  };
}

export async function fetchAdminStorageUsage(): Promise<{
  data: AdminStorageUsage | null;
  meta: FetchMeta;
}> {
  if (isForceMock()) {
    return {
      data: mockStorageUsage(),
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const data = await getJson<AdminStorageUsage>('/api/admin/storage/usage');
    return { data, meta: { source: 'api' } };
  } catch (err) {
    return { data: null, meta: failMeta(err) };
  }
}
