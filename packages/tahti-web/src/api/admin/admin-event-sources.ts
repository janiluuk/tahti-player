import type { FetchMeta } from '../client';
import { getJson } from '../http';
import { apiErrorMeta, isForceMock } from '../mode';

export type AdminEventSourceKind =
  'directory' | 'discord-server' | 'discord-channel' | 'calendar';

export type AdminEventSource = {
  kind: AdminEventSourceKind;
  id: string;
  label: string;
  configured: boolean;
  total: number;
  upcoming: number;
  lastImportedAt: string | null;
};

const MOCK_SOURCES: AdminEventSource[] = [
  {
    kind: 'directory',
    id: 'linkedevents-helsinki',
    label: 'linkedevents-helsinki',
    configured: true,
    total: 412,
    upcoming: 96,
    lastImportedAt: '2026-12-14T03:36:00.000Z',
  },
  {
    kind: 'discord-server',
    id: '111111111111111111',
    label: 'Helsinki club nights',
    configured: true,
    total: 18,
    upcoming: 5,
    lastImportedAt: '2026-12-13T03:36:00.000Z',
  },
  {
    kind: 'calendar',
    id: 'ics:venue.example:1a2b3c4d',
    label: 'venue.example',
    configured: false,
    total: 3,
    upcoming: 0,
    lastImportedAt: '2026-10-02T03:36:00.000Z',
  },
];

/** Board: where imported events come from, how many each source brought in
 * and when it last added one. */
export async function fetchAdminEventSources(): Promise<{
  data: AdminEventSource[];
  meta: FetchMeta;
}> {
  if (isForceMock()) {
    return {
      data: MOCK_SOURCES,
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const body = await getJson<{ sources: AdminEventSource[] }>(
      '/api/admin/events/sources',
    );
    return { data: body.sources, meta: { source: 'api' } };
  } catch (err) {
    return { data: [], meta: apiErrorMeta(err) };
  }
}
