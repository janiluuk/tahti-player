import { i18n } from '@tahti-player/i18n';

import type { FetchMeta } from './client';
import { getJson, mutate, sendJson } from './http';
import {
  AI_DJ_MOCK_LIBRARY,
  AI_DJ_MOCK_TEMPLATE,
  aiDjMock,
} from './lazy-mock/ai-dj.mock';
import { failMeta, isStudioMock } from './mode';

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

function countSegments(): AiDjSegmentCounts {
  const counts: AiDjSegmentCounts = {
    PENDING_REVIEW: 0,
    APPROVED: 0,
    REJECTED: 0,
    FAILED: 0,
  };
  for (const s of aiDjMock.segments) {
    counts[s.status]++;
  }
  return counts;
}

export async function fetchAiDjSettings(): Promise<{
  data: AiDjSettings | null;
  meta: FetchMeta;
}> {
  if (isStudioMock()) {
    return { data: { ...aiDjMock.settings }, meta: MOCK_META };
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
  if (isStudioMock()) {
    aiDjMock.settings = {
      ...aiDjMock.settings,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    return { ok: true, data: { ...aiDjMock.settings } };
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
  if (isStudioMock()) {
    return {
      data: {
        segments: aiDjMock.segments.filter(
          (s) => !status || s.status === status,
        ),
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
  if (isStudioMock()) {
    aiDjMock.segments = aiDjMock.segments.map((s) =>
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
  if (isStudioMock()) {
    return { data: aiDjMock.templates, meta: MOCK_META };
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
  if (isStudioMock()) {
    aiDjMock.templates = aiDjMock.templates.map((t) =>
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
  if (isStudioMock()) {
    aiDjMock.templates = aiDjMock.templates.map((t) =>
      t.kind === kind && t.language === language
        ? { ...t, body: AI_DJ_MOCK_TEMPLATE, isDefault: true, updatedAt: null }
        : t,
    );
    return { ok: true };
  }
  return mutate(`/api/admin/ai-dj/templates/${kind}/${language}`, 'DELETE');
}

export async function fetchAiDjOptOut(): Promise<{
  data: boolean | null;
  meta: FetchMeta;
}> {
  if (isStudioMock()) {
    return { data: aiDjMock.optOut, meta: MOCK_META };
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
  if (isStudioMock()) {
    aiDjMock.optOut = optOut;
    return { ok: true };
  }
  return mutate('/api/me/channel/ai-dj', 'PATCH', { optOut });
}

export async function fetchStationLibrary(
  slug: string,
  q?: string,
): Promise<{
  data: { requestsOpen: boolean; tracks: StationLibraryTrack[] };
  meta: FetchMeta;
}> {
  if (isStudioMock()) {
    const needle = q?.trim().toLowerCase();
    return {
      data: {
        requestsOpen: true,
        tracks: AI_DJ_MOCK_LIBRARY.filter(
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
  if (isStudioMock()) {
    const track = AI_DJ_MOCK_LIBRARY.find((t) => t.id === soundId);
    if (aiDjMock.requests.some((r) => r.status === 'PENDING')) {
      return { ok: false, error: i18n.t('web:songRequest.alreadyPending') };
    }
    const data: SongRequest = {
      id: `req-${aiDjMock.requests.length + 1}`,
      soundId,
      soundTitle: track?.title ?? 'Track',
      artistName: track?.artistName ?? null,
      requesterName: 'You',
      message: message?.trim() || null,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
    };
    aiDjMock.requests = [data, ...aiDjMock.requests];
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
  if (isStudioMock()) {
    return { data: aiDjMock.requests, meta: MOCK_META };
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
