import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ChatView } from './ChatView';

const directory = [
  {
    slug: 'tahti-selects',
    username: 'tahti-selects',
    displayName: 'Tahti Selects',
  },
  { slug: 'quiet-room', username: 'quiet', displayName: 'Quiet Room' },
  { slug: 'night-drive', username: 'night', displayName: 'Night Drive' },
].map((item) => ({ ...item, avatarUrl: null, genres: [] }));

vi.mock('../api/client', () => ({
  fetchDirectory: vi.fn(async () => ({ data: { items: directory } })),
  fetchChatHistory: vi.fn(async (slug: string) => ({
    data:
      slug === 'night-drive'
        ? [
            { id: 'a', handle: 'fan', text: 'hi', ts: Date.now() - 60_000 },
            { id: 'b', handle: 'fan', text: 'yo', ts: Date.now() - 120_000 },
          ]
        : slug === 'tahti-selects'
          ? [
              {
                id: 's',
                handle: 'host',
                text: 'welcome',
                ts: Date.now() - 30_000,
              },
            ]
          : [],
  })),
}));
vi.mock('../components/ChannelChatPanel', () => ({
  ChannelChatPanel: ({ slug }: { slug: string }) => {
    const [joined, setJoined] = useState(false);
    return (
      <button type="button" onClick={() => setJoined(true)}>
        {joined ? `joined ${slug}` : `join ${slug}`}
      </button>
    );
  },
}));

describe('ChatView', () => {
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it('starts the next channel’s chat from scratch instead of keeping the joined state', async () => {
    function Host() {
      const [slug, setSlug] = useState('night-drive');
      return (
        <>
          <button type="button" onClick={() => setSlug('aurora-fm')}>
            other channel
          </button>
          <ChatView slug={slug} />
        </>
      );
    }
    const router = createRouter({
      routeTree: createRootRoute({ component: Host }),
      history: createMemoryHistory({ initialEntries: ['/'] }),
    });
    await act(async () => {
      render(<RouterProvider router={router} />);
    });

    fireEvent.click(screen.getByRole('button', { name: 'join night-drive' }));
    expect(
      screen.getByRole('button', { name: 'joined night-drive' }),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'other channel' }));

    expect(screen.getByRole('button', { name: 'join aurora-fm' })).toBeTruthy();
  });

  it('opens Tahti - Yleinen full screen with tabs for other active rooms', async () => {
    const router = createRouter({
      routeTree: createRootRoute({
        component: () => <ChatView slug="tahti-selects" />,
      }),
      history: createMemoryHistory({ initialEntries: ['/'] }),
    });
    await act(async () => {
      render(<RouterProvider router={router} />);
    });

    expect(
      await screen.findByRole('heading', { name: 'Community chat' }),
    ).toBeTruthy();
    expect(screen.getByTestId('chat-room-tabs')).toBeTruthy();
    expect(screen.getByTestId('chat-room-tab-tahti-selects')).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByTestId('chat-room-tab-tahti-selects')).toHaveTextContent(
      'Tahti - Yleinen',
    );
    expect(await screen.findByTestId('chat-room-tab-night-drive')).toBeTruthy();
    expect(screen.queryByTestId('chat-room-tab-quiet-room')).toBeNull();
    expect(
      screen.getByRole('button', { name: 'join tahti-selects' }),
    ).toBeTruthy();
  });

  it('shows a subtle unread count on inactive rooms with new messages', async () => {
    localStorage.setItem(
      'tahti-web-chat-last-read',
      JSON.stringify({ 'night-drive': 1 }),
    );
    const router = createRouter({
      routeTree: createRootRoute({
        component: () => <ChatView slug="tahti-selects" />,
      }),
      history: createMemoryHistory({ initialEntries: ['/'] }),
    });
    await act(async () => {
      render(<RouterProvider router={router} />);
    });

    const tab = await screen.findByTestId('chat-room-tab-night-drive');
    expect(tab).toHaveAttribute('data-unread', '2');
    expect(tab).toHaveTextContent('2');
  });
});
