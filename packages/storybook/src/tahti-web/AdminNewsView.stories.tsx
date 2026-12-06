import type { Meta, StoryObj } from '@storybook/react-vite';
import { AdminNewsView } from '@tahti-web/views/admin/AdminNewsView';
import { expect, waitFor, within } from 'storybook/test';

import { withMockAuth, withTahtiRouter } from './_lib/decorators';
import { openDialog } from './_lib/play';

const meta: Meta<typeof AdminNewsView> = {
  title: 'Tahti/Admin/AdminNewsView',
  component: AdminNewsView,
  parameters: { layout: 'fullscreen' },
  decorators: [withTahtiRouter('/admin/news'), withMockAuth()],
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <div className="p-6">
      <AdminNewsView />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() =>
      expect(
        canvas.getByText('Tahti is open. Come find your next favourite.'),
      ).toBeVisible(),
    );
    await expect(canvas.getByTestId('admin-news-cover')).toBeVisible();
    await expect(canvas.getByText('AGM date set for October')).toBeVisible();
    await expect(
      canvas.getAllByRole('img', { name: 'Includes image' }).length,
    ).toBeGreaterThan(0);
    await expect(
      canvas.getAllByRole('button', { name: 'Unpublish' })[0],
    ).toBeVisible();
    await expect(
      canvas.getAllByRole('button', { name: 'Publish' })[0],
    ).toBeVisible();
    await expect(
      canvas.queryByRole('heading', { name: 'Send a test notification' }),
    ).toBeNull();
    const dialog = await openDialog(
      canvasElement,
      'Write post',
      'Write a news post',
    );
    await expect(dialog.getByLabelText('Headline')).toBeVisible();
  },
};
