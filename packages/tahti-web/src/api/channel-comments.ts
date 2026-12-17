import { i18n } from '@tahti-player/i18n';

import type { FetchMeta } from './client';
import { getJson } from './http';
import { mockFixture } from './lazy-mock/mock-overrides';
import { failMeta, isForceMock } from './mode';
import { requestJson } from './request-json';
import type { TrackComment } from './types';

let mockComments: TrackComment[] = [
  {
    id: 'mock-channel-comment-1',
    body: 'Best Sunday stream around.',
    authorUsername: 'listener',
    authorDisplayName: 'Listener One',
    authorAvatarUrl: null,
    createdAt: '2026-09-20T18:00:00.000Z',
  },
];

export async function fetchChannelComments(slug: string): Promise<{
  data: { comments: TrackComment[]; commentsEnabled: boolean } | null;
  meta: FetchMeta;
}> {
  if (isForceMock()) {
    return {
      data: mockFixture(
        'channelComments',
        { comments: mockComments, commentsEnabled: true },
        slug,
      ),
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const data = await getJson<{
      comments: TrackComment[];
      commentsEnabled: boolean;
    }>(`/api/comments/channel/${encodeURIComponent(slug)}`);
    return {
      data: {
        comments: Array.isArray(data.comments) ? data.comments : [],
        commentsEnabled: data.commentsEnabled,
      },
      meta: { source: 'api' },
    };
  } catch (err) {
    return { data: null, meta: failMeta(err) };
  }
}

export async function postChannelComment(
  slug: string,
  body: string,
  options: { isQuestion?: boolean; parentId?: string } = {},
): Promise<{ ok: true; data: TrackComment } | { ok: false; error: string }> {
  if (isForceMock()) {
    const comment: TrackComment = {
      id: `mock-channel-comment-${Date.now()}`,
      body,
      authorUsername: 'you',
      authorDisplayName: 'You',
      authorAvatarUrl: null,
      createdAt: new Date().toISOString(),
      isQuestion: options.isQuestion ?? false,
      parentId: options.parentId ?? null,
    };
    mockComments = [...mockComments, comment];
    return { ok: true, data: comment };
  }
  try {
    const { data } = await requestJson<TrackComment>(
      `/api/comments/channel/${encodeURIComponent(slug)}`,
      {
        method: 'POST',
        body: JSON.stringify({
          body,
          isQuestion: options.isQuestion,
          parentId: options.parentId,
        }),
      },
    );
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('web:batch55.couldNotPostComment'),
    };
  }
}
