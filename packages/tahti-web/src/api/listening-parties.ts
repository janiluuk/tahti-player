import { i18n } from '@tahti-player/i18n';

/**
 * Listening parties: a release played once, start to finish, at a scheduled
 * time, with the host channel's chat and the artist's purchase tiers.
 * Contract: `GET /api/v1/listening-parties/:id` and friends (tahti-org).
 */

import type { FetchMeta } from './client';
import { apiBase } from './http';
import {
  cancelMockListeningParty,
  createMockListeningParty,
  listMockChannelListeningParties,
  listMockMyListeningParties,
  listMockPublicListeningParties,
  mockListeningParty,
  mockListeningPartyStreamUrl,
  setMockListeningPartyChatSlowMode,
  updateMockListeningParty,
} from './lazy-mock/listening-parties-mock';
import { mockFixture } from './lazy-mock/mock-overrides';
import { apiErrorMeta, isStudioMock } from './mode';
import { requestJson, RequestJsonError } from './request-json';

export type ListeningPartyState = 'SCHEDULED' | 'LIVE' | 'ENDED' | 'CANCELED';

export type ListeningPartyCredit = {
  role: string;
  name: string;
  artistUsername?: string | null;
};

export type ListeningPartyTrack = {
  id: string;
  position: number;
  title: string;
  durationSec: number;
  credits: ListeningPartyCredit[];
};

export type ListeningPartyNowPlaying = {
  trackId: string;
  position: number;
  offsetSec: number;
};

export type ListeningPartyPurchaseTier = {
  id: string;
  name: string;
  description: string | null;
  priceCents: number;
  priceOptional: boolean;
  currency: string;
};

export type ListeningPartyDto = {
  id: string;
  state: ListeningPartyState;
  startAt: string;
  endAt: string;
  /** The server's clock when the response was built; the page ticks the
   * timeline from it so every listener agrees on "now". */
  serverNow: string;
  /** The host channel's stream while the party airs on it; listeners then
   * hear that one stream instead of playing the tracks themselves. */
  streamUrl?: string | null;
  hostNote: string | null;
  /** Seconds between a chatter's messages while LIVE; 0 is off. The host
   * and channel moderators are not held to it. */
  chatSlowModeSec: number;
  channel: { slug: string; name: string; avatarUrl: string | null };
  host: { username: string; displayName: string; avatarUrl: string | null };
  release: {
    id: string;
    title: string;
    type: string;
    artworkUrl: string | null;
    /** Null until the release is PUBLISHED. */
    smartLinkSlug: string | null;
    releaseDate: string | null;
    isPreRelease: boolean;
    description: string | null;
    /** Liner notes (Markdown). */
    commentary: string | null;
    credits: ListeningPartyCredit[];
    pLine: string | null;
    cLine: string | null;
    labelImprint: string | null;
  };
  tracks: ListeningPartyTrack[];
  nowPlaying: ListeningPartyNowPlaying | null;
  /** Empty while the host's store is off or cannot take payments. */
  purchaseTiers: ListeningPartyPurchaseTier[];
};

export type ListeningPartySummaryDto = {
  id: string;
  state: ListeningPartyState;
  startAt: string;
  endAt: string;
  release: { id: string; title: string; artworkUrl: string | null };
  channel: { slug: string; name: string };
};

export type CreateListeningPartyBody = {
  releaseId: string;
  startAt: string;
  /** Markdown, up to 2000 characters. Blank stores none. */
  hostNote?: string | null;
};

/** Omitted fields stay as they are; a blank or null `hostNote` clears it. */
export type UpdateListeningPartyBody = {
  startAt?: string;
  hostNote?: string | null;
};

export const LISTENING_PARTY_HOST_NOTE_MAX = 2000;

export const LISTENING_PARTY_SLOW_MODE_OPTIONS = [0, 5, 15, 30] as const;
export type ListeningPartySlowModeSec =
  (typeof LISTENING_PARTY_SLOW_MODE_OPTIONS)[number];

export type ListeningPartyMutationResult =
  | { ok: true; data: ListeningPartyDto }
  | { ok: false; error: string; status?: number };

const mockMeta: FetchMeta = { source: 'mock', reason: 'VITE_FORCE_MOCK' };

function mutationError(
  err: unknown,
  fallback: string,
): { ok: false; error: string; status?: number } {
  return {
    ok: false,
    error: err instanceof Error ? err.message : fallback,
    ...(err instanceof RequestJsonError ? { status: err.status } : {}),
  };
}

/** `GET /api/v1/listening-parties/:id`. `data` is null for a 404 or a
 * failed load; `meta.reason` tells the two apart (`notFound`). */
export async function fetchListeningParty(id: string): Promise<{
  data: ListeningPartyDto | null;
  meta: FetchMeta;
  notFound: boolean;
}> {
  if (isStudioMock()) {
    const data = mockFixture('listeningParty', mockListeningParty(id), id);
    return { data, meta: mockMeta, notFound: data === null };
  }
  try {
    const { data } = await requestJson<ListeningPartyDto>(
      `/api/v1/listening-parties/${encodeURIComponent(id)}`,
    );
    return { data, meta: { source: 'api' }, notFound: false };
  } catch (err) {
    return {
      data: null,
      meta: apiErrorMeta(err),
      notFound: err instanceof RequestJsonError && err.status === 404,
    };
  }
}

