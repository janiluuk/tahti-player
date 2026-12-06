import type { Meta, StoryObj } from '@storybook/react-vite';
import { StorageBackendsPanel } from '@tahti-web/views/admin/storage/StorageBackendsPanel';
import { expect, within } from 'storybook/test';

const meta: Meta<typeof StorageBackendsPanel> = {
  title: 'Tahti/Admin/StorageBackendsPanel',
  component: StorageBackendsPanel,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Admin → Storage: space, objects and traffic for each self-hosted MinIO (cdn.tahti.live on vimage, tahti.local) and Cloudflare R2 with 30 days of requests and a list-price estimate. Data from `GET /api/admin/storage/usage`. Tokens-missing / empty backends are covered in `StorageBackendsPanel.test.tsx` (`Usage isn’t available yet`).',
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole('heading', { name: 'Storage servers and CDN' }),
    ).toBeVisible();
    await expect(
      await canvas.findByRole('heading', { name: 'cdn.tahti.live' }),
    ).toBeVisible();
    await expect(
      canvas.getByRole('heading', { name: 'tahti.local' }),
    ).toBeVisible();
    await expect(
      canvas.getByRole('heading', { name: 'Cloudflare R2' }),
    ).toBeVisible();
  },
};
