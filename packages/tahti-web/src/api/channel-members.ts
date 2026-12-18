import { i18n } from '@tahti-player/i18n';

import { webT } from '../lib/webT';
import type { ChannelMember } from './artist-settings/moderation';
import { mockMembers } from './lazy-mock/artist-settings__mock';
import { isStudioMock } from './mode';
import { requestJson } from './request-json';
import { putToStorage } from './storage-upload';

type MemberResult =
  { ok: true; data: ChannelMember } | { ok: false; error: string };

const message = (err: unknown, fallback: string) =>
  err instanceof Error ? err.message : fallback;

export async function addChannelMember(input: {
  name: string;
  role: string;
}): Promise<MemberResult> {
  if (isStudioMock()) {
    const member: ChannelMember = {
      id: `mock-member-${Date.now()}`,
      name: input.name,
      role: input.role,
      pictureUrl: null,
      position: mockMembers.length,
    };
    mockMembers.push(member);
    return { ok: true, data: member };
  }
  try {
    const { data } = await requestJson<ChannelMember>(
      '/api/me/channel/members',
      { method: 'POST', body: JSON.stringify(input) },
    );
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error: message(err, i18n.t('web:batch52.couldNotAddPerson')),
    };
  }
}

export async function updateChannelMember(
  id: string,
  patch: { name?: string; role?: string },
): Promise<MemberResult> {
  if (isStudioMock()) {
    const member = mockMembers.find((item) => item.id === id);
    if (!member) {
      return { ok: false, error: webT()('apiErrors.memberNotFound') };
    }
    Object.assign(member, patch);
    return { ok: true, data: { ...member } };
  }
  try {
    const { data } = await requestJson<ChannelMember>(
      `/api/me/channel/members/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify(patch) },
    );
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error: message(
        err,
        i18n.t('web:accountStringsBatch39.couldNotSaveChanges'),
      ),
    };
  }
}

export async function removeChannelMember(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isStudioMock()) {
    const index = mockMembers.findIndex((item) => item.id === id);
    if (index >= 0) {
      mockMembers.splice(index, 1);
    }
    return { ok: true };
  }
  try {
    await requestJson(`/api/me/channel/members/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: message(
        err,
        i18n.t('web:accountStringsBatch39.couldNotRemovePerson'),
      ),
    };
  }
}

const MEMBER_PICTURE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export async function uploadChannelMemberPicture(
  id: string,
  file: File,
): Promise<
  | { ok: true; data: { url: string; key?: string } }
  | { ok: false; error: string }
> {
  const contentType = file.type || 'image/jpeg';
  if (!MEMBER_PICTURE_TYPES.includes(contentType)) {
    return { ok: false, error: webT()('apiErrors.useJPEGPNGOrWebP') };
  }
  if (isStudioMock()) {
    const url = URL.createObjectURL(file);
    const member = mockMembers.find((item) => item.id === id);
    if (member) {
      member.pictureUrl = url;
    }
    return { ok: true, data: { url } };
  }
  const base = `/api/me/channel/members/${encodeURIComponent(id)}/picture`;
  try {
    const { data: prep } = await requestJson<{
      uploadKey: string;
      uploadUrl: string;
    }>(`${base}/prepare`, {
      method: 'POST',
      body: JSON.stringify({ filename: file.name, contentType }),
    });
    await putToStorage(prep.uploadUrl, file, contentType);
    const { data } = await requestJson<{ url: string }>(`${base}/complete`, {
      method: 'POST',
      body: JSON.stringify({ uploadKey: prep.uploadKey }),
    });
    return { ok: true, data: { url: data.url, key: prep.uploadKey } };
  } catch (err) {
    return {
      ok: false,
      error: message(
        err,
        i18n.t('web:accountStringsBatch39.couldNotUploadPicture'),
      ),
    };
  }
}

/** Needs tahti-org#577 (PATCH accepts `pictureUrl: null`). */
export async function clearChannelMemberPicture(
  id: string,
): Promise<MemberResult> {
  if (isStudioMock()) {
    const member = mockMembers.find((item) => item.id === id);
    if (!member) {
      return { ok: false, error: webT()('apiErrors.memberNotFound') };
    }
    member.pictureUrl = null;
    return { ok: true, data: { ...member } };
  }
  try {
    const { data } = await requestJson<ChannelMember>(
      `/api/me/channel/members/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify({ pictureUrl: null }) },
    );
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error: message(
        err,
        i18n.t('web:accountStringsBatch39.couldNotRemovePicture'),
      ),
    };
  }
}

/** Save the roster's display order (every member id, first to last). */
export async function reorderChannelMembers(
  ids: string[],
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isStudioMock()) {
    mockMembers.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
    mockMembers.forEach((member, position) => {
      member.position = position;
    });
    return { ok: true };
  }
  try {
    await requestJson('/api/me/channel/members/reorder', {
      method: 'PUT',
      body: JSON.stringify({ ids }),
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: message(
        err,
        i18n.t('web:accountStringsBatch39.couldNotSaveOrder'),
      ),
    };
  }
}

/** A channel's public credits roster (`GET /api/channels/:slug/members`). */
export async function fetchPublicChannelMembers(
  slug: string,
): Promise<ChannelMember[]> {
  if (isStudioMock()) {
    return [...mockMembers];
  }
  try {
    const { data } = await requestJson<ChannelMember[]>(
      `/api/channels/${encodeURIComponent(slug)}/members`,
    );
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}