/** Where the player loads a party track. The API answers with a 302 to a
 * signed URL that lives about as long as the track, and only while the
 * track is playable in the party (403 otherwise), so the URL is built
 * fresh for each track as it starts. */
export function listeningPartyTrackStreamUrl(
  partyId: string,
  trackId: string,
): string {
  if (isStudioMock()) {
    return mockListeningPartyStreamUrl(trackId);
  }
  return `${apiBase()}/api/v1/listening-parties/${encodeURIComponent(partyId)}/tracks/${encodeURIComponent(trackId)}/stream`;
}

/** Upcoming and live parties on a channel, soonest first. */
export async function fetchChannelListeningParties(slug: string): Promise<{
  data: ListeningPartySummaryDto[];
  meta: FetchMeta;
}> {
  if (isStudioMock()) {
    return {
      data: mockFixture(
        'channelListeningParties',
        listMockChannelListeningParties(slug),
        slug,
      ),
      meta: mockMeta,
    };
  }
  try {
    const { data } = await requestJson<{ items: ListeningPartySummaryDto[] }>(
      `/api/channels/${encodeURIComponent(slug)}/listening-parties`,
    );
    return {
      data: Array.isArray(data.items) ? data.items : [],
      meta: { source: 'api' },
    };
  } catch (err) {
    return { data: [], meta: apiErrorMeta(err) };
  }
}

export async function fetchPublicListeningParties(limit = 20): Promise<{
  data: ListeningPartySummaryDto[];
  meta: FetchMeta;
}> {
  if (isStudioMock()) {
    return {
      data: mockFixture(
        'publicListeningParties',
        listMockPublicListeningParties(limit),
      ),
      meta: mockMeta,
    };
  }
  try {
    const { data } = await requestJson<{ items: ListeningPartySummaryDto[] }>(
      `/api/v1/listening-parties?limit=${limit}`,
    );
    return {
      data: Array.isArray(data.items) ? data.items : [],
      meta: { source: 'api' },
    };
  } catch (err) {
    return { data: [], meta: apiErrorMeta(err) };
  }
}

/** The signed-in artist's parties in every state, newest start first. */
export async function fetchMyListeningParties(): Promise<{
  data: ListeningPartySummaryDto[];
  meta: FetchMeta;
}> {
  if (isStudioMock()) {
    return {
      data: mockFixture('myListeningParties', listMockMyListeningParties()),
      meta: mockMeta,
    };
  }
  try {
    const { data } = await requestJson<{ items: ListeningPartySummaryDto[] }>(
      '/api/me/listening-parties',
    );
    return {
      data: Array.isArray(data.items) ? data.items : [],
      meta: { source: 'api' },
    };
  } catch (err) {
    return { data: [], meta: apiErrorMeta(err) };
  }
}

export async function createListeningParty(
  body: CreateListeningPartyBody,
): Promise<ListeningPartyMutationResult> {
  if (isStudioMock()) {
    return createMockListeningParty(body);
  }
  try {
    const { data } = await requestJson<ListeningPartyDto>(
      '/api/me/listening-parties',
      { method: 'POST', body: JSON.stringify(body) },
    );
    return { ok: true, data };
  } catch (err) {
    return mutationError(
      err,
      i18n.t('web:apiErrors.couldNotScheduleTheListeningParty'),
    );
  }
}

/** Reschedule or edit the host note; the API refuses once the party is
 * live, ended or canceled (409). */
export async function updateListeningParty(
  id: string,
  body: UpdateListeningPartyBody,
): Promise<ListeningPartyMutationResult> {
  if (isStudioMock()) {
    return updateMockListeningParty(id, body);
  }
  try {
    const { data } = await requestJson<ListeningPartyDto>(
      `/api/me/listening-parties/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify(body) },
    );
    return { ok: true, data };
  } catch (err) {
    return mutationError(
      err,
      i18n.t('web:apiErrors.couldNotSaveTheListeningParty'),
    );
  }
}

export async function cancelListeningParty(
  id: string,
): Promise<ListeningPartyMutationResult> {
  if (isStudioMock()) {
    return cancelMockListeningParty(id);
  }
  try {
    const { data } = await requestJson<ListeningPartyDto>(
      `/api/me/listening-parties/${encodeURIComponent(id)}/cancel`,
      { method: 'POST' },
    );
    return { ok: true, data };
  } catch (err) {
    return mutationError(
      err,
      i18n.t('web:apiErrors.couldNotCancelTheListeningParty'),
    );
  }
}

/** Works while the party is scheduled or live; 409 once ended or canceled. */
export async function setListeningPartyChatSlowMode(
  id: string,
  seconds: ListeningPartySlowModeSec,
): Promise<ListeningPartyMutationResult> {
  if (isStudioMock()) {
    return setMockListeningPartyChatSlowMode(id, seconds);
  }
  try {
    const { data } = await requestJson<ListeningPartyDto>(
      `/api/me/listening-parties/${encodeURIComponent(id)}/chat-slow-mode`,
      { method: 'PUT', body: JSON.stringify({ seconds }) },
    );
    return { ok: true, data };
  } catch (err) {
    return mutationError(err, i18n.t('web:apiErrors.couldNotChangeSlowMode'));
  }
}
