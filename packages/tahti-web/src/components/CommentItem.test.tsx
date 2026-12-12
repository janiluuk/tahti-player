// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useAuthStore } from '../stores/authStore';
import { CommentItem } from './CommentItem';

const COMMENT = {
  id: 'c1',
  body: '[1:30] Nice drop',
  authorUsername: 'fan',
  authorDisplayName: 'Fan',
  authorAvatarUrl: null,
  createdAt: '2026-09-01T12:00:00.000Z',
};

describe('CommentItem', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-09-03T12:00:00.000Z'));
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    useAuthStore.setState({ user: null });
  });

  it('shows the author and text, and deletes when allowed', () => {
    const onDelete = vi.fn();
    render(
      <ul>
        <CommentItem comment={COMMENT} text="Nice drop" onDelete={onDelete} />
      </ul>,
    );
    expect(screen.getByText('Fan')).toBeTruthy();
    expect(screen.getByText('Nice drop')).toBeTruthy();
    const time = screen.getByText('2 days ago');
    expect(time.tagName).toBe('TIME');
    expect(time.getAttribute('datetime')).toBe(COMMENT.createdAt);
    fireEvent.click(
      screen.getByRole('button', { name: 'Delete comment by Fan' }),
    );
    expect(onDelete).toHaveBeenCalled();
  });

  it('has no delete button without permission', () => {
    render(
      <ul>
        <CommentItem comment={COMMENT} />
      </ul>,
    );
    expect(screen.getByText('[1:30] Nice drop')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Delete/ })).toBeNull();
  });

  it("offers to report someone else's comment", () => {
    render(
      <ul>
        <CommentItem comment={COMMENT} />
      </ul>,
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'Report comment by Fan' }),
    );
    expect(screen.getByText('Harassment or abuse')).toBeTruthy();
  });

  it('has no report button on your own comment', () => {
    useAuthStore.setState({
      user: { username: 'fan' } as ReturnType<
        typeof useAuthStore.getState
      >['user'],
    });
    render(
      <ul>
        <CommentItem comment={COMMENT} />
      </ul>,
    );
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('lets the artist answer under a comment', async () => {
    const onReply = vi.fn(async () => true);
    render(
      <ul>
        <CommentItem comment={COMMENT} onReply={onReply} />
      </ul>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Reply' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Reply to Fan' }), {
      target: { value: 'Thanks for listening' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send reply' }));
    await vi.waitFor(() =>
      expect(onReply).toHaveBeenCalledWith('Thanks for listening'),
    );
    await vi.waitFor(() =>
      expect(
        screen.queryByRole('textbox', { name: 'Reply to Fan' }),
      ).toBeNull(),
    );
  });

  it('folds a long thread to two replies until asked for the rest', () => {
    const replies = ['r1', 'r2', 'r3', 'r4'].map((id) => ({
      ...COMMENT,
      id,
      body: `Answer ${id}`,
    }));
    render(
      <ul>
        <CommentItem comment={COMMENT} replies={replies} />
      </ul>,
    );
    expect(screen.getByText('Answer r2')).toBeTruthy();
    expect(screen.queryByText('Answer r3')).toBeNull();
    fireEvent.click(
      screen.getByRole('button', { name: 'Show 2 more replies' }),
    );
    expect(screen.getByText('Answer r4')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Show fewer replies' }));
    expect(screen.queryByText('Answer r3')).toBeNull();
  });

  it('shows short threads whole, without a toggle', () => {
    render(
      <ul>
        <CommentItem
          comment={COMMENT}
          replies={[{ ...COMMENT, id: 'r1', body: 'Only answer' }]}
        />
      </ul>,
    );
    expect(screen.getByText('Only answer')).toBeTruthy();
    expect(screen.queryByTestId('comment-replies-toggle')).toBeNull();
  });
});
