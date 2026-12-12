import type { Meta, StoryObj } from '@storybook/react-vite';
import { EventLineup } from '@tahti-web/components/events/EventLineup';
import { expect, within } from 'storybook/test';

import { withTahtiRouter } from './_lib/decorators';

const meta: Meta<typeof EventLineup> = {
  title: 'Tahti/Events/EventLineup',
  component: EventLineup,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Event page lineup: a name that is one Tahti artist links to their profile, others to the link the organiser gave, or show as plain text.',
      },
    },
  },
  args: {
    lineup: [
      { name: 'Aurora Drift', url: null, username: 'aurora-drift' },
      { name: 'Guest Band', url: 'https://guest.example', username: null },
      { name: 'Mystery Act', url: null, username: null },
    ],
  },
  decorators: [withTahtiRouter('/events/evt-1')],
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Mixed: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole('link', { name: 'Aurora Drift' }),
    ).toHaveAttribute('href', '/u/aurora-drift');
    await expect(canvas.getByText('Mystery Act')).toBeVisible();
  },
};
