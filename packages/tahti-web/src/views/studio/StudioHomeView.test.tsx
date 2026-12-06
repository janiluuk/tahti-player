// @vitest-environment jsdom
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useAuthStore } from '../../stores/authStore';
import { StudioHomeView } from './StudioHomeView';

let mockSoundsCount = 0;
let mockReleasesCount = 0;

vi.mock('../../api/studio', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/studio')>();
  return {
    ...actual,
    fetchStudioSoundCount: async () => ({
      data: mockSoundsCount,
      meta: { source: 'mock' as const },
    }),
    fetchStudioCollectionCount: async () => ({
      data: 0,
      meta: { source: 'mock' as const },
    }),
    fetchStudioReleases: async () => ({
      data: {
        page: 1,
        limit: 100,
        total: mockReleasesCount,
        releases: Array.from({ length: mockReleasesCount }, (_, i) => ({
          id: `release-${i}`,
        })),
      },
      meta: { source: 'mock' as const },
    }),
  };
});

vi.mock('../../api/broadcast', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/broadcast')>();
  return {
    ...actual,
    fetchRecentBroadcasts: async () => ({
      data: [],
      meta: { source: 'mock' as const },
    }),
  };
});

function createStudioRouter() {
  const rootRoute = createRootRoute({ component: () => <Outlet /> });
  const studioRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/studio',
    component: StudioHomeView,
  });
  const otherRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/$slug',
    component: () => null,
  });
  return createRouter({
    routeTree: rootRoute.addChildren([studioRoute, otherRoute]),
    history: createMemoryHistory({ initialEntries: ['/studio'] }),
  });
}

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.stubEnv('VITE_FORCE_MOCK', '1');
  mockSoundsCount = 0;
  mockReleasesCount = 0;
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllEnvs();
  useAuthStore.setState({ user: null, hydrated: true, loading: false });
});

async function renderAsArtist({
  avatarUrl = null,
  goneLiveAt = null,
}: {
  avatarUrl?: string | null;
  goneLiveAt?: string | null;
} = {}) {
  useAuthStore.setState({
    user: {
      id: 'user-1',
      email: 'artist@tahti.live',
      username: 'artist',
      displayName: 'An Artist',
      role: 'ARTIST',
      isBoard: false,
      isMember: true,
      avatarUrl,
      channel: { slug: 'artist', state: 'OFFLINE', goneLiveAt },
    },
    hydrated: true,
    loading: false,
  });
  const router = createStudioRouter();
  await act(async () => {
    root.render(<RouterProvider router={router} />);
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

describe('StudioHomeView first-run card', () => {
  it('shows profile, upload and go-live steps before anything is done', async () => {
    mockSoundsCount = 0;
    mockReleasesCount = 0;
    await renderAsArtist();
    const card = container.querySelector('[data-testid="studio-first-run"]');
    expect(card?.textContent).toContain('Set up your profile');
    expect(card?.textContent).toContain('Upload your first track');
    const hrefs = Array.from(card?.querySelectorAll('a') ?? []).map((a) =>
      a.getAttribute('href'),
    );
    expect(hrefs).toEqual([
      '/studio/profile',
      '/studio/upload',
      '/studio/go-live',
    ]);
  });

  it('marks finished steps and keeps open ones actionable', async () => {
    mockSoundsCount = 2;
    mockReleasesCount = 0;
    await renderAsArtist({ avatarUrl: '/avatar.jpg' });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    const card = container.querySelector('[data-testid="studio-first-run"]');
    expect(card).not.toBeNull();
    const completed = card?.querySelectorAll('[data-complete="true"]') ?? [];
    expect(completed).toHaveLength(2);
    expect(card?.textContent).toContain('Done');
    const hrefs = Array.from(card?.querySelectorAll('a') ?? []).map((a) =>
      a.getAttribute('href'),
    );
    expect(hrefs).toEqual(['/studio/go-live']);
  });

  it('stays while only releases exist', async () => {
    mockSoundsCount = 0;
    mockReleasesCount = 1;
    await renderAsArtist();
    expect(
      container.querySelector('[data-testid="studio-first-run"]'),
    ).not.toBeNull();
  });

  it('goes away once profile, a track and a go-live are done', async () => {
    mockSoundsCount = 2;
    mockReleasesCount = 0;
    await renderAsArtist({
      avatarUrl: '/avatar.jpg',
      goneLiveAt: '2026-12-01T00:00:00Z',
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    expect(
      container.querySelector('[data-testid="studio-first-run"]'),
    ).toBeNull();
  });

  it('links one tile per Studio tab, with no Distribution tile even when releases exist', async () => {
    mockSoundsCount = 0;
    mockReleasesCount = 2;
    await renderAsArtist();
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    const hrefs = Array.from(container.querySelectorAll('a')).map(
      (a) => a.getAttribute('href') ?? '',
    );
    for (const tab of [
      '/studio/sounds',
      '/studio/broadcast',
      '/studio/channel',
      '/studio/fans',
      '/studio/stats',
      '/studio/profile',
    ]) {
      expect(hrefs).toContain(tab);
    }
    expect(hrefs.some((href) => href.includes('/studio/distribution'))).toBe(
      false,
    );
  });
});
