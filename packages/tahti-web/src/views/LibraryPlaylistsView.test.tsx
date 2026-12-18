// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import * as collections from '../api/studio/studio-collections';
import type { AuthUser } from '../api/types';
import { useAuthStore } from '../stores/authStore';
import { useLibraryStore } from '../stores/libraryStore';
import { renderWithRouter } from '../test/renderWithRouter';
import { LibraryPlaylistsView } from './LibraryPlaylistsView';

async function renderEmpty(user: AuthUser) {
  useAuthStore.setState({ user, hydrated: true });
  useLibraryStore.setState({ favoritePlaylists: [] });
  vi.spyOn(collections, 'fetchStudioCollections').mockResolvedValue({
    data: [],
    meta: { source: 'api' },
  } as Awaited<ReturnType<typeof collections.fetchStudioCollections>>);
  await renderWithRouter(<LibraryPlaylistsView />, {
    paths: ['/library/playlists'],
  });
  await screen.findByText('No playlists yet');
}

describe('LibraryPlaylistsView', () => {
  afterEach(() => {
    useAuthStore.setState({ user: null });
    cleanup();
    vi.restoreAllMocks();
  });

  it('offers Create playlist to an artist', async () => {
    await renderEmpty({
      id: 'a1',
      username: 'artist',
      role: 'ARTIST',
    } as AuthUser);
    expect(
      screen
        .getByRole('link', { name: 'Create playlist' })
        .getAttribute('href'),
    ).toBe('/studio/collections');
  });

  it('does not send a listener to Studio', async () => {
    await renderEmpty({
      id: 'l1',
      username: 'listener',
      role: 'LISTENER',
    } as AuthUser);
    expect(screen.queryByRole('link', { name: 'Create playlist' })).toBeNull();
  });

  it('opens your playlist from its cover, not just its name', async () => {
    useAuthStore.setState({
      user: { id: 'a1', username: 'artist', role: 'ARTIST' } as AuthUser,
      hydrated: true,
    });
    useLibraryStore.setState({ favoritePlaylists: [] });
    vi.spyOn(collections, 'fetchStudioCollections').mockResolvedValue({
      data: [
        {
          id: 'c1',
          slug: 'late-nights',
          name: 'Late nights',
          coverUrl: null,
          itemCount: 3,
          style: 'PLAYLIST',
        },
      ],
      meta: { source: 'api' },
    } as unknown as Awaited<
      ReturnType<typeof collections.fetchStudioCollections>
    >);
    await renderWithRouter(<LibraryPlaylistsView />, {
      paths: ['/library/playlists', '/u/$username/c/$slug'],
    });
    const link = await screen.findByTestId('library-playlist-link');
    expect(link.getAttribute('href')).toBe('/u/artist/c/late-nights');
    expect(link.querySelector('[class*="group/media"]')).not.toBeNull();
  });

  it('opens a saved playlist from its cover', async () => {
    useAuthStore.setState({
      user: { id: 'l1', username: 'listener', role: 'LISTENER' } as AuthUser,
      hydrated: true,
    });
    useLibraryStore.setState({
      favoritePlaylists: [
        { slug: 'warm-up', name: 'Warm up', ownerUsername: 'dj' },
      ],
    });
    vi.spyOn(collections, 'fetchStudioCollections').mockResolvedValue({
      data: [],
      meta: { source: 'api' },
    } as Awaited<ReturnType<typeof collections.fetchStudioCollections>>);
    const { router } = await renderWithRouter(<LibraryPlaylistsView />, {
      paths: ['/library/playlists', '/u/$username/c/$slug'],
    });
    await screen.findByText('Warm up');
    const artwork = screen
      .getByTestId('card')
      .querySelector('[class*="group/media"]');
    expect(artwork).not.toBeNull();
    fireEvent.click(artwork as Element);
    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/u/dj/c/warm-up'),
    );
  });

  it('shows locally saved playlists for a signed-out visitor', async () => {
    useAuthStore.setState({ user: null, hydrated: true });
    useLibraryStore.setState({
      favoritePlaylists: [
        { slug: 'warm-up', name: 'Warm up', ownerUsername: 'dj' },
      ],
    });
    const fetchCollections = vi.spyOn(collections, 'fetchStudioCollections');
    await renderWithRouter(<LibraryPlaylistsView />, {
      paths: ['/library/playlists', '/u/$username/c/$slug'],
    });
    expect(await screen.findByText('Warm up')).toBeInTheDocument();
    expect(fetchCollections).not.toHaveBeenCalled();
  });
});
