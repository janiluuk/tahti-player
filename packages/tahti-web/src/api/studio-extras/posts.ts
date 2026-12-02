import { i18n } from '@tahti-player/i18n';

import type { FetchMeta } from '.././client';
import { failMeta, isForceMock } from '.././mode';
import { requestJson } from '.././request-json';
import type { PostCategory } from '../community-stories';
import { putToStorage } from '../storage-upload';

export type ArtistPost = {
  id: string;
  title: string | null;
  body: string;
  linkUrl: string | null;
  linkLabel: string | null;
  images: string[];
  publishAt: string;
  createdAt: string;
  /** Sent once tahti-org ships post categories; older APIs leave it out. */
  category?: PostCategory;
};

export type NewsletterDraft = {
  id: string;
  subject: string;
  bodyMd?: string;
  state?: string;
  subscribersOnly?: boolean;
  createdAt?: string;
  sentAt?: string | null;
  /** How the emails ended up — sent by tahti-org since #628. */
  delivery?: NewsletterDelivery;
};

export type NewsletterDelivery = {
  queued: number;
  sent: number;
  failed: number;
  bounced: number;
};

function defaultMockPosts(): ArtistPost[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'post-mock-1',
      title: 'New set up',
      body: 'Archive just dropped — listen on the channel.',
      linkUrl: null,
      linkLabel: null,
      images: [],
      publishAt: now,
      createdAt: now,
    },
  ];
}

function defaultMockDrafts(): NewsletterDraft[] {
  return [
    {
      id: 'nl-mock-1',
      subject: 'This week on the channel',
      bodyMd: 'Thanks for tuning in.',
      state: 'DRAFT',
      subscribersOnly: false,
      createdAt: new Date().toISOString(),
      sentAt: null,
    },
  ];
}

export let mockPosts: ArtistPost[] = defaultMockPosts();

export let mockDrafts: NewsletterDraft[] = defaultMockDrafts();

export function resetMockArtistPosts(): void {
  mockPosts = defaultMockPosts();
}

export function resetMockNewsletterDrafts(): void {
  mockDrafts = defaultMockDrafts();
}

