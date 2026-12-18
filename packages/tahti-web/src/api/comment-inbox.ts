import { webT } from '../lib/webT';
import type { FetchMeta } from './client';
import { getJson, mutate, sendJson } from './http';
import { failMeta, isStudioMock } from './mode';

export type CommentInboxFilter = 'all' | 'questions' | 'unanswered';

export type CommentInboxReply = {
  id: string;
  body: string;
  createdAt: string;
  authorUsername: string;
  authorDisplayName: string;
  authorAvatarUrl: string | null;
};

export type CommentInboxItem = {
  id: string;
  body: string;
  createdAt: string;
  isQuestion: boolean;
  answered: boolean;
  unread: boolean;
  authorUsername: string;
  authorDisplayName: string;
  authorAvatarUrl: string | null;
  target: {
    kind: 'track' | 'channel' | 'event';
    id: string;
    title: string;
    url: string;
  };
  replies: CommentInboxReply[];
};

export type CommentInbox = {
  items: CommentInboxItem[];
  unreadCount: number;
  unansweredQuestionCount: number;
};

const MOCK_META: FetchMeta = { source: 'mock', reason: 'VITE_FORCE_MOCK' };

let mockItems: CommentInboxItem[] | null = null;

function mockState(): CommentInboxItem[] {
  mockItems ??= [
    {
      id: 'inbox-mock-1',
      body: 'Will you play this one live in Helsinki?',
      createdAt: '2026-12-06T18:00:00.000Z',
      isQuestion: true,
      answered: false,
      unread: true,
      authorUsername: 'aurora',
      authorDisplayName: 'Aurora Drift',
      authorAvatarUrl: null,
      target: {
        kind: 'track',
        id: 'northern-lights-archive-2',
        title: 'Polar Night',
        url: '/t/northern-lights-archive-2',
      },
      replies: [],
    },
    {
      id: 'inbox-mock-2',
      body: 'The breakdown at 3:10 is perfect.',
      createdAt: '2026-12-05T09:30:00.000Z',
      isQuestion: false,
      answered: false,
      unread: false,
      authorUsername: 'dj-moonlight',
      authorDisplayName: 'DJ Moonlight',
      authorAvatarUrl: null,
      target: {
        kind: 'channel',
        id: 'demo',
        title: 'Demo Artist',
        url: '/c/demo',
      },
      replies: [],
    },
  ];
  return mockItems;
}

function mockInbox(filter: CommentInboxFilter): CommentInbox {
  const all = mockState();
  const items = all.filter((item) =>
    filter === 'questions'
      ? item.isQuestion
      : filter === 'unanswered'
        ? !item.answered
        : true,
  );
  return {
    items,
    unreadCount: all.filter((item) => item.unread).length,
    unansweredQuestionCount: all.filter(
      (item) => item.isQuestion && !item.answered,
    ).length,
  };
}

const EMPTY: CommentInbox = {
  items: [],
  unreadCount: 0,
  unansweredQuestionCount: 0,
};

/** Studio → Comments: what others wrote on the artist's tracks, channel and
 * events, unanswered questions first. */
export async function fetchCommentInbox(
  filter: CommentInboxFilter = 'all',
): Promise<{ data: CommentInbox; meta: FetchMeta }> {
  if (isStudioMock()) {
    return { data: mockInbox(filter), meta: MOCK_META };
  }
  try {
    const data = await getJson<CommentInbox>(
      `/api/me/comments/inbox?filter=${filter}`,
    );
    return { data, meta: { source: 'api' } };
  } catch (err) {
    return { data: EMPTY, meta: failMeta(err) };
  }
}

export async function markCommentInboxSeen(): Promise<void> {
  if (isStudioMock()) {
    for (const item of mockState()) {
      item.unread = false;
    }
    return;
  }
  await mutate('/api/me/comments/inbox/seen', 'POST');
}

function postPath(target: CommentInboxItem['target']): string {
  const id = encodeURIComponent(target.id);
  if (target.kind === 'track') {
    return `/api/comments/track/${id}`;
  }
  if (target.kind === 'event') {
    return `/api/comments/event/${id}`;
  }
  return `/api/comments/channel/${id}`;
}

/** Answers `item` in its thread, under the comment on the public page. */
export async function replyToInboxComment(
  item: CommentInboxItem,
  body: string,
  me: { username: string; displayName: string; avatarUrl: string | null },
): Promise<
  { ok: true; reply: CommentInboxReply } | { ok: false; error: string }
> {
  const text = body.trim();
  if (isStudioMock()) {
    const reply: CommentInboxReply = {
      id: `inbox-reply-${Date.now()}`,
      body: text,
      createdAt: new Date().toISOString(),
      authorUsername: me.username,
      authorDisplayName: me.displayName,
      authorAvatarUrl: me.avatarUrl,
    };
    const stored = mockState().find((row) => row.id === item.id);
    if (stored) {
      stored.replies.push(reply);
      stored.answered = true;
    }
    return { ok: true, reply };
  }
  try {
    const reply = await sendJson<CommentInboxReply>(
      postPath(item.target),
      'POST',
      {
        body: text,
        parentId: item.id,
      },
    );
    return { ok: true, reply };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : webT()('apiErrors.failed'),
    };
  }
}
