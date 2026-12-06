import type { Meta, StoryObj } from '@storybook/react-vite';
import { AdminPluginsView } from '@tahti-web/views/admin/AdminPluginsView';
import { expect, within } from 'storybook/test';

import { withMockAuth, withTahtiRouter } from './_lib/decorators';

const meta: Meta<typeof AdminPluginsView> = {
  title: 'Tahti/Admin/AdminPluginsView',
  component: AdminPluginsView,
  decorators: [withTahtiRouter('/admin/plugins'), withMockAuth()],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Admin → Platform → Plugins: read-only marketplace catalog merged with discovery add-ons. Phase 1 has refresh and open-registry only.',
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('Plugins')).toBeVisible();
    await expect(
      await canvas.findByTestId('admin-plugins-table'),
    ).toBeVisible();
  },
};
