import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { MediaArtworkDefaultProvider } from '@tahti-player/ui';

import * as api from '../api/notifications';
import type { TahtiNotification } from '../api/notifications';
import { useAuthStore } from '../stores/authStore';
import { NotificationsView } from './NotificationsView';

function note(
  id: string,
  extra: Partial<TahtiNotification> = {},
): TahtiNotification {
  return {
    id,
    type: 'NEW_FOLLOWER',
    actor: null,
    title: `Title ${id}`,
    body: null,
    url: null,
    readAt: null,
    sticky: false,
    createdAt: '2026-10-27T10:00:00.000Z',
    ...extra,
  };
}

function renderView() {
  const rootRoute = createRootRoute({ component: () => <NotificationsView /> });
  const router = createRouter({
    routeTree: rootRoute,
    history: createMemoryHistory({ initialEntries: ['/'] }),
  });
  return render(
    <MediaArtworkDefaultProvider value={(seed) => `/artwork/${seed}.webp`}>
      <RouterProvider router={router} />
    </MediaArtworkDefaultProvider>,
  );
}

const signedIn = {
  id: 'user-1',
  email: 'demo@tahti.live',
  username: 'demo',
  displayName: 'Demo',
  role: 'LISTENER',
  isBoard: false,
  isMember: true,
} as const;

