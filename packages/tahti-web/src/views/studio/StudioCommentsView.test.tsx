// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  screen,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import * as api from '../../api/comment-inbox';
import type { CommentInbox, CommentInboxItem } from '../../api/comment-inbox';
import { clearSnapshots } from '../../lib/useSnapshotFetch';
import { useAuthStore } from '../../stores/authStore';
import { renderWithRouter } from '../../test/renderWithRouter';
import { StudioCommentsView } from './StudioCommentsView';

function item(patch: Partial<CommentInboxItem> = {}): CommentInboxItem {
  return {
    id: 'c1',
    body: 'Will you play Helsinki?',
    createdAt: '2026-12-06T18:00:00.000Z',
    isQuestion: true,
    answered: false,
    unread: true,
    authorUsername: 'fan',
    authorDisplayName: 'Curious Fan',
    authorAvatarUrl: null,
    target: {
      kind: 'channel',
      id: 'artist',
      title: 'An Artist',
      url: '/c/artist',
    },
    replies: [],
    ...patch,
  };
}

function serve(inbox: CommentInbox) {
  return vi.spyOn(api, 'fetchCommentInbox').mockResolvedValue({
    data: inbox,
    meta: { source: 'api' },
  });
}

beforeEach(() => {
  clearSnapshots();
  useAuthStore.setState({
    user: {
      id: 'user-1',
      email: 'artist@tahti.live',
      username: 'artist',
      displayName: 'An Artist',
      role: 'ARTIST',
      isBoard: false,
      isMember: true,
      channel: { slug: 'artist', state: 'OFFLINE' },
    },
    hydrated: true,
    loading: false,
    profileLoaded: true,
  } as never);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  useAuthStore.setState({ user: null, hydrated: true, loading: false });
});

describe('StudioCommentsView', () => {
  it('lists questions and comments, marks them seen and answers in the thread', async () => {
    serve({
      items: [
        item(),
        item({
          id: 'c2',
          body: 'Lovely mix',
          isQuestion: false,
          unread: false,
        }),
      ],
      unreadCount: 1,
      unansweredQuestionCount: 1,
    });
    const seen = vi.spyOn(api, 'markCommentInboxSeen').mockResolvedValue();
    const reply = vi.spyOn(api, 'replyToInboxComment').mockResolvedValue({
      ok: true,
      reply: {
        id: 'r1',
        body: 'Yes, in March!',
        createdAt: '2026-12-07T10:00:00.000Z',
        authorUsername: 'artist',
        authorDisplayName: 'An Artist',
        authorAvatarUrl: null,
      },
    });
    await renderWithRouter(<StudioCommentsView />);

    const rows = await screen.findAllByTestId('comment-inbox-item');
    expect(rows).toHaveLength(2);
    expect(within(rows[0]!).getByText('Question')).toBeInTheDocument();
    expect(within(rows[0]!).getByText('New')).toBeInTheDocument();
    expect(
      screen.getByRole('radio', { name: /Questions \(1\)/ }),
    ).toBeInTheDocument();
    expect(seen).toHaveBeenCalled();

    fireEvent.click(within(rows[0]!).getByRole('button', { name: 'Reply' }));
    fireEvent.change(within(rows[0]!).getByLabelText('Reply to Curious Fan'), {
      target: { value: 'Yes, in March!' },
    });
    await act(async () => {
      fireEvent.click(
        within(rows[0]!).getByRole('button', { name: 'Send reply' }),
      );
    });
    expect(reply).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'c1' }),
      'Yes, in March!',
      expect.objectContaining({ username: 'artist' }),
    );
    expect(
      await within(rows[0]!).findByText('Yes, in March!'),
    ).toBeInTheDocument();
  });

  it('asks the API for questions only when that filter is picked', async () => {
    const fetch = serve({
      items: [],
      unreadCount: 0,
      unansweredQuestionCount: 0,
    });
    await renderWithRouter(<StudioCommentsView />);
    expect(await screen.findByText('Nothing here yet')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: 'Questions' }));
    expect(fetch).toHaveBeenLastCalledWith('questions');
  });
});
