// @vitest-environment jsdom
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { toast } from 'sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import * as client from '../api/client';
import * as follows from '../api/follows';
import { useAuthStore } from '../stores/authStore';
import {
  rehydrateLibraryForUser,
  useLibraryStore,
} from '../stores/libraryStore';
import { ArtistView } from './ArtistView';

vi.mock('sonner', () => ({
  toast: { error: vi.fn(), success: vi.fn(), warning: vi.fn() },
  Toaster: () => null,
}));
vi.mock('../components/ChannelVisualizer', () => ({
  ChannelVisualizer: () => null,
}));
vi.mock('../components/ChannelDesigner', () => ({
  ChannelDesigner: () => <div data-testid="designer" />,
}));

const roots: Root[] = [];

async function renderArtist(username: string) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  roots.push(root);
  const router = createRouter({
    routeTree: createRootRoute({
      component: () => <ArtistView username={username} />,
    }),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  });
  await act(async () => {
    root.render(<RouterProvider router={router} />);
  });
  for (let i = 0; i < 6; i += 1) {
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
  }
  return { container, root };
}

describe('ArtistView', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_FORCE_MOCK', '1');
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addEventListener() {},
      removeEventListener() {},
    }));
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
  });
  afterEach(() => {
    act(() => {
      roots.splice(0).forEach((root) => root.unmount());
    });
    document.body.replaceChildren();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('renders the artist header from the profile', async () => {
    const { container } = await renderArtist('northern-lights');
    expect(
      container.querySelector('[data-testid="artist-social-header"]'),
    ).not.toBeNull();
  });

  it('keeps the header to followers, tracks and plays', async () => {
    const { container } = await renderArtist('northern-lights');
    const stats = container.querySelector(
      '[data-testid="artist-social-header"] [data-testid="entity-social-stats"]',
    );
    expect(stats?.textContent).toContain('Followers');
    expect(stats?.textContent).toContain('Tracks');
    expect(stats?.textContent).toContain('Plays');
    expect(stats?.textContent).not.toContain('Downloads');
    expect(stats?.textContent).not.toContain('Likes');
  });

  it('lists DJ sets apart from tracks', async () => {
    const original = client.fetchProfile;
    vi.spyOn(client, 'fetchProfile').mockImplementation(async (name) => {
      const result = await original(name);
      const [first, ...rest] = result.data.tracks;
      return {
        ...result,
        data: {
          ...result.data,
          tracks: [
            {
              ...first!,
              id: 'mix-1',
              title: 'Sunday Warehouse Mix',
              contentType: 'DJ_SET',
              pinned: false,
              pinnedAt: null,
            },
            ...rest.map((track) => ({ ...track, contentType: 'TRACK' })),
          ],
        },
      };
    });
    const { container } = await renderArtist('northern-lights');
    const djSets = container.querySelector('[data-testid="artist-dj-sets"]');
    expect(djSets?.textContent).toContain('Sunday Warehouse Mix');
    expect(
      container.querySelector('[data-testid="artist-popular"]')?.textContent,
    ).not.toContain('Sunday Warehouse Mix');
  });

  it('groups album and DJ set collections into their own tabs', async () => {
    const original = client.fetchProfile;
    vi.spyOn(client, 'fetchProfile').mockImplementation(async (name) => {
      const result = await original(name);
      return {
        ...result,
        data: {
          ...result.data,
          collections: [
            {
              slug: 'mute8',
              name: 'Mute8 LP',
              type: 'CUSTOM',
              style: 'ALBUM',
              description: null,
              coverUrl: null,
              isFeatured: false,
              itemCount: 3,
              url: '/u/northern-lights/c/mute8',
              rssUrl: '',
            },
            {
              slug: 'sets-2026',
              name: '2026 sets',
              type: 'CUSTOM',
              style: 'DJ_SET_SERIES',
              description: null,
              coverUrl: null,
              isFeatured: false,
              itemCount: 3,
              url: '/u/northern-lights/c/sets-2026',
              rssUrl: '',
            },
            {
              slug: 'faves',
              name: 'Favourites',
              type: 'CUSTOM',
              style: 'PLAYLIST',
              description: null,
              coverUrl: null,
              isFeatured: false,
              itemCount: 3,
              url: '/u/northern-lights/c/faves',
              rssUrl: '',
            },
          ],
        },
      };
    });
    const { container } = await renderArtist('northern-lights');
    const tabNamed = (label: string) =>
      [...container.querySelectorAll<HTMLElement>('[role="tab"]')].find(
        (node) => node.textContent?.trim() === label,
      );
    expect(tabNamed('Albums')).toBeDefined();
    expect(tabNamed('DJ sets')).toBeDefined();

    await act(async () => {
      tabNamed('Albums')!.click();
    });
    const albums = container.querySelector('[data-testid="artist-albums-tab"]');
    expect(albums?.textContent).toContain('Mute8 LP');
    expect(albums?.textContent).not.toContain('2026 sets');

    await act(async () => {
      tabNamed('DJ sets')!.click();
    });
    const sets = container.querySelector('[data-testid="artist-dj-sets-tab"]');
    expect(sets?.textContent).toContain('2026 sets');

    expect(container.textContent).toContain('Favourites');
  });

  it('shows the nameplate pill next to the display name', async () => {
    const original = client.fetchProfile;
    vi.spyOn(client, 'fetchProfile').mockImplementation(async (name) => {
      const result = await original(name);
      return {
        ...result,
        data: {
          ...result.data,
          artist: {
            ...result.data.artist,
            nameplateText: 'Resident DJ',
            nameplateColor: '#ff0055',
          },
        },
      };
    });
    const { container } = await renderArtist('northern-lights');
    const pill = container.querySelector<HTMLElement>(
      '[data-testid="artist-social-header"] [data-testid="nameplate"]',
    );
    expect(pill?.textContent).toBe('Resident DJ');
    expect(pill?.style.backgroundColor).toBe('rgb(255, 0, 85)');
  });

  it('hides the hero when the artist turned it off, keeping the actions', async () => {
    const original = client.fetchProfile;
    vi.spyOn(client, 'fetchProfile').mockImplementation(async (name) => {
      const result = await original(name);
      return {
        ...result,
        data: {
          ...result.data,
          artist: { ...result.data.artist, showPageHero: false },
        },
      };
    });
    const { container } = await renderArtist('northern-lights');
    expect(
      container.querySelector('[data-testid="artist-social-header"]'),
    ).toBeNull();
    const actions = container.querySelector(
      '[data-testid="artist-header-actions"]',
    );
    expect(actions?.querySelector('h1')?.textContent).toBe('Northern Lights');
    expect(actions?.querySelector('button, a')).not.toBeNull();
  });

  it('lays out tracks, related artists, releases, playlists and stories in reference order', async () => {
    const { container } = await renderArtist('northern-lights');
    const order = [
      ...container.querySelectorAll('[data-testid^="artist-"]'),
    ].map((el) => el.getAttribute('data-testid'));
    expect(order).toEqual([
      'artist-social-header',
      'artist-follow-button',
      'artist-popular',
      'artist-related',
      'artist-releases',
      'artist-playlists',
      'artist-story-feed',
    ]);
    expect(
      container.querySelector('[data-testid="artist-related"]')?.textContent,
    ).toContain('Midnight Cartography');
  });

  it('shows PageError instead of spinning forever when the profile fetch fails', async () => {
    vi.spyOn(client, 'fetchProfile').mockRejectedValue(new Error('offline'));
    const { container } = await renderArtist('northern-lights');
    expect(container.textContent).toContain('Could not load this artist');
    expect(container.textContent).toContain('offline');
    expect(container.textContent).not.toContain('Loading artist');
    expect(container.textContent).not.toContain('Artist not found');
  });

  it('shows the last loaded profile at once on a revisit', async () => {
    const first = await renderArtist('northern-lights');
    expect(
      first.container.querySelector('[data-testid="artist-social-header"]'),
    ).not.toBeNull();
    act(() => first.root.unmount());

    vi.spyOn(client, 'fetchProfile').mockReturnValue(new Promise(() => {}));
    const { container } = await renderArtist('northern-lights');
    expect(
      container.querySelector('[data-testid="artist-social-header"]'),
    ).not.toBeNull();
    expect(container.textContent).not.toContain('Loading artist');
  });

  it('keeps the saved profile and says the refresh failed', async () => {
    const first = await renderArtist('northern-lights');
    act(() => first.root.unmount());

    vi.spyOn(client, 'fetchProfile').mockRejectedValue(new Error('offline'));
    const { container } = await renderArtist('northern-lights');
    expect(
      container.querySelector('[data-testid="artist-social-header"]'),
    ).not.toBeNull();
    expect(container.textContent).toContain(
      'Could not refresh; showing the last loaded version.',
    );
  });

  it('survives failing side requests (look, posts, mentions) and still renders', async () => {
    vi.spyOn(client, 'fetchChannel').mockRejectedValue(new Error('boom'));
    const { container } = await renderArtist('northern-lights');
    expect(
      container.querySelector('[data-testid="artist-social-header"]'),
    ).not.toBeNull();
  });

  describe('follow', () => {
    beforeEach(async () => {
      localStorage.clear();
      await rehydrateLibraryForUser('user-listener');
      useAuthStore.setState({
        user: {
          id: 'user-listener',
          email: 'listener@tahti.live',
          username: 'listener',
          displayName: 'Listener',
          role: 'LISTENER',
          isBoard: false,
          isMember: false,
        },
        hydrated: true,
        loading: false,
      });
    });
    afterEach(async () => {
      useAuthStore.setState({ user: null, hydrated: true, loading: false });
      await rehydrateLibraryForUser(null);
    });

    const button = (container: HTMLElement) =>
      container.querySelector<HTMLButtonElement>(
        '[data-testid="artist-follow-button"]',
      );

    it('shows a listener no artist owner tools on their own profile', async () => {
      useAuthStore.setState({ profileLoaded: true });
      const { container } = await renderArtist('listener');
      await vi.waitFor(() =>
        expect(
          container.querySelector('[data-testid="artist-social-header"]'),
        ).not.toBeNull(),
      );
      expect(container.textContent).not.toContain('Edit design');

      useAuthStore.setState({
        user: { ...useAuthStore.getState().user!, role: 'ARTIST' },
      });
      await vi.waitFor(() =>
        expect(container.textContent).toContain('Edit design'),
      );
    });

    it('does not offer a listener to follow, report or block themself', async () => {
      useAuthStore.setState({ profileLoaded: true });
      const { container } = await renderArtist('listener');
      await vi.waitFor(() =>
        expect(
          container.querySelector('[data-testid="artist-social-header"]'),
        ).not.toBeNull(),
      );
      expect(button(container)).toBeNull();
      expect(container.querySelector('[aria-label^="Report"]')).toBeNull();
      expect(container.querySelector('[aria-label^="Block"]')).toBeNull();
      expect(container.querySelector('[aria-label^="Subscribe"]')).toBeNull();
    });

    it('shows a follow made elsewhere, from the server', async () => {
      vi.spyOn(follows, 'fetchFollowStatus').mockResolvedValue({
        following: true,
        followerCount: 42,
      });
      const { container } = await renderArtist('northern-lights');
      expect(button(container)?.getAttribute('aria-pressed')).toBe('true');
      expect(useLibraryStore.getState().favoriteChannels).toHaveLength(1);
    });

    it('unfollows and puts the follow back when the server refuses', async () => {
      vi.spyOn(follows, 'fetchFollowStatus').mockResolvedValue({
        following: true,
        followerCount: 42,
      });
      vi.spyOn(follows, 'unfollowArtist').mockResolvedValue({
        ok: false,
        error: 'offline',
      });
      const { container } = await renderArtist('northern-lights');
      await act(async () => {
        button(container)?.click();
      });
      expect(follows.unfollowArtist).toHaveBeenCalledWith('northern-lights');
      expect(toast.error).toHaveBeenCalledWith(
        "Couldn't unfollow Northern Lights: offline",
      );
      expect(button(container)?.getAttribute('aria-pressed')).toBe('true');
    });

    it('follows and shows the new follower count', async () => {
      vi.spyOn(follows, 'fetchFollowStatus').mockResolvedValue({
        following: false,
        followerCount: 41,
      });
      vi.spyOn(follows, 'followArtist').mockResolvedValue({
        ok: true,
        followerCount: 42,
      });
      const { container } = await renderArtist('northern-lights');
      await act(async () => {
        button(container)?.click();
      });
      expect(button(container)?.getAttribute('aria-pressed')).toBe('true');
      expect(
        container.querySelector('[data-testid="artist-social-header"]')
          ?.textContent,
      ).toContain('42');
    });
  });

  describe('follower lists', () => {
    it('opens the followers list from the header and pages through it', async () => {
      const list = vi
        .spyOn(follows, 'fetchFollowList')
        .mockResolvedValueOnce({
          users: [
            { username: 'fan-one', displayName: 'Fan One', avatarUrl: null },
          ],
          hasMore: true,
        })
        .mockResolvedValueOnce({
          users: [
            { username: 'fan-two', displayName: 'Fan Two', avatarUrl: null },
          ],
          hasMore: false,
        });
      const { container } = await renderArtist('northern-lights');
      await act(async () => {
        container
          .querySelector<HTMLButtonElement>('[data-testid="stat-followers"]')
          ?.click();
      });
      expect(list).toHaveBeenCalledWith('northern-lights', 'followers', 0);
      const dialog = () =>
        document.querySelector('[data-testid="follow-list"]');
      expect(dialog()?.textContent).toContain('Fan One');
      const more = [...document.querySelectorAll('button')].find(
        (b) => b.textContent === 'Show more',
      );
      await act(async () => {
        more?.click();
      });
      expect(list).toHaveBeenLastCalledWith('northern-lights', 'followers', 1);
      expect(dialog()?.textContent).toContain('Fan Two');
      expect(
        [...document.querySelectorAll('button')].some(
          (b) => b.textContent === 'Show more',
        ),
      ).toBe(false);
    });

    it('switches the dialog to who the artist follows', async () => {
      const list = vi
        .spyOn(follows, 'fetchFollowList')
        .mockResolvedValueOnce({
          users: [
            { username: 'fan-one', displayName: 'Fan One', avatarUrl: null },
          ],
          hasMore: false,
        })
        .mockResolvedValueOnce({
          users: [
            { username: 'kaamos', displayName: 'Kaamos Crew', avatarUrl: null },
          ],
          hasMore: false,
        });
      const { container } = await renderArtist('northern-lights');
      await act(async () => {
        container
          .querySelector<HTMLButtonElement>('[data-testid="stat-followers"]')
          ?.click();
      });
      const followingTab = [
        ...document.querySelectorAll<HTMLElement>('[role="tab"]'),
      ].find((tab) => tab.textContent === 'Following');
      expect(followingTab).toBeTruthy();
      await act(async () => {
        followingTab?.click();
      });
      expect(list).toHaveBeenLastCalledWith('northern-lights', 'following', 0);
      const dialog = document.querySelector('[data-testid="follow-list"]');
      expect(dialog?.textContent).toContain('Kaamos Crew');
      expect(dialog?.textContent).not.toContain('Fan One');
    });
  });
});
