import type { Meta, StoryObj } from '@storybook/react-vite';
import { SoundUploadProgress } from '@tahti-web/components/SoundUploadProgress';
import { expect, fn, userEvent, within } from 'storybook/test';

const meta: Meta<typeof SoundUploadProgress> = {
  title: 'Tahti/Track/SoundUploadProgress',
  component: SoundUploadProgress,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Progress for a track upload on Studio → Upload and the Upload track dialog. While the file is being sent it shows the percentage, Cancel and a keep-this-page-open note; once stored it switches to "Finishing" without Cancel.',
      },
    },
  },
  tags: ['autodocs'],
  args: { onCancel: fn() },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Sending: Story = {
  args: { sending: true, progress: { loaded: 42, total: 100 } },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('progressbar')).toHaveAttribute(
      'aria-valuenow',
      '42',
    );
    await expect(canvas.getByText('Uploading… 42%')).toBeVisible();
    await expect(canvas.getByText(/Keep this page open/)).toBeVisible();
    await userEvent.click(
      canvas.getByRole('button', { name: 'Cancel upload' }),
    );
    await expect(args.onCancel).toHaveBeenCalled();
  },
};

export const Finishing: Story = {
  args: { sending: false, progress: { loaded: 100, total: 100 } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Finishing the upload…')).toBeVisible();
    await expect(
      canvas.queryByRole('button', { name: 'Cancel upload' }),
    ).toBeNull();
  },
};
