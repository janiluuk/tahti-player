import type { Meta, StoryObj } from '@storybook/react-vite';
import { StudioHomeView } from '@tahti-web/views/studio/StudioHomeView';
import { expect, within } from 'storybook/test';

import { MOCK_USERS, withMockAuth, withTahtiRouter } from './_lib/decorators';
import { mockData } from './_lib/mock-data';

const meta: Meta<typeof StudioHomeView> = {
  title: 'Tahti/Studio/StudioHomeView',
  component: StudioHomeView,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Studio home: creation actions, next show, recent work and neutral navigation shortcuts. Renders against the mock API layer.',
      },
    },
  },
  decorators: [withTahtiRouter('/studio/'), withMockAuth(MOCK_USERS.artist)],
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole('heading', { name: /^Studio$/, level: 1 }),
    ).toBeInTheDocument();
    await expect(
      canvas.getByRole('link', { name: 'Upload', exact: true }),
    ).toHaveAttribute('href', '/studio/upload');
    await expect(
      canvas.getByRole('link', { name: 'Create release', exact: true }),
    ).toHaveAttribute('href', '/studio/releases?create=true');
    const tiles = canvas.getAllByTestId('studio-action-tile');
    await expect(tiles).toHaveLength(6);
    await expect(
      canvas.getByRole('link', {
        name: /^Channel\s*Design, 24\/7 radio and address$/,
      }),
    ).toHaveAttribute('href', '/studio/channel');
    await expect(
      canvas.getByRole('link', { name: /^Profile\s*Name, bio and links$/ }),
    ).toHaveAttribute('href', '/studio/profile');
  },
};

/** A new artist with no tracks yet: the first-run card leads the page. */
export const FirstRun: Story = {
  parameters: {
    mockData: mockData({ studioSoundCount: 0, recentBroadcasts: [] }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const card = await canvas.findByTestId('studio-first-run');
    await expect(
      within(card).getByRole('heading', { name: 'Get started' }),
    ).toBeVisible();
    await expect(
      within(card).getByRole('link', { name: 'Edit profile' }),
    ).toHaveAttribute('href', '/studio/profile');
    await expect(
      within(card).getByRole('link', { name: 'Upload' }),
    ).toHaveAttribute('href', '/studio/upload');
    await expect(
      within(card).getByRole('link', { name: 'Go live' }),
    ).toHaveAttribute('href', '/studio/go-live');
  },
};
