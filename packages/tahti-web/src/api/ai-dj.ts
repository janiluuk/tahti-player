import type { FetchMeta } from './client';
import { getJson, mutate, sendJson } from './http';
import { failMeta, isForceMock } from './mode';

export type AiDjSegmentKind =
  | 'TRACK_INTRO'
  | 'NEW_RELEASES'
  | 'EVENTS'
  | 'ARTIST_FACT'
  | 'STATION_ID'
  | 'REQUEST';
export type AiDjLanguage = 'en' | 'fi';
export type AiDjSegmentStatus =
  'PENDING_REVIEW' | 'APPROVED' | 'REJECTED' | 'FAILED';

export const AI_DJ_TITLE_PREFIX = 'AI DJ · ';

/** Every AI DJ clip in the 24/7 playlist carries this title prefix. */
export function isAiDjTitle(title: string | null | undefined): boolean {
  return typeof title === 'string' && title.startsWith(AI_DJ_TITLE_PREFIX);
}

export type AiDjSettings = {
  enabled: boolean;
  chattiness: 0 | 1 | 2;
  stationSlugs: string[];
  languages: AiDjLanguage[];
  requireReview: boolean;
  requestsOpen: boolean;
  availableStations: { slug: string; name: string }[];
  backendConfigured: boolean;
  updatedAt: string | null;
};

export type AiDjSettingsPatch = Partial<
  Pick<
    AiDjSettings,
    | 'enabled'
    | 'chattiness'
    | 'stationSlugs'
    | 'languages'
    | 'requireReview'
    | 'requestsOpen'
  >
>;

export type AiDjSegment = {
  id: string;
  channelSlug: string | null;
  kind: AiDjSegmentKind;
  language: AiDjLanguage;
  text: string;
  facts: Record<string, unknown>;
  status: AiDjSegmentStatus;
  rejectReason: string | null;
  targetSoundTitle: string | null;
  renderStatus: 'READY' | 'PROCESSING' | 'ERROR' | null;
  audioUrl: string | null;
  durationSec: number | null;
  expiresAt: string;
  createdAt: string;
  reviewedAt: string | null;
};

export type AiDjSegmentCounts = Record<AiDjSegmentStatus, number>;

export type AiDjPromptTemplate = {
  kind: AiDjSegmentKind;
  language: AiDjLanguage;
  body: string;
  tone: string;
  isDefault: boolean;
  updatedAt: string | null;
};

export type StationLibraryTrack = {
  id: string;
  title: string;
  artistName: string | null;
  durationSec: number | null;
};

export type SongRequestStatus = 'PENDING' | 'SCHEDULED' | 'PLAYED' | 'DECLINED';

export type SongRequest = {
  id: string;
  soundId: string;
  soundTitle: string;
  artistName: string | null;
  requesterName: string;
  message: string | null;
  status: SongRequestStatus;
  createdAt: string;
};

const MOCK_META: FetchMeta = { source: 'mock', reason: 'VITE_FORCE_MOCK' };

let mockSettings: AiDjSettings = {
  enabled: false,
  chattiness: 1,
  stationSlugs: ['tahti-radio'],
  languages: ['en'],
  requireReview: true,
  requestsOpen: false,
  availableStations: [
    { slug: 'tahti-radio', name: 'Tahti Radio' },
    { slug: 'tahti-selects', name: 'Tahti Selects' },
  ],
  backendConfigured: true,
  updatedAt: null,
};

function mockSegment(
  id: string,
  kind: AiDjSegmentKind,
  status: AiDjSegmentStatus,
  text: string,
  extra: Partial<AiDjSegment> = {},
): AiDjSegment {
  return {
    id,
    channelSlug: 'tahti-radio',
    kind,
    language: 'en',
    text,
    facts: {},
    status,
    rejectReason: null,
    targetSoundTitle: null,
    renderStatus: status === 'APPROVED' ? 'READY' : null,
    audioUrl: null,
    durationSec: status === 'APPROVED' ? 7 : null,
    expiresAt: '2026-12-14T12:00:00.000Z',
    createdAt: '2026-12-07T12:00:00.000Z',
    reviewedAt: null,
    ...extra,
  };
}

