import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  linkSpotifyArtistProfile,
  unlinkSpotifyArtistProfile,
} from '@tahti-web/api/distribution';
import { AddListenWidgetDialog } from '@tahti-web/components/AddListenWidgetDialog';
import { useAuthStore, type AuthUser } from '@tahti-web/stores/authStore';
import { useListenerWidgetsStore } from '@tahti-web/stores/listenerWidgetsStore';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { withTahtiRouter } from './_lib/decorators';
import { withinBody } from './_lib/play';

const meta: Meta<typeof AddListenWidgetDialog> = {
  title: 'Tahti/Widgets/AddListenWidgetDialog',
  component: AddListenWidgetDialog,
  decorators: [withTahtiRouter()],
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          "The Listen header's **Add widget to Listen** button: choose Spotify or SoundCloud, connect once, then tap a playlist to add it. Signed out, without playlists, or when connecting is unavailable, the paste field opens straight away (Spotify also takes an artist link). **Browse all add-ons** opens the full add-on store.",
      },
    },
  },
  beforeEach: () => {
    useListenerWidgetsStore.setState({ instances: [] });
    useAuthStore.setState({ user: null });
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const AddFromLink: Story = {
  beforeEach: () => {
    useAuthStore.setState({ user: null });
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getByRole('button', {
        name: 'Add widget to Listen',
      }),
    );
    const body = withinBody(canvasElement);
    await userEvent.click(
      await body.findByTestId('add-listen-widget-service-spotify'),
    );
    await expect(
      await body.findByTestId('add-listen-widget-signin'),
    ).toHaveTextContent(/Paste a Spotify link below/);
    await expect(
      body.getByText(/^Example: https:\/\/open\.spotify\.com/),
    ).toBeInTheDocument();
    await userEvent.type(
      await body.findByLabelText('Playlist or artist link'),
      'https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M',
    );
    await userEvent.click(body.getByTestId('add-listen-widget-submit'));
    await waitFor(() =>
      expect(useListenerWidgetsStore.getState().instances[0]?.typeId).toBe(
        'spotify',
      ),
    );
  },
};

export const SpotifyArtistAndAlbumError: Story = {
  beforeEach: () => {
    useAuthStore.setState({ user: null });
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getByRole('button', {
        name: 'Add widget to Listen',
      }),
    );
    const body = withinBody(canvasElement);
    await userEvent.click(
      await body.findByTestId('add-listen-widget-service-spotify'),
    );
    const link = await body.findByLabelText('Playlist or artist link');
    await userEvent.type(
      link,
      'https://open.spotify.com/album/4aawyAB9vmqN3uQ7FjRGTy',
    );
    await userEvent.click(body.getByTestId('add-listen-widget-submit'));
    await expect(await body.findByRole('alert')).toHaveTextContent(
      'This is a Spotify album link. Paste a playlist or artist link instead.',
    );
    await userEvent.clear(link);
    await userEvent.type(
      link,
      'https://open.spotify.com/artist/0OdUWJ0sBjDrqHygGUXeCF',
    );
    await userEvent.click(body.getByTestId('add-listen-widget-submit'));
    await waitFor(() =>
      expect(useListenerWidgetsStore.getState().instances[0]?.input).toBe(
        'https://open.spotify.com/artist/0OdUWJ0sBjDrqHygGUXeCF',
      ),
    );
  },
};

export const OneTapSpotifyPlaylist: Story = {
  beforeEach: async () => {
    useAuthStore.setState({ user: { username: 'aino' } as AuthUser });
    await linkSpotifyArtistProfile('https://open.spotify.com/artist/mock');
    return async () => {
      await unlinkSpotifyArtistProfile();
      useAuthStore.setState({ user: null });
    };
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getByRole('button', {
        name: 'Add widget to Listen',
      }),
    );
    const body = withinBody(canvasElement);
    await userEvent.click(
      await body.findByTestId('add-listen-widget-service-spotify'),
    );
    await expect(
      await body.findByText('Your Spotify playlists'),
    ).toBeInTheDocument();
    await userEvent.click(
      await body.findByRole('button', { name: /Mock Spotify playlist/ }),
    );
    await waitFor(() =>
      expect(useListenerWidgetsStore.getState().instances[0]?.typeId).toBe(
        'spotify',
      ),
    );
  },
};
