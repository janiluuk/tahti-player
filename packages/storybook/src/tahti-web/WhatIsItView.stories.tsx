import type { Meta, StoryObj } from '@storybook/react-vite';
import { WhatIsItView } from '@tahti-web/views/WhatIsItView';
import { expect, waitFor, within } from 'storybook/test';

import {
  withMockAuth,
  withPageSurface,
  withTahtiRouter,
} from './_lib/decorators';

const meta: Meta<typeof WhatIsItView> = {
  title: 'Tahti/Reference/What is Tahti',
  component: WhatIsItView,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Public `/what-is-it` pitch: monetize and fans up front, short pillars, money glance, and a link to Why Tahti exists.',
      },
    },
  },
  decorators: [
    withMockAuth(),
    withPageSurface(),
    withTahtiRouter('/what-is-it'),
  ],
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() =>
      expect(
        canvas.getByRole('heading', { name: 'What is Tahti', level: 1 }),
      ).toBeVisible(),
    );
    await expect(
      canvas.getByRole('heading', {
        name: 'Music for the sake of music, not content.',
      }),
    ).toBeVisible();
    await expect(
      canvas.getByRole('heading', {
        name: 'Monetize all or some of your work',
      }),
    ).toBeVisible();
    await expect(
      canvas.getByRole('link', { name: 'Why Tahti exists' }),
    ).toBeVisible();
    await expect(
      canvas.getAllByRole('link', { name: 'Join Tahti' })[0],
    ).toBeVisible();
  },
};
