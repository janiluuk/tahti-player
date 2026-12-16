import type { Meta, StoryObj } from '@storybook/react-vite';
import { usePlaybackPrefsStore } from '@tahti-web/stores/playbackPrefsStore';
import { AnimatedVisualsSetting } from '@tahti-web/views/settings/panels/AnimatedVisualsSetting';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { withPageSurface } from './_lib/decorators';
import { withinBody } from './_lib/play';

const meta: Meta<typeof AnimatedVisualsSetting> = {
  title: 'Tahti/Settings/AnimatedVisuals',
  component: AnimatedVisualsSetting,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Settings → Appearance: when the visuals on Listen, Radio, channel, artist and track pages move. While music plays (default, also still on a laptop low on battery), Always, or Off for a still picture. The full-screen player is not affected. Remembered in this browser.',
      },
    },
  },
  decorators: [withPageSurface()],
  beforeEach: () => {
    usePlaybackPrefsStore.getState().setAnimatedVisuals('playing');
    return () => {
      usePlaybackPrefsStore.getState().setAnimatedVisuals('playing');
    };
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole('button', { name: /Animated visuals/ }),
    ).toHaveTextContent('While music plays');
  },
};

export const TurnOff: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const select = canvas.getByRole('button', { name: /Animated visuals/ });
    await userEvent.click(select);
    await userEvent.click(
      await withinBody(canvasElement).findByRole('option', {
        name: 'Off: a still picture',
      }),
    );
    await waitFor(() =>
      expect(select).toHaveTextContent('Off: a still picture'),
    );
    await expect(usePlaybackPrefsStore.getState().animatedVisuals).toBe('off');
  },
};
