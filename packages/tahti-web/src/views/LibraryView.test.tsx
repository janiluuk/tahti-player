// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useAuthStore } from '../stores/authStore';
import { renderWithRouter } from '../test/renderWithRouter';
import { LibraryView } from './LibraryView';

vi.mock('./FavoritesView', () => ({ FavoritesView: () => null }));
vi.mock('./LibraryMediaView', () => ({ LibraryMediaView: () => null }));
vi.mock('./studio/StudioStashView', () => ({ StudioStashView: () => null }));

describe('LibraryView tabs', () => {
  beforeEach(() => {
    useAuthStore.setState({
      user: {
        id: 'user-1',
        email: 'artist@tahti.live',
        username: 'artist',
        displayName: 'An Artist',
        role: 'ARTIST',
        isBoard: false,
        isMember: true,
      },
      hydrated: true,
      loading: false,
      profileLoaded: true,
    });
  });
  afterEach(() => {
    cleanup();
    useAuthStore.setState({ user: null, hydrated: true, loading: false });
  });

  it('shows an artist the same listener tabs, with the catalog left to Studio', async () => {
    await renderWithRouter(<LibraryView tab="favorites" />);
    const tabs = (await screen.findAllByRole('tab')).map(
      (tab) => tab.textContent,
    );
    expect(tabs).toEqual([
      'Favorites',
      'Playlists',
      'History',
      'Following',
      'Files',
    ]);
  });

  it('shows Media and Stash as chips under Files, without Local on the web', async () => {
    await renderWithRouter(<LibraryView tab="files" kind="stash" />);
    expect(
      await screen.findByRole('heading', { name: 'Library' }),
    ).toBeTruthy();
    expect(
      screen.getByRole('tab', { name: /Files/, selected: true }),
    ).toBeTruthy();
    const kinds = screen
      .getAllByRole('radio')
      .map((chip) => [chip.textContent, chip.getAttribute('aria-checked')]);
    expect(kinds).toEqual([
      ['Media', 'false'],
      ['Stash', 'true'],
    ]);
  });

  it('opens on Favorites without an overview tab', async () => {
    await renderWithRouter(<LibraryView />);
    expect(
      await screen.findByRole('heading', { name: 'Library' }),
    ).toBeTruthy();
    expect(screen.queryByRole('tab', { name: /Overview/ })).toBeNull();
  });

  it('allows browser-backed library tabs when signed out and warns that data stays in the browser', async () => {
    useAuthStore.setState({ user: null, hydrated: true, loading: false });
    await renderWithRouter(<LibraryView tab="favorites" />);
    const tabs = await screen.findAllByRole('tab');
    expect(tabs).toHaveLength(4);
    for (const tab of tabs) {
      expect(tab).not.toBeDisabled();
    }
    expect(screen.queryByRole('tab', { name: 'Files' })).toBeNull();
    expect(
      screen.getByTestId('library-browser-only-warning'),
    ).toHaveTextContent(/stored only in this browser/i);
  });
});
