import type { FetchMeta } from '../client';
import { getJson, mutate } from '../http';
import { failMeta, isForceMock } from '../mode';

export type AdminRightsView = 'held' | 'review' | 'all';
export type AdminRightsOutcome =
  'CLEAN' | 'MATCH' | 'SIGNALS' | 'UNCHECKED' | 'ERROR';

export type AdminRightsCheck = {
  id: string;
  subjectType: 'SOUND' | 'SOUND_VERSION' | 'RELEASE_TRACK';
  subjectId: string;
  soundId: string | null;
  title: string;
  contentType: string | null;
  provider: string;
  outcome: AdminRightsOutcome;
  blocking: boolean;
  topScore: number | null;
  match: {
    title: string | null;
    artist: string | null;
    recordingId: string | null;
  } | null;
  signals: {
    isrc: string | null;
    label: string | null;
    storeMarkers: string[];
  };
  owner: { username: string; displayName: string } | null;
  rightsState: 'UNCHECKED' | 'CHECKING' | 'CLEAR' | 'HELD' | 'CLEARED' | null;
  clearedAt: string | null;
  createdAt: string;
};

export type AdminRightsCheckList = {
  items: AdminRightsCheck[];
  counts: Record<AdminRightsOutcome, number>;
  heldCount: number;
  checkingCount: number;
};

const EMPTY: AdminRightsCheckList = {
  items: [],
  counts: { CLEAN: 0, MATCH: 0, SIGNALS: 0, UNCHECKED: 0, ERROR: 0 },
  heldCount: 0,
  checkingCount: 0,
};

let mockChecks: AdminRightsCheck[] = [
  {
    id: 'rc-1',
    subjectType: 'SOUND',
    subjectId: 'mock-held',
    soundId: 'mock-held',
    title: 'Burning',
    contentType: 'TRACK',
    provider: 'acoustid',
    outcome: 'MATCH',
    blocking: true,
    topScore: 0.97,
    match: { title: 'Burning', artist: 'Other Artist', recordingId: null },
    signals: {
      isrc: 'GBAB12345678',
      label: 'Big Label',
      storeMarkers: ['Beatport'],
    },
    owner: { username: 'demo-artist', displayName: 'Demo Artist' },
    rightsState: 'HELD',
    clearedAt: null,
    createdAt: '2026-12-14T10:00:00.000Z',
  },
  {
    id: 'rc-2',
    subjectType: 'SOUND',
    subjectId: 'mock-signals',
    soundId: 'mock-signals',
    title: 'Night Drive',
    contentType: 'TRACK',
    provider: 'acoustid',
    outcome: 'SIGNALS',
    blocking: false,
    topScore: null,
    match: null,
    signals: { isrc: null, label: null, storeMarkers: ['Bandcamp'] },
    owner: { username: 'demo-artist', displayName: 'Demo Artist' },
    rightsState: 'CLEAR',
    clearedAt: null,
    createdAt: '2026-12-13T10:00:00.000Z',
  },
];

function mockList(view: AdminRightsView): AdminRightsCheckList {
  const items = mockChecks.filter((check) =>
    view === 'held'
      ? check.blocking && !check.clearedAt
      : view === 'review'
        ? check.outcome === 'MATCH' ||
          check.outcome === 'SIGNALS' ||
          check.outcome === 'ERROR'
        : true,
  );
  return {
    items,
    counts: { CLEAN: 12, MATCH: 1, SIGNALS: 1, UNCHECKED: 0, ERROR: 0 },
    heldCount: mockChecks.filter((check) => check.blocking && !check.clearedAt)
      .length,
    checkingCount: 0,
  };
}

export async function fetchAdminRightsChecks(
  view: AdminRightsView,
): Promise<{ data: AdminRightsCheckList; meta: FetchMeta }> {
  if (isForceMock()) {
    return {
      data: mockList(view),
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const data = await getJson<AdminRightsCheckList>(
      `/api/admin/rights-checks?view=${view}&limit=100`,
    );
    return { data, meta: { source: 'api' } };
  } catch (err) {
    return { data: EMPTY, meta: failMeta(err) };
  }
}

export async function clearAdminRightsCheck(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isForceMock()) {
    mockChecks = mockChecks.map((check) =>
      check.id === id
        ? {
            ...check,
            clearedAt: new Date().toISOString(),
            rightsState:
              check.rightsState === 'HELD' ? 'CLEARED' : check.rightsState,
          }
        : check,
    );
    return { ok: true };
  }
  return mutate(
    `/api/admin/rights-checks/${encodeURIComponent(id)}/clear`,
    'POST',
    {},
  );
}
