// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/react';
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
});