export async function fetchArtistPosts(): Promise<{
  data: ArtistPost[];
  meta: FetchMeta;
}> {
  if (isForceMock()) {
    return {
      data: mockPosts.map((post) => ({ ...post, images: [...post.images] })),
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const { data } = await requestJson<ArtistPost[]>('/api/me/posts');
    return {
      data: Array.isArray(data)
        ? data.map((post) => ({ ...post, images: post.images ?? [] }))
        : [],
      meta: { source: 'api' },
    };
  } catch (err) {
    return { data: [], meta: failMeta(err) };
  }
}

export async function fetchChannelPosts(slug: string): Promise<{
  data: ArtistPost[];
  meta: FetchMeta;
}> {
  if (isForceMock()) {
    return {
      data: mockPosts.map((post) => ({ ...post, images: [...post.images] })),
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const { data } = await requestJson<ArtistPost[]>(
      `/api/channels/${encodeURIComponent(slug)}/posts`,
    );
    return {
      data: Array.isArray(data)
        ? data.map((post) => ({ ...post, images: post.images ?? [] }))
        : [],
      meta: { source: 'api' },
    };
  } catch (err) {
    return { data: [], meta: failMeta(err) };
  }
}

/** A post whose publish time is still ahead - the API keeps it off the
 * public channel and follower feeds until then. */
export function isScheduledPost(
  post: Pick<ArtistPost, 'publishAt'>,
  now: number = Date.now(),
): boolean {
  const at = new Date(post.publishAt).getTime();
  return Number.isFinite(at) && at > now;
}

export async function createArtistPost(input: {
  title?: string;
  body: string;
  linkUrl?: string;
  linkLabel?: string;
  /** ISO time; omit to publish now, a future time schedules the post. */
  publishAt?: string;
  category?: PostCategory;
}): Promise<{ ok: true; data: ArtistPost } | { ok: false; error: string }> {
  if (isForceMock()) {
    const row: ArtistPost = {
      id: `post-mock-${Date.now()}`,
      title: input.title ?? null,
      body: input.body,
      linkUrl: input.linkUrl ?? null,
      linkLabel: input.linkLabel ?? null,
      images: [],
      publishAt: input.publishAt ?? new Date().toISOString(),
      createdAt: new Date().toISOString(),
      category: input.category ?? 'STORY',
    };
    mockPosts = [row, ...mockPosts];
    return { ok: true, data: row };
  }
  try {
    const { data } = await requestJson<ArtistPost>('/api/me/posts', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return { ok: true, data: { ...data, images: data.images ?? [] } };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('web:apiErrors.createFailed'),
    };
  }
}

/** Fields to change on an existing post; `null` clears an optional field. */
export type ArtistPostPatch = {
  title?: string | null;
  body?: string;
  linkUrl?: string | null;
  linkLabel?: string | null;
  /** ISO time; a future time reschedules, now/past publishes. */
  publishAt?: string;
  category?: PostCategory;
};

export async function updateArtistPost(
  id: string,
  patch: ArtistPostPatch,
): Promise<{ ok: true; data: ArtistPost } | { ok: false; error: string }> {
  if (isForceMock()) {
    const current = mockPosts.find((post) => post.id === id);
    if (!current) {
      return { ok: false, error: i18n.t('web:apiErrors.postNotFound') };
    }
    const data: ArtistPost = { ...current, ...patch };
    mockPosts = mockPosts.map((post) => (post.id === id ? data : post));
    return { ok: true, data };
  }
  try {
    const { data } = await requestJson<ArtistPost>(
      `/api/me/posts/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify(patch) },
    );
    return { ok: true, data: { ...data, images: data.images ?? [] } };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : i18n.t('web:apiErrors.saveFailed'),
    };
  }
}

/** Appends `file` to the post. `key` is the stored image's bucket key, for
 * keeping the original it was cropped from (null in mock mode). */
export async function uploadArtistPostImage(
  postId: string,
  file: File,
): Promise<
  | { ok: true; data: ArtistPost; key: string | null }
  | { ok: false; error: string }
> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    return { ok: false, error: i18n.t('web:apiErrors.chooseAJpegPngOrWebp') };
  }
  if (isForceMock()) {
    const imageUrl = URL.createObjectURL(file);
    const current = mockPosts.find((post) => post.id === postId);
    if (!current) {
      return { ok: false, error: i18n.t('web:apiErrors.postNotFound') };
    }
    const data = { ...current, images: [...current.images, imageUrl] };
    mockPosts = mockPosts.map((post) => (post.id === postId ? data : post));
    return { ok: true, data, key: null };
  }
  try {
    const prepared = await requestJson<{
      uploadKey: string;
      uploadUrl: string;
    }>(`/api/me/posts/${encodeURIComponent(postId)}/images/prepare`, {
      method: 'POST',
      body: JSON.stringify({ filename: file.name, contentType: file.type }),
    });
    await putToStorage(prepared.data.uploadUrl, file, file.type);
    const { data } = await requestJson<ArtistPost>(
      `/api/me/posts/${encodeURIComponent(postId)}/images/complete`,
      {
        method: 'POST',
        body: JSON.stringify({ uploadKey: prepared.data.uploadKey }),
      },
    );
    return {
      ok: true,
      data: { ...data, images: data.images ?? [] },
      key: prepared.data.uploadKey,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('web:apiErrors.imageUploadFailed'),
    };
  }
}

export async function deleteArtistPost(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isForceMock()) {
    mockPosts = mockPosts.filter((p) => p.id !== id);
    return { ok: true };
  }
  try {
    await requestJson(`/api/me/posts/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('web:apiErrors.deleteFailed'),
    };
  }
}

export async function fetchNewsletterDrafts(): Promise<{
  data: NewsletterDraft[];
  meta: FetchMeta;
}> {
  if (isForceMock()) {
    return {
      data: [...mockDrafts],
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const { data } = await requestJson<
      | NewsletterDraft[]
      | { drafts: NewsletterDraft[]; page?: number; total?: number }
    >('/api/me/newsletter/drafts?page=1&limit=50');
    const list = Array.isArray(data) ? data : (data.drafts ?? []);
    return { data: list, meta: { source: 'api' } };
  } catch (err) {
    return { data: [], meta: failMeta(err) };
  }
}

export async function deleteNewsletterDraft(
  draftId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isForceMock()) {
    const draft = mockDrafts.find((entry) => entry.id === draftId);
    if (!draft) {
      return { ok: false, error: i18n.t('web:apiErrors.draftNotFound') };
    }
    if (draft.state === 'QUEUED') {
      return {
        ok: false,
        error: i18n.t('web:apiErrors.waitForTheSendToFinish'),
      };
    }
    mockDrafts = mockDrafts.filter((entry) => entry.id !== draftId);
    return { ok: true };
  }
  try {
    await requestJson(
      `/api/me/newsletter/drafts/${encodeURIComponent(draftId)}`,
      { method: 'DELETE' },
    );
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('web:apiErrors.deleteFailed'),
    };
  }
}

export async function sendNewsletterDraft(
  draftId: string,
  audience?: 'all' | 'fans',
): Promise<{ ok: true; queued?: number } | { ok: false; error: string }> {
  if (isForceMock()) {
    mockDrafts = mockDrafts.map((d) =>
      d.id === draftId
        ? { ...d, state: 'SENT', sentAt: new Date().toISOString() }
        : d,
    );
    return { ok: true, queued: 3 };
  }
  try {
    const { data } = await requestJson<{ queued?: number; ok?: boolean }>(
      `/api/me/newsletter/send/${encodeURIComponent(draftId)}`,
      { method: 'POST', body: JSON.stringify({ audience }) },
    );
    return { ok: true, queued: data.queued };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : i18n.t('web:apiErrors.sendFailed'),
    };
  }
}

