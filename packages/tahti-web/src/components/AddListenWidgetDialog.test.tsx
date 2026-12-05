import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import * as distribution from '../api/distribution';
import * as catalog from '../api/sources/catalog';
import * as soundcloud from '../api/sources/soundcloud';
import * as spotifyListen from '../api/sources/spotify-listen';
import { useAuthStore, type AuthUser } from '../stores/authStore';
import { useListenerWidgetsStore } from '../stores/listenerWidgetsStore';
import { AddListenWidgetDialog } from './AddListenWidgetDialog';

vi.mock('./ListenAddonsPanel', () => ({ ListenAddonsPanel: () => null }));
vi.mock('@tanstack/react-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-router')>()),
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
}));

async function openService(id: string) {
  await act(async () => {
    fireEvent.click(
      screen.getByRole('button', { name: 'Add widget to Listen' }),
    );
  });
  await act(async () => {
    fireEvent.click(screen.getByTestId(`add-listen-widget-service-${id}`));
  });
}

describe('AddListenWidgetDialog', () => {
  beforeEach(() => {
    useListenerWidgetsStore.setState({ instances: [] });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    useAuthStore.setState({ user: null });
  });

  it('adds a row from a pasted link, with the example shown', async () => {
    render(<AddListenWidgetDialog />);
    await openService('youtube');
    expect(
      screen.getByText(/^Example: https:\/\/www\.youtube\.com/),
    ).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Playlist link'), {
      target: { value: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' },
    });
    fireEvent.change(screen.getByLabelText('Row name'), {
      target: { value: 'Late night picks' },
    });
    await act(async () => {
      fireEvent.click(screen.getByTestId('add-listen-widget-submit'));
    });
    const [added] = useListenerWidgetsStore.getState().instances;
    expect(added).toMatchObject({
      typeId: 'youtube',
      label: 'Late night picks',
    });
  });

  it('says what is wrong with a link it cannot use', async () => {
    vi.spyOn(spotifyListen, 'fetchSpotifyListenConnection').mockResolvedValue({
      connected: false,
      configured: true,
    });
    render(<AddListenWidgetDialog />);
    await openService('spotify');
    fireEvent.change(screen.getByLabelText('Playlist or artist link'), {
      target: { value: 'https://example.com/not-spotify' },
    });
    await act(async () => {
      fireEvent.click(screen.getByTestId('add-listen-widget-submit'));
    });
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(useListenerWidgetsStore.getState().instances).toHaveLength(0);
  });

  it('adds a Spotify artist from paste and turns away an album link', async () => {
    vi.spyOn(spotifyListen, 'fetchSpotifyListenConnection').mockResolvedValue({
      connected: false,
      configured: true,
    });
    render(<AddListenWidgetDialog />);
    await openService('spotify');
    expect(
      screen.getByRole('heading', {
        name: 'Add a playlist or artist from Spotify',
      }),
    ).toBeTruthy();
    const link = screen.getByLabelText('Playlist or artist link');
    fireEvent.change(link, {
      target: {
        value: 'https://open.spotify.com/album/4aawyAB9vmqN3uQ7FjRGTy',
      },
    });
    await act(async () => {
      fireEvent.click(screen.getByTestId('add-listen-widget-submit'));
    });
    expect(screen.getByRole('alert').textContent).toBe(
      'This is a Spotify album link. Paste a playlist or artist link instead.',
    );
    fireEvent.change(link, {
      target: {
        value: 'https://open.spotify.com/artist/0OdUWJ0sBjDrqHygGUXeCF',
      },
    });
    await act(async () => {
      fireEvent.click(screen.getByTestId('add-listen-widget-submit'));
    });
    expect(useListenerWidgetsStore.getState().instances[0]).toMatchObject({
      typeId: 'spotify',
      input: 'https://open.spotify.com/artist/0OdUWJ0sBjDrqHygGUXeCF',
    });
  });

  it('one-tap adds a signed-in listener’s SoundCloud playlist', async () => {
    useAuthStore.setState({ user: { username: 'aino' } as AuthUser });
    vi.spyOn(catalog, 'fetchConnectionStatus').mockResolvedValue({
      data: { connected: true, configured: true },
      meta: { source: 'api' },
    });
    vi.spyOn(soundcloud, 'fetchSoundcloudPlaylists').mockResolvedValue([
      {
        id: '7',
        title: 'Night drive',
        trackCount: 12,
        artworkUrl: null,
        permalinkUrl: 'https://soundcloud.com/aino/sets/night-drive',
      },
    ]);
    render(<AddListenWidgetDialog />);
    await openService('soundcloud');
    const pick = await screen.findByRole('button', { name: /Night drive/ });
    await act(async () => {
      fireEvent.click(pick);
    });
    expect(useListenerWidgetsStore.getState().instances[0]).toMatchObject({
      typeId: 'soundcloud',
      label: 'Night drive',
    });
  });

  it('shows a Connect SoundCloud control when not linked', async () => {
    useAuthStore.setState({ user: { username: 'aino' } as AuthUser });
    vi.spyOn(catalog, 'fetchConnectionStatus').mockResolvedValue({
      data: { connected: false, configured: true },
      meta: { source: 'api' },
    });
    render(<AddListenWidgetDialog />);
    await openService('soundcloud');
    expect(
      await screen.findByTestId('add-listen-widget-connect-link'),
    ).toBeTruthy();
  });

  it('one-tap adds a Spotify playlist from the connected account', async () => {
    useAuthStore.setState({ user: { username: 'aino' } as AuthUser });
    vi.spyOn(spotifyListen, 'fetchSpotifyListenConnection').mockResolvedValue({
      connected: true,
      configured: true,
    });
    vi.spyOn(spotifyListen, 'fetchSpotifyListenPlaylists').mockResolvedValue([
      {
        id: 'pl1',
        title: 'Morning mix',
        trackCount: 20,
        artworkUrl: null,
        permalinkUrl: 'https://open.spotify.com/playlist/pl1',
      },
    ]);
    vi.spyOn(distribution, 'fetchSpotifyArtistProfile').mockResolvedValue({
      data: { configured: true, profile: null },
      meta: { source: 'api' },
    });
    render(<AddListenWidgetDialog />);
    await openService('spotify');
    const pick = await screen.findByRole('button', { name: /Morning mix/ });
    await act(async () => {
      fireEvent.click(pick);
    });
    expect(useListenerWidgetsStore.getState().instances[0]).toMatchObject({
      typeId: 'spotify',
      label: 'Morning mix',
      input: 'https://open.spotify.com/playlist/pl1',
    });
  });

  it('one-tap adds the linked Spotify artist when listed', async () => {
    useAuthStore.setState({ user: { username: 'aino' } as AuthUser });
    vi.spyOn(spotifyListen, 'fetchSpotifyListenConnection').mockResolvedValue({
      connected: true,
      configured: true,
    });
    vi.spyOn(spotifyListen, 'fetchSpotifyListenPlaylists').mockResolvedValue(
      [],
    );
    vi.spyOn(distribution, 'fetchSpotifyArtistProfile').mockResolvedValue({
      data: {
        configured: true,
        profile: { artistId: 'abc123', name: 'Aino', imageUrl: null },
      },
      meta: { source: 'api' },
    });
    render(<AddListenWidgetDialog />);
    await openService('spotify');
    expect(await screen.findByText('Your Spotify playlists')).toBeTruthy();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Aino/ }));
    });
    expect(useListenerWidgetsStore.getState().instances[0]).toMatchObject({
      typeId: 'spotify',
      label: 'Aino',
      input: 'https://open.spotify.com/artist/abc123',
    });
  });

  it('lets a signed-out listener paste right away and offers sign-in', async () => {
    render(<AddListenWidgetDialog />);
    await openService('soundcloud');
    expect(screen.getByTestId('add-listen-widget-signin').textContent).toBe(
      'Paste a SoundCloud link below, or sign in to pick from your own playlists. Sign in',
    );
    expect(screen.queryByTestId('add-listen-widget-paste-toggle')).toBeNull();
    fireEvent.change(screen.getByLabelText('Playlist link'), {
      target: { value: 'https://soundcloud.com/aino/sets/night-drive' },
    });
    await act(async () => {
      fireEvent.click(screen.getByTestId('add-listen-widget-submit'));
    });
    expect(useListenerWidgetsStore.getState().instances[0]).toMatchObject({
      typeId: 'soundcloud',
      input: 'https://soundcloud.com/aino/sets/night-drive',
    });
  });

  it('says when a connected account has no playlists and opens paste', async () => {
    useAuthStore.setState({ user: { username: 'aino' } as AuthUser });
    vi.spyOn(catalog, 'fetchConnectionStatus').mockResolvedValue({
      data: { connected: true, configured: true },
      meta: { source: 'api' },
    });
    vi.spyOn(soundcloud, 'fetchSoundcloudPlaylists').mockResolvedValue([]);
    render(<AddListenWidgetDialog />);
    await openService('soundcloud');
    expect(
      (await screen.findByTestId('add-listen-widget-empty')).textContent,
    ).toBe(
      'No playlists found on your SoundCloud account. Paste a link below instead.',
    );
    expect(screen.getByLabelText('Playlist link')).toBeTruthy();
  });

  it('shows the paste field next to Connect when not linked', async () => {
    useAuthStore.setState({ user: { username: 'aino' } as AuthUser });
    vi.spyOn(catalog, 'fetchConnectionStatus').mockResolvedValue({
      data: { connected: false, configured: true },
      meta: { source: 'api' },
    });
    render(<AddListenWidgetDialog />);
    await openService('soundcloud');
    fireEvent.click(
      await screen.findByTestId('add-listen-widget-connect-link'),
    );
    expect(sessionStorage.getItem('tahti-web-listen-connect-return')).toBe(
      'soundcloud',
    );
    expect(screen.getByLabelText('Playlist link')).toBeTruthy();
  });

  it('reopens on the service with the reason when connecting failed', async () => {
    window.history.replaceState({}, '', '/?spotify=error');
    vi.spyOn(spotifyListen, 'fetchSpotifyListenConnection').mockResolvedValue({
      connected: false,
      configured: true,
    });
    await act(async () => {
      render(<AddListenWidgetDialog />);
    });
    expect(
      screen.getByRole('heading', {
        name: 'Add a playlist or artist from Spotify',
      }),
    ).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toBe(
      "Couldn't connect Spotify. Try again, or paste a link below.",
    );
    expect(window.location.search).toBe('');
  });
});