let mockSegments: AiDjSegment[] = [
  mockSegment(
    'seg-1',
    'TRACK_INTRO',
    'PENDING_REVIEW',
    'Next up, Atmos by Yani & Ho. Find more of their music at tahti dot live slash u slash yaniho.',
    {
      targetSoundTitle: 'Atmos',
      facts: { title: 'Atmos', artist: 'Yani & Ho' },
    },
  ),
  mockSegment(
    'seg-2',
    'EVENTS',
    'PENDING_REVIEW',
    'Coming up: Kaiku Collective plays Kuudes Linja in Helsinki on December 12th.',
    {
      facts: {
        shows: [
          {
            title: 'Kaiku Collective',
            venue: 'Kuudes Linja',
            date: '2026-12-12',
          },
        ],
      },
    },
  ),
  mockSegment(
    'seg-3',
    'STATION_ID',
    'APPROVED',
    'You are listening to Tahti Radio: listener-supported, no ads. Join us at tahti dot live slash join.',
  ),
  mockSegment(
    'seg-4',
    'NEW_RELEASES',
    'FAILED',
    'Hear every new release at tahti dot live slash releases.',
    { rejectReason: 'Names a link that is not in the facts: releases' },
  ),
];

const DEFAULT_TEMPLATE =
  'Introduce the next track in one or two sentences. Facts: {facts}';

let mockTemplates: AiDjPromptTemplate[] = (
  [
    'TRACK_INTRO',
    'NEW_RELEASES',
    'EVENTS',
    'ARTIST_FACT',
    'STATION_ID',
    'REQUEST',
  ] as const
).flatMap((kind) =>
  (['en', 'fi'] as const).map((language) => ({
    kind,
    language,
    body: DEFAULT_TEMPLATE,
    tone:
      language === 'fi'
        ? 'Lämmin, lyhyt ja selkeä.'
        : 'Warm, brief and plain-spoken.',
    isDefault: true,
    updatedAt: null,
  })),
);

function countSegments(): AiDjSegmentCounts {
  const counts: AiDjSegmentCounts = {
    PENDING_REVIEW: 0,
    APPROVED: 0,
    REJECTED: 0,
    FAILED: 0,
  };
  for (const s of mockSegments) {
    counts[s.status]++;
  }
  return counts;
}

export async function fetchAiDjSettings(): Promise<{
  data: AiDjSettings | null;
  meta: FetchMeta;
}> {
  if (isForceMock()) {
    return { data: { ...mockSettings }, meta: MOCK_META };
  }
  try {
    return {
      data: await getJson<AiDjSettings>('/api/admin/ai-dj/settings'),
      meta: { source: 'api' },
    };
  } catch (err) {
    return { data: null, meta: failMeta(err) };
  }
}

export async function updateAiDjSettings(
  patch: AiDjSettingsPatch,
): Promise<{ ok: true; data: AiDjSettings } | { ok: false; error: string }> {
  if (isForceMock()) {
    mockSettings = {
      ...mockSettings,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    return { ok: true, data: { ...mockSettings } };
  }
  try {
    const data = await sendJson<AiDjSettings>(
      '/api/admin/ai-dj/settings',
      'PATCH',
      patch,
    );
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function fetchAiDjSegments(status?: AiDjSegmentStatus): Promise<{
  data: { segments: AiDjSegment[]; counts: AiDjSegmentCounts } | null;
  meta: FetchMeta;
}> {
  if (isForceMock()) {
    return {
      data: {
        segments: mockSegments.filter((s) => !status || s.status === status),
        counts: countSegments(),
      },
      meta: MOCK_META,
    };
  }
  try {
    const qs = new URLSearchParams(status ? { status } : {}).toString();
    return {
      data: await getJson(`/api/admin/ai-dj/segments?${qs}`),
      meta: { source: 'api' },
    };
  } catch (err) {
    return { data: null, meta: failMeta(err) };
  }
}

export async function reviewAiDjSegment(
  id: string,
  decision: 'approve' | 'reject',
  reason?: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isForceMock()) {
    mockSegments = mockSegments.map((s) =>
      s.id === id
        ? {
            ...s,
            status: decision === 'approve' ? 'APPROVED' : 'REJECTED',
            rejectReason: decision === 'reject' ? (reason ?? null) : null,
            reviewedAt: new Date().toISOString(),
          }
        : s,
    );
    return { ok: true };
  }
  return mutate(
    `/api/admin/ai-dj/segments/${encodeURIComponent(id)}/review`,
    'POST',
    decision === 'approve' ? { decision } : { decision, reason },
  );
}

export async function fetchAiDjTemplates(): Promise<{
  data: AiDjPromptTemplate[];
  meta: FetchMeta;
}> {
  if (isForceMock()) {
    return { data: mockTemplates, meta: MOCK_META };
  }
  try {
    const res = await getJson<{ templates: AiDjPromptTemplate[] }>(
      '/api/admin/ai-dj/templates',
    );
    return { data: res.templates, meta: { source: 'api' } };
  } catch (err) {
    return { data: [], meta: failMeta(err) };
  }
}

export async function saveAiDjTemplate(
  kind: AiDjSegmentKind,
  language: AiDjLanguage,
  body: string,
  tone: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isForceMock()) {
    mockTemplates = mockTemplates.map((t) =>
      t.kind === kind && t.language === language
        ? {
            ...t,
            body,
            tone,
            isDefault: false,
            updatedAt: new Date().toISOString(),
          }
        : t,
    );
    return { ok: true };
  }
  return mutate(`/api/admin/ai-dj/templates/${kind}/${language}`, 'PUT', {
    body,
    tone,
  });
}

export async function resetAiDjTemplate(
  kind: AiDjSegmentKind,
  language: AiDjLanguage,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isForceMock()) {
    mockTemplates = mockTemplates.map((t) =>
      t.kind === kind && t.language === language
        ? { ...t, body: DEFAULT_TEMPLATE, isDefault: true, updatedAt: null }
        : t,
    );
    return { ok: true };
  }
  return mutate(`/api/admin/ai-dj/templates/${kind}/${language}`, 'DELETE');
}