export async function createNewsletterDraft(input: {
  subject: string;
  bodyMd: string;
  subscribersOnly?: boolean;
}): Promise<
  { ok: true; data: NewsletterDraft } | { ok: false; error: string }
> {
  if (isForceMock()) {
    const row: NewsletterDraft = {
      id: `nl-mock-${Date.now()}`,
      subject: input.subject,
      bodyMd: input.bodyMd,
      state: 'DRAFT',
      subscribersOnly: input.subscribersOnly ?? false,
      createdAt: new Date().toISOString(),
      sentAt: null,
    };
    mockDrafts = [row, ...mockDrafts];
    return { ok: true, data: row };
  }
  try {
    const { data } = await requestJson<NewsletterDraft>(
      '/api/me/newsletter/drafts',
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
    );
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('web:apiErrors.createFailed'),
    };
  }
}

/** Fire-and-forget emoji reaction (no auth required on Tahti). */
export async function postChatReaction(
  slug: string,
  emoji: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isForceMock()) {
    return { ok: true };
  }
  try {
    await requestJson(`/api/chat/${encodeURIComponent(slug)}/react`, {
      method: 'POST',
      body: JSON.stringify({ emoji }),
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('web:apiErrors.reactFailed'),
    };
  }
}

export type NewsletterSubscriberStats = {
  total: number;
  confirmed: number;
  newLast30Days: number;
  fanSubscriberCount: number;
};

export async function fetchNewsletterSubscriberStats(): Promise<{
  data: NewsletterSubscriberStats | null;
  meta: FetchMeta;
}> {
  if (isForceMock()) {
    return {
      data: {
        total: 48,
        confirmed: 41,
        newLast30Days: 6,
        fanSubscriberCount: 9,
      },
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const { data } = await requestJson<NewsletterSubscriberStats>(
      '/api/me/newsletter/subscribers',
    );
    return { data, meta: { source: 'api' } };
  } catch (err) {
    return { data: null, meta: failMeta(err) };
  }
}
