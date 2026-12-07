// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useAuthModalStore } from '../../stores/authModalStore';
import type { TrackPage } from './buildTrackPage';
import { TrackBody as TrackBodyView } from './TrackBody';
import type { TrackEngagement } from './useTrackEngagement';

const engagement = {
  repost: { state: null, set: vi.fn() },
  likeCount: 0,
  repostCount: 0,
} as unknown as TrackEngagement;

function TrackBody({ page }: { page: TrackPage }) {
  return <TrackBodyView page={page} engagement={engagement} />;
}

function pageWith(overrides: Partial<TrackPage>): TrackPage {
  return {
    detail: null,
    comments: [],
    playable: { id: 'sound:s1', title: 'Kaamos', artist: 'Aurora' },
    tracklist: [],
    activeCueId: null,
    relatedTracks: [],
    relatedCollections: [],
    jumpTo: vi.fn(),
    canDeleteComment: () => false,
    removeComment: vi.fn(),
    deletingCommentId: null,
    user: null,
    commentsEnabled: true,
    commentBusy: false,
    submitComment: vi.fn().mockResolvedValue(true),
    ...overrides,
  } as unknown as TrackPage;
}

describe('TrackBody comments empty state', () => {
  afterEach(() => {
    cleanup();
    useAuthModalStore.setState({ isOpen: false, mode: 'login' });
  });

  it('opens the composer from the Comment button', () => {
    render(
      <TrackBody
        page={pageWith({
          user: { id: 'u1', username: 'liina' } as TrackPage['user'],
        })}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Comment' }));

    expect(screen.getByLabelText('Write a comment')).toHaveFocus();
  });

  it('posts a general comment without a timestamp and clears the draft', async () => {
    const submitComment = vi.fn().mockResolvedValue(true);
    render(
      <TrackBody
        page={pageWith({
          user: { id: 'u1', username: 'liina' } as TrackPage['user'],
          submitComment,
        })}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Comment' }));
    const field = screen.getByLabelText('Write a comment');
    fireEvent.change(field, { target: { value: 'Lovely mix' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Post comment' }));
    });

    expect(submitComment).toHaveBeenCalledWith('Lovely mix', {
      timed: false,
      isQuestion: false,
    });
    expect(field).toHaveProperty('value', '');
  });

  it('asks a signed-out visitor to log in', () => {
    render(<TrackBody page={pageWith({})} />);
    fireEvent.click(screen.getByRole('button', { name: 'Log in to comment' }));
    expect(useAuthModalStore.getState().isOpen).toBe(true);
  });

  it('offers nothing when comments are off', () => {
    render(<TrackBody page={pageWith({ commentsEnabled: false })} />);
    expect(screen.getByText('No comments yet.')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
