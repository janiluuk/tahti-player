// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import * as listen from '../../api/listen';
import type { RepostFeedItem } from '../../api/types';
import { usePlayerStore } from '../../stores/playerStore';
import { RecentRepostsWidget } from './RecentRepostsWidget';

const navigate = vi.fn();

vi.mock('@tanstack/react-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-router')>()),
  useNavigate: () => navigate,
  Link: ({
    children,
    className,
  }: {
    children: unknown;
    className?: string;
  }) => <a className={className}>{children as never}</a>,
}));

const repost: RepostFeedItem = {
  kind: 'repost',
  id: 'u1:s1',
  soundId: 's1',
  date: new Date(Date.now() - 2 * 3_600_000).toISOString(),
  artist: {
    username: 'listener',
    displayName: 'Night Listener',
    avatarUrl: null,
  },
  title: 'Warehouse Set',
  contentType: 'DJ_SET',
  bannerUrl: null,
  channelSlug: 'dj-moon',
  trackArtist: { username: 'dj-moon', displayName: 'DJ Moon', avatarUrl: null },
  audioUrl: 'https://cdn.example/set.mp3',
};

describe('RecentRepostsWidget', () => {
  beforeEach(() => {
    navigate.mockReset();
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('shows who reposted which set and by whom, and plays it', async () => {
    vi.spyOn(listen, 'fetchRecentReposts').mockResolvedValue({
      data: [repost],
      meta: { source: 'api' },
    });
    const play = vi.fn();
    usePlayerStore.setState({ play } as never);
    render(<RecentRepostsWidget />);
    expect(await screen.findByText('Recently reposted')).toBeTruthy();
    expect(screen.getByText('reposted a set')).toBeTruthy();
    expect(screen.getByText('Warehouse Set')).toBeTruthy();
    expect(screen.getByText('by DJ Moon')).toBeTruthy();
    expect(screen.getByText('Night Listener')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Play Warehouse Set/ }));
    expect(play).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'sound:s1', artist: 'DJ Moon' }),
    );
  });

  it('renders nothing when nobody has reposted anything', async () => {
    const spy = vi
      .spyOn(listen, 'fetchRecentReposts')
      .mockResolvedValue({ data: [], meta: { source: 'api' } });
    const { container } = render(<RecentRepostsWidget />);
    await vi.waitFor(() => expect(spy).toHaveBeenCalled());
    expect(container.innerHTML).toBe('');
  });
});
