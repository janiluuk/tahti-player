// @vitest-environment jsdom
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
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { CollectionItemContribution } from '../api/collection-contribution';
import type { CollectionItem, PublicCollection } from '../api/types';
import { useAuthStore, type AuthUser } from '../stores/authStore';
import { usePlayerStore } from '../stores/playerStore';
import { CollectionView } from './CollectionView';

const TEST_ROW_HEIGHT = 42;

vi.mock('@tanstack/react-virtual', () => ({
  useVirtualizer: (opts: { count: number }) => {
    const count = Math.max(0, Number(opts?.count ?? 0));
    return {
      getVirtualItems: () =>
        Array.from({ length: count }).map((_, i) => ({
          index: i,
          start: i * TEST_ROW_HEIGHT,
          end: (i + 1) * TEST_ROW_HEIGHT,
          key: i,
          size: TEST_ROW_HEIGHT,
        })),
      getTotalSize: () => count * TEST_ROW_HEIGHT,
    };
  },
}));

let collection: PublicCollection;
let fetchCollectionImpl: () => Promise<{
  data: PublicCollection;
  meta: { source: 'api' | 'mock'; reason?: string };
}>;

vi.mock('../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/client')>();
  return {
    ...actual,
    fetchCollection: () => fetchCollectionImpl(),
    fetchCollectionSubscription: async () => null,
  };
});

let studioItemCount = 0;

vi.mock('../api/studio', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/studio')>();
  return {
    ...actual,
    fetchStudioCollection: async () => ({
      data: {
        id: 'c1',
        slug: 'road-trip',
        name: 'Road trip',
        style: 'PLAYLIST',
        isPublic: true,
        trackSortMode: 'MANUAL',
        items: Array.from({ length: studioItemCount }, (_, i) => ({
          id: `ci-${i}`,
          position: i,
          sound: { id: `s${i}`, title: `Track ${i}` },
        })),
      },
      meta: { source: 'api' },
    }),
  };
});

function item(
  n: number,
  contribution: CollectionItemContribution = {},
): CollectionItem & CollectionItemContribution {
  return {
    position: n,
    release: null,
    sound: {
      id: `s${n}`,
      title: `Track ${n}`,
      audioUrl: `https://cdn.example/s${n}.mp3`,
      channel: { slug: 'chan' },
    },
    ...contribution,
  };
}

function makeCollection(items: CollectionItem[]): PublicCollection {
  return {
    slug: 'road-trip',
    name: 'Road trip',
    isPublic: true,
    collaborative: true,
    user: { username: 'owner', displayName: 'Owner' },
    items,
    links: { page: '', rss: '' },
  };
}

async function mountView() {
  const router = createRouter({
    routeTree: createRootRoute({
      component: () => <CollectionView slug="road-trip" />,
    }),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  });
  await act(async () => {
    render(<RouterProvider router={router} />);
  });
}

async function renderView() {
  await mountView();
  await screen.findByText('Track 1');
}

beforeEach(() => {
  fetchCollectionImpl = async () => ({
    data: collection,
    meta: { source: 'api' as const },
  });
});

afterEach(() => {
  cleanup();
  useAuthStore.setState({ user: null });
});

