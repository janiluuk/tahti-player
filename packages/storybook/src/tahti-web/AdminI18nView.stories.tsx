import type { Meta, StoryObj } from '@storybook/react-vite';
import { AdminI18nView } from '@tahti-web/views/admin/AdminI18nView';
import { expect, waitFor, within } from 'storybook/test';

import { withMockAuth, withTahtiRouter } from './_lib/decorators';

const meta: Meta<typeof AdminI18nView> = {
  title: 'Tahti/Admin/AdminI18nView',
  component: AdminI18nView,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Admin → Languages is stubbed until the translation-management API exists. Nav stays; create/import are not offered.',
      },
    },
  },
  decorators: [withTahtiRouter('/admin/i18n'), withMockAuth()],
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Unavailable: Story = {
  render: () => (
    <div className="p-6">
      <AdminI18nView />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() =>
      expect(canvas.getByRole('heading', { name: 'Languages' })).toBeVisible(),
    );
    await expect(canvas.getByText(/Not available yet/)).toBeVisible();
    await expect(
      canvas.queryByRole('button', { name: 'New language' }),
    ).toBeNull();
  },
};