describe('NotificationsView', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-27T13:00:00.000Z'));
    useAuthStore.setState({ user: signedIn, hydrated: true, loading: false });
    vi.spyOn(api, 'fetchNotificationUnreadCounts').mockResolvedValue(null);
  });
  afterEach(() => {
    useAuthStore.setState({ user: null, hydrated: true, loading: false });
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('lists notifications, pages older ones and marks one read', async () => {
    const fetch = vi
      .spyOn(api, 'fetchNotifications')
      .mockResolvedValueOnce({
        data: [note('a'), note('b', { readAt: '2026-10-26T10:00:00.000Z' })],
        unreadCount: 1,
        hasMore: true,
        meta: { source: 'api' },
      })
      .mockResolvedValueOnce({
        data: [note('c', { readAt: '2026-10-25T10:00:00.000Z' })],
        unreadCount: 1,
        hasMore: false,
        meta: { source: 'api' },
      });
    const dismiss = vi
      .spyOn(api, 'dismissNotification')
      .mockResolvedValue(undefined);
    renderView();

    expect(await screen.findByText('Title a')).toBeTruthy();
    expect(screen.getByText('1 unread')).toBeTruthy();
    const [when] = screen.getAllByText('3 hours ago');
    expect(when!.tagName).toBe('TIME');
    expect(when!.getAttribute('datetime')).toBe('2026-10-27T10:00:00.000Z');

    fireEvent.click(screen.getByRole('button', { name: 'Show older' }));
    expect(await screen.findByText('Title c')).toBeTruthy();
    expect(fetch).toHaveBeenLastCalledWith('b', undefined);
    expect(screen.queryByRole('button', { name: 'Show older' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Mark read: Title a' }));
    await waitFor(() => expect(dismiss).toHaveBeenCalledWith('a'));
    expect(await screen.findByText('All caught up')).toBeTruthy();
  });

  it('links "your channel" to the artist channel, inside a linked row too', async () => {
    useAuthStore.setState({
      user: { ...signedIn, channel: { slug: 'demo-live', state: 'ACTIVE' } },
      hydrated: true,
      loading: false,
    } as never);
    vi.spyOn(api, 'fetchNotifications').mockResolvedValue({
      data: [
        note('w', {
          title: 'Unusual downloads on your channel',
          body: 'Your channel is back in rotation.',
          url: '/studio/insights',
        }),
      ],
      unreadCount: 1,
      hasMore: false,
      meta: { source: 'api' },
    });
    renderView();

    const links = await screen.findAllByTestId('notification-your-channel');
    expect(links.map((link) => link.textContent)).toEqual([
      'your channel',
      'Your channel',
    ]);
    for (const link of links) {
      expect(link.getAttribute('href')).toBe('/channel/demo-live');
      expect(link.closest('a')).toBe(link);
    }
    expect(
      screen
        .getByRole('link', { name: 'Unusual downloads on your channel' })
        .getAttribute('href'),
    ).toBe('/studio/insights');
  });

  it('leaves "your channel" as text when the user has no channel', async () => {
    vi.spyOn(api, 'fetchNotifications').mockResolvedValue({
      data: [note('n', { title: 'Someone commented on your channel' })],
      unreadCount: 1,
      hasMore: false,
      meta: { source: 'api' },
    });
    renderView();

    expect(
      await screen.findByText('Someone commented on your channel'),
    ).toBeTruthy();
    expect(screen.queryByTestId('notification-your-channel')).toBeNull();
  });

  it('labels each row with its translated kind', async () => {
    vi.spyOn(api, 'fetchNotifications').mockResolvedValue({
      data: [note('fan'), note('motion', { type: 'MOTION_OPENED' })],
      unreadCount: 2,
      hasMore: false,
      meta: { source: 'api' },
    });
    renderView();

    expect(await screen.findByText('Title fan')).toBeTruthy();
    expect(screen.getByText('Social ·')).toBeTruthy();
    expect(screen.getByText('Governance ·')).toBeTruthy();
  });

  it('shows cover thumbs for track notifications', async () => {
    vi.spyOn(api, 'fetchNotifications').mockResolvedValue({
      data: [
        note('track', {
          type: 'NEW_TRACK',
          title: 'Published a track',
          url: '/t/sound-1',
          imageUrl: 'https://cdn.example/cover.jpg',
        }),
        note('like', {
          type: 'NEW_LIKE',
          title: 'Loved your track',
          url: '/t/sound-2',
          imageUrl: null,
        }),
        note('fan', { title: 'New fan' }),
      ],
      unreadCount: 3,
      hasMore: false,
      meta: { source: 'api' },
    });
    renderView();

    expect(await screen.findByText('Published a track')).toBeTruthy();
    expect(screen.getAllByTestId('notification-cover-thumb')).toHaveLength(2);
  });

  it('keeps sticky notices unread on Mark all read', async () => {
    vi.spyOn(api, 'fetchNotifications').mockResolvedValue({
      data: [note('policy', { sticky: true }), note('plain')],
      unreadCount: 2,
      hasMore: false,
      meta: { source: 'api' },
    });
    const all = vi
      .spyOn(api, 'markAllNotificationsRead')
      .mockResolvedValue(undefined);
    renderView();

    fireEvent.click(
      await screen.findByRole('button', { name: 'Mark all read' }),
    );
    await waitFor(() => expect(all).toHaveBeenCalled());
    expect(await screen.findByText('1 unread')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Acknowledge' })).toBeTruthy();
  });

  it('removes a read notification and clears every read one', async () => {
    vi.spyOn(api, 'fetchNotifications').mockResolvedValue({
      data: [
        note('new'),
        note('old1', { readAt: '2026-10-26T10:00:00.000Z' }),
        note('old2', { readAt: '2026-10-25T10:00:00.000Z' }),
      ],
      unreadCount: 1,
      hasMore: false,
      meta: { source: 'api' },
    });
    const remove = vi
      .spyOn(api, 'removeNotification')
      .mockResolvedValue(undefined);
    const clear = vi.spyOn(api, 'clearReadNotifications').mockResolvedValue(1);
    renderView();

    fireEvent.click(
      await screen.findByRole('button', { name: 'Remove: Title old1' }),
    );
    await waitFor(() => expect(remove).toHaveBeenCalledWith('old1'));
    await waitFor(() => expect(screen.queryByText('Title old1')).toBeNull());
    expect(
      screen.queryByRole('button', { name: 'Remove: Title new' }),
    ).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Clear read' }));
    await waitFor(() => expect(clear).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByText('Title old2')).toBeNull());
    expect(screen.getByText('Title new')).toBeTruthy();
    expect(
      (screen.getByRole('button', { name: 'Clear read' }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
  });

  it('shows unread counts on the kind chips and refreshes them', async () => {
    vi.spyOn(api, 'fetchNotifications').mockResolvedValue({
      data: [note('a')],
      unreadCount: 1,
      hasMore: false,
      meta: { source: 'api' },
    });
    vi.spyOn(api, 'dismissNotification').mockResolvedValue(undefined);
    const counts = vi
      .spyOn(api, 'fetchNotificationUnreadCounts')
      .mockResolvedValueOnce({
        total: 3,
        byKind: { social: 2, music: 0, money: 1, governance: 0, other: 0 },
      })
      .mockResolvedValue({
        total: 2,
        byKind: { social: 1, music: 0, money: 1, governance: 0, other: 0 },
      });
    renderView();

    expect(
      await screen.findByRole('radio', { name: 'Social (2)' }),
    ).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Money (1)' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Music' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Mark read: Title a' }));
    expect(
      await screen.findByRole('radio', { name: 'Social (1)' }),
    ).toBeTruthy();
    expect(counts.mock.calls.length).toBeGreaterThanOrEqual(2);
  });

  it('labels each row with its kind under All only', async () => {
    vi.spyOn(api, 'fetchNotifications').mockResolvedValue({
      data: [note('a', { type: 'PAYOUT_SENT' })],
      unreadCount: 1,
      hasMore: false,
      meta: { source: 'api' },
    });
    renderView();
    expect(await screen.findByText(/^Money ·/)).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: /^Money/ }));
    await waitFor(() => expect(screen.queryByText(/^Money ·/)).toBeNull());
  });

  it('marks failed Studio work', async () => {
    vi.spyOn(api, 'fetchNotifications').mockResolvedValue({
      data: [
        note('a', { type: 'BACKGROUND_JOB_FAILED', title: 'Upload failed' }),
        note('b', { type: 'BACKGROUND_JOB_DONE', title: 'Render ready' }),
      ],
      unreadCount: 2,
      hasMore: false,
      meta: { source: 'api' },
    });
    renderView();
    expect(await screen.findByText('Upload failed')).toBeTruthy();
    expect(screen.getAllByText('Failed')).toHaveLength(1);
  });

  it('shows a retry when the inbox fails to load', async () => {
    vi.spyOn(api, 'fetchNotifications').mockResolvedValue({
      data: [],
      unreadCount: 0,
      hasMore: false,
      meta: { source: 'api', reason: 'HTTP 500' },
    });
    renderView();
    expect(
      await screen.findByText('Could not load notifications'),
    ).toBeTruthy();
  });

  it('asks a signed-out visitor to sign in', async () => {
    useAuthStore.setState({ user: null, hydrated: true, loading: false });
    renderView();
    expect(
      await screen.findByText('Sign in to see your notifications'),
    ).toBeTruthy();
  });
});