let mockOptOut = false;

export async function fetchAiDjOptOut(): Promise<{
  data: boolean | null;
  meta: FetchMeta;
}> {
  if (isForceMock()) {
    return { data: mockOptOut, meta: MOCK_META };
  }
  try {
    const res = await getJson<{ optOut: boolean }>('/api/me/channel/ai-dj');
    return { data: res.optOut, meta: { source: 'api' } };
  } catch (err) {
    return { data: null, meta: failMeta(err) };
  }
}

export async function setAiDjOptOut(
  optOut: boolean,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isForceMock()) {
    mockOptOut = optOut;
    return { ok: true };
  }
  return mutate('/api/me/channel/ai-dj', 'PATCH', { optOut });
}

const MOCK_LIBRARY: StationLibraryTrack[] = [
  {
    id: 'arch-sub-1',
    title: 'Night Drive',
    artistName: 'Aurora Static',
    durationSec: 214,
  },
  {
    id: 'arch-sub-2',
    title: 'Atmos',
    artistName: 'Yani & Ho',
    durationSec: 302,
  },
  {
    id: 'arch-sub-3',
    title: 'Harbour Lights',
    artistName: 'Kaiku Collective',
    durationSec: 251,
  },
];

let mockRequests: SongRequest[] = [];

export async function fetchStationLibrary(
  slug: string,
  q?: string,
): Promise<{
  data: { requestsOpen: boolean; tracks: StationLibraryTrack[] };
  meta: FetchMeta;
}> {
  if (isForceMock()) {
    const needle = q?.trim().toLowerCase();
    return {
      data: {
        requestsOpen: true,
        tracks: MOCK_LIBRARY.filter(
          (t) =>
            !needle ||
            t.title.toLowerCase().includes(needle) ||
            (t.artistName ?? '').toLowerCase().includes(needle),
        ),
      },
      meta: MOCK_META,
    };
  }
  try {
    const qs = new URLSearchParams(q?.trim() ? { q: q.trim() } : {});
    return {
      data: await getJson(
        `/api/channels/${encodeURIComponent(slug)}/request-library?${qs.toString()}`,
      ),
      meta: { source: 'api' },
    };
  } catch (err) {
    return { data: { requestsOpen: false, tracks: [] }, meta: failMeta(err) };
  }
}

export async function requestSong(
  slug: string,
  soundId: string,
  message?: string,
): Promise<{ ok: true; data: SongRequest } | { ok: false; error: string }> {
  if (isForceMock()) {
    const track = MOCK_LIBRARY.find((t) => t.id === soundId);
    if (mockRequests.some((r) => r.status === 'PENDING')) {
      return { ok: false, error: 'Your last request has not played yet' };
    }
    const data: SongRequest = {
      id: `req-${mockRequests.length + 1}`,
      soundId,
      soundTitle: track?.title ?? 'Track',
      artistName: track?.artistName ?? null,
      requesterName: 'You',
      message: message?.trim() || null,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
    };
    mockRequests = [data, ...mockRequests];
    return { ok: true, data };
  }
  try {
    const data = await sendJson<SongRequest>(
      `/api/channels/${encodeURIComponent(slug)}/song-requests`,
      'POST',
      { soundId, ...(message?.trim() ? { message: message.trim() } : {}) },
    );
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function fetchMySongRequests(): Promise<{
  data: SongRequest[];
  meta: FetchMeta;
}> {
  if (isForceMock()) {
    return { data: mockRequests, meta: MOCK_META };
  }
  try {
    const res = await getJson<{ requests: SongRequest[] }>(
      '/api/me/song-requests',
    );
    return { data: res.requests, meta: { source: 'api' } };
  } catch (err) {
    return { data: [], meta: failMeta(err) };
  }
}
