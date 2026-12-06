import type { Meta, StoryObj } from '@storybook/react-vite';
import { WhyTahtiExistsView } from '@tahti-web/views/WhyTahtiExistsView';
import { expect, waitFor, within } from 'storybook/test';

import {
  withMockAuth,
  withPageSurface,
  withTahtiRouter,
} from './_lib/decorators';

const meta: Meta<typeof WhyTahtiExistsView> = {
  title: 'Tahti/Reference/Why Tahti exists',
  component: WhyTahtiExistsView,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Public `/what-is-it/why`: streaming-broken problems vs Tahti, plus how grants stay honest.',
      },
    },
  },
  decorators: [
    withMockAuth(),
    withPageSurface(),
    withTahtiRouter('/what-is-it/why'),
  ],
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() =>
      expect(
        canvas.getByRole('heading', { name: 'Why Tahti exists', level: 1 }),
      ).toBeVisible(),
    );
    await expect(
      canvas.getByRole('heading', {
        name: 'It’s not just you: music streaming is broken.',
      }),
    ).toBeVisible();
    await expect(
      canvas.getByRole('heading', { name: 'Fake features' }),
    ).toBeVisible();
  },
};