describe('CollectionView reporting', () => {
  it('lets a visitor report a public collection', async () => {
    collection = makeCollection([item(1)]);
    await renderView();
    fireEvent.click(screen.getByTestId('collection-more-actions'));
    expect(
      await screen.findByRole('button', { name: 'Report' }),
    ).toBeInTheDocument();
  });

  it('hides the report button from the owner', async () => {
    useAuthStore.setState({ user: { username: 'owner' } as AuthUser });
    collection = makeCollection([item(1)]);
    await renderView();
    fireEvent.click(screen.getByTestId('collection-more-actions'));
    expect(
      await screen.findByRole('button', { name: 'Embed' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Report' }),
    ).not.toBeInTheDocument();
  });
});

describe('CollectionView header actions', () => {
  it('shows one Favorite control to a visitor', async () => {
    collection = makeCollection([item(1)]);
    await renderView();
    expect(
      screen.getAllByRole('button', { name: 'Favorite Road trip' }),
    ).toHaveLength(1);
  });

  it('gives the owner Sort sounds when the collection has two or more sounds', async () => {
    studioItemCount = 2;
    useAuthStore.setState({ user: { username: 'owner' } as AuthUser });
    collection = makeCollection([item(1), item(2)]);
    await renderView();
    expect(
      await screen.findByRole('button', { name: 'Sort sounds' }),
    ).toBeInTheDocument();
  });

  it('shows no Sort sounds to a visitor', async () => {
    studioItemCount = 2;
    collection = makeCollection([item(1), item(2)]);
    await renderView();
    expect(
      screen.queryByRole('button', { name: 'Sort sounds' }),
    ).not.toBeInTheDocument();
  });
});

describe('CollectionView contributions', () => {
  it("credits other people's additions by username and shows their note", async () => {
    collection = makeCollection([
      item(1, {
        addedBy: { username: 'mira', displayName: 'mira@example.com' },
        addNote: 'Perfect for the drive home',
      }),
      item(2, {
        addedBy: { username: 'owner', displayName: 'Owner' },
        addNote: null,
      }),
      item(3),
    ]);
    await renderView();

    const lines = screen.getAllByTestId('collection-contribution');
    expect(lines).toHaveLength(1);
    expect(lines[0]).toHaveTextContent(
      'Added by @mira · “Perfect for the drive home”',
    );
    expect(
      within(lines[0]!).getByRole('link', { name: '@mira' }),
    ).toHaveAttribute('href', '/u/mira');
    expect(screen.queryByText(/mira@example\.com/)).not.toBeInTheDocument();
  });

  it("shows the owner's own note without crediting them", async () => {
    collection = makeCollection([
      item(1, {
        addedBy: { username: 'owner', displayName: 'Owner' },
        addNote: 'Opener',
      }),
    ]);
    await renderView();

    const line = screen.getByTestId('collection-contribution');
    expect(line).toHaveTextContent('“Opener”');
    expect(line).not.toHaveTextContent('Added by');
  });

  it('shows no contribution line when the API omits the fields', async () => {
    collection = makeCollection([item(1)]);
    await renderView();

    expect(
      screen.queryByTestId('collection-contribution'),
    ).not.toBeInTheDocument();
  });
});

describe('CollectionView load errors', () => {
  it('shows a retryable error when the collection API fails', async () => {
    collection = makeCollection([item(1)]);
    fetchCollectionImpl = vi
      .fn<typeof fetchCollectionImpl>()
      .mockRejectedValueOnce(new Error('/api/v1/collections/road-trip → 500'))
      .mockResolvedValue({ data: collection, meta: { source: 'api' } });
    await mountView();

    expect(
      await screen.findByText('Could not load this collection'),
    ).toBeTruthy();
    expect(screen.queryByText('Collection not found')).toBeNull();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    });
    expect(await screen.findByText('Track 1')).toBeTruthy();
  });

  it('shows the error state when the API meta carries a reason', async () => {
    collection = makeCollection([]);
    fetchCollectionImpl = async () => ({
      data: collection,
      meta: { source: 'api', reason: 'boom' },
    });
    await mountView();

    expect(
      await screen.findByText('Could not load this collection'),
    ).toBeTruthy();
    expect(screen.getByText('boom')).toBeTruthy();
  });
});

describe('CollectionView snapshot', () => {
  it('shows the last loaded collection at once on a revisit', async () => {
    collection = makeCollection([item(1)]);
    await renderView();
    cleanup();

    fetchCollectionImpl = () => new Promise(() => {});
    await mountView();
    expect(screen.getByText('Track 1')).toBeTruthy();
    expect(screen.queryByText('Loading collection…')).toBeNull();
  });

  it('keeps the saved collection and says the refresh failed', async () => {
    collection = makeCollection([item(1)]);
    await renderView();
    cleanup();

    fetchCollectionImpl = async () => {
      throw new Error('HTTP 503');
    };
    await mountView();
    expect(
      await screen.findByText(
        'Could not refresh; showing the last loaded version.',
      ),
    ).toBeTruthy();
    expect(screen.getByText('Track 1')).toBeTruthy();
  });
});

describe('CollectionView hero Play/Pause', () => {
  afterEach(() => {
    usePlayerStore.getState().clearQueue();
  });

  it('toggles between Play and Pause and resumes without restarting', async () => {
    collection = makeCollection([item(1), item(2)]);
    await renderView();

    const header = within(screen.getByTestId('collection-social-header'));
    const playBtn = header.getByRole('button', { name: 'Play' });
    expect(playBtn.getAttribute('aria-pressed')).toBe('false');

    await act(async () => {
      fireEvent.click(playBtn);
    });
    expect(usePlayerStore.getState().currentId).toBe('sound:s1');

    const pauseBtn = header.getByRole('button', { name: 'Pause' });
    expect(pauseBtn.getAttribute('aria-pressed')).toBe('true');

    await act(async () => {
      usePlayerStore.getState().play({
        id: 'sound:s2',
        title: 'Track 2',
        artist: 'Demo',
        streamUrl: 'https://example.com/2.mp3',
      });
    });

    await act(async () => {
      fireEvent.click(header.getByRole('button', { name: 'Pause' }));
    });
    expect(usePlayerStore.getState().status).toBe('paused');
    expect(usePlayerStore.getState().currentId).toBe('sound:s2');

    const resumeBtn = header.getByRole('button', { name: 'Play' });
    expect(resumeBtn.getAttribute('aria-pressed')).toBe('false');

    await act(async () => {
      fireEvent.click(resumeBtn);
    });
    expect(usePlayerStore.getState().status).toBe('playing');
    expect(usePlayerStore.getState().currentId).toBe('sound:s2');
  });

  it('stays Play and starts this collection when another track is playing', async () => {
    collection = makeCollection([item(1), item(2)]);
    usePlayerStore.getState().play({
      id: 'sound:other',
      title: 'Other track',
      artist: 'Other',
      streamUrl: 'https://example.com/other.mp3',
    });
    await renderView();

    const header = within(screen.getByTestId('collection-social-header'));
    const playBtn = header.getByRole('button', { name: 'Play' });
    expect(playBtn.getAttribute('aria-pressed')).toBe('false');

    await act(async () => {
      fireEvent.click(playBtn);
    });
    expect(usePlayerStore.getState().currentId).toBe('sound:s1');
  });
});
