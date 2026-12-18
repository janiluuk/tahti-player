import { i18n } from '@tahti-player/i18n';

import type { FetchMeta } from '.././client';
import { failMeta, isStudioMock } from '.././mode';
import { requestJson } from '.././request-json';
import {
  mockChatBans,
  mockMembers,
  mockMods,
} from '../lazy-mock/artist-settings__mock';

/** A person on the artist's public lineup/credits roster (M36) — a free
 * name and role, not a Tahti account. */
export type ChannelMember = {
  id: string;
  name: string;
  role: string;
  pictureUrl: string | null;
  position: number;
};

export type ModeratorRow = {
  id: string;
  username: string;
  displayName: string;
  canTimeout: boolean;
  canDelete: boolean;
  isOwner?: boolean;
};

export type ChatBan = {
  /** Missing from an API that predates bans by message. */
  id?: string;
  fingerprintHash: string;
  /** The name the sender posted under; null for a ban set by hash. */
  handle?: string | null;
  bannedAt: string;
};

export async function fetchChannelMembers(): Promise<{
  data: ChannelMember[];
  meta: FetchMeta;
}> {
  if (isStudioMock()) {
    return {
      data: [...mockMembers],
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const { data } = await requestJson<
      ChannelMember[] | { members: ChannelMember[] }
    >('/api/me/channel/members');
    const list = Array.isArray(data) ? data : (data.members ?? []);
    return { data: list, meta: { source: 'api' } };
  } catch (err) {
    return { data: [], meta: failMeta(err) };
  }
}

/** Real shape of GET /api/me/channel/moderators — delegated chat moderators. */
export type ChannelModeratorApiRow = {
  userId: string;
  username: string;
  displayName: string;
  grantedAt: string;
  isOwner?: boolean;
};

export function toModeratorRow(row: ChannelModeratorApiRow): ModeratorRow {
  return {
    id: row.userId,
    username: row.username,
    displayName: row.displayName,
    canTimeout: true,
    canDelete: true,
    isOwner: Boolean(row.isOwner),
  };
}

export async function fetchModerators(): Promise<{
  data: ModeratorRow[];
  meta: FetchMeta;
}> {
  if (isStudioMock()) {
    return {
      data: [...mockMods],
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const { data } = await requestJson<ChannelModeratorApiRow[]>(
      '/api/me/channel/moderators',
    );
    return { data: data.map(toModeratorRow), meta: { source: 'api' } };
  } catch (err) {
    return { data: [], meta: failMeta(err) };
  }
}

export async function addModerator(
  username: string,
): Promise<{ ok: true; data: ModeratorRow } | { ok: false; error: string }> {
  if (isStudioMock()) {
    const row: ModeratorRow = {
      id: `mod-mock-${Date.now()}`,
      username,
      displayName: username,
      canTimeout: true,
      canDelete: true,
    };
    mockMods.push(row);
    return { ok: true, data: row };
  }
  try {
    const { data } = await requestJson<ChannelModeratorApiRow>(
      '/api/me/channel/moderators',
      { method: 'POST', body: JSON.stringify({ username }) },
    );
    return { ok: true, data: toModeratorRow(data) };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('web:apiErrors.couldNotAddModerator'),
    };
  }
}

export async function removeModerator(
  userId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isStudioMock()) {
    const idx = mockMods.findIndex((m) => m.id === userId);
    if (idx >= 0) {
      mockMods.splice(idx, 1);
    }
    return { ok: true };
  }
  try {
    await requestJson(
      `/api/me/channel/moderators/${encodeURIComponent(userId)}`,
      {
        method: 'DELETE',
      },
    );
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('web:apiErrors.couldNotRemoveModerator'),
    };
  }
}

export async function fetchChatBans(slug: string): Promise<{
  data: ChatBan[];
  meta: FetchMeta;
}> {
  if (isStudioMock()) {
    return {
      data: [...mockChatBans],
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const { data } = await requestJson<ChatBan[]>(
      `/api/me/moderate/${encodeURIComponent(slug)}/chat/bans`,
    );
    return { data, meta: { source: 'api' } };
  } catch (err) {
    return { data: [], meta: failMeta(err) };
  }
}

/** Lifts a ban. Bans are addressed by id; the fingerprint route is the
 * fallback for a row without one, and it cannot address the fan room's
 * short fingerprints. */
export async function unbanChat(
  slug: string,
  ban: Pick<ChatBan, 'id' | 'fingerprintHash'>,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isStudioMock()) {
    const idx = mockChatBans.findIndex(
      (b) => b.fingerprintHash === ban.fingerprintHash,
    );
    if (idx >= 0) {
      mockChatBans.splice(idx, 1);
    }
    return { ok: true };
  }
  const base = `/api/me/moderate/${encodeURIComponent(slug)}/chat`;
  try {
    await requestJson(
      ban.id
        ? `${base}/bans/${encodeURIComponent(ban.id)}`
        : `${base}/ban/${encodeURIComponent(ban.fingerprintHash)}`,
      { method: 'DELETE' },
    );
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('web:apiErrors.couldNotUnban'),
    };
  }
}

let mockChatSubscribersOnly = false;

export async function fetchChatSettings(): Promise<{
  data: { subscribersOnly: boolean } | null;
  meta: FetchMeta;
}> {
  if (isStudioMock()) {
    return {
      data: { subscribersOnly: mockChatSubscribersOnly },
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const { data } = await requestJson<{ subscribersOnly: boolean }>(
      '/api/me/chat/settings',
    );
    return { data, meta: { source: 'api' } };
  } catch (err) {
    return { data: null, meta: failMeta(err) };
  }
}

export async function setChatSubscribersOnly(
  subscribersOnly: boolean,
): Promise<
  { ok: true; subscribersOnly: boolean } | { ok: false; error: string }
> {
  if (isStudioMock()) {
    mockChatSubscribersOnly = subscribersOnly;
    return { ok: true, subscribersOnly };
  }
  try {
    const { data } = await requestJson<{ subscribersOnly: boolean }>(
      '/api/me/chat/settings',
      { method: 'PATCH', body: JSON.stringify({ subscribersOnly }) },
    );
    return { ok: true, subscribersOnly: data.subscribersOnly };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('web:apiErrors.couldNotSaveChatSettings'),
    };
  }
}
