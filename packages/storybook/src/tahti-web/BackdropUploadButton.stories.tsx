import type { Meta, StoryObj } from '@storybook/react-vite';
import { setMockImageOriginal } from '@tahti-web/api/image-originals';
import { BackdropUploadButton } from '@tahti-web/components/BackdropUploadButton';
import { expect, userEvent } from 'storybook/test';

import { findDialog, openDialog } from './_lib/play';

const meta: Meta<typeof BackdropUploadButton> = {
  title: 'Tahti/Media/BackdropUploadButton',
  component: BackdropUploadButton,
  parameters: { layout: 'padded' },
  tags: ['autodocs'],
  args: {
    label: 'Backdrop',
    onChange: () => {},
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {
  args: { value: null },
};

/** Hover the backdrop to reveal the corner delete (X) badge. */
export const Set: Story = {
  args: { value: 'https://picsum.photos/seed/backdrop-wide/900/300' },
};

export const PreviewModalOpen: Story = {
  args: { value: 'https://picsum.photos/seed/backdrop-wide/900/300' },
  play: async ({ canvasElement }) => {
    const preview = await openDialog(canvasElement, /preview/i, 'Backdrop');
    await expect(preview.getByRole('img', { name: 'Backdrop' })).toBeVisible();
    await expect(preview.getByRole('button', { name: 'Delete' })).toBeVisible();
    await expect(preview.getByRole('button', { name: 'Change' })).toBeVisible();
  },
};

export const ConfirmDelete: Story = {
  args: { value: 'https://picsum.photos/seed/backdrop-wide/900/300' },
  play: async ({ canvasElement }) => {
    const preview = await openDialog(canvasElement, /preview/i, 'Backdrop');
    await userEvent.click(preview.getByRole('button', { name: 'Delete' }));
    const confirm = await findDialog(canvasElement, 'Remove backdrop?');
    await expect(confirm.getByRole('button', { name: 'Remove' })).toBeVisible();
    await expect(confirm.getByRole('button', { name: 'Cancel' })).toBeVisible();
  },
};

/** The full picked image was kept, so the preview offers Re-crop. */
export const PreviewWithRecrop: Story = {
  args: { value: 'https://picsum.photos/seed/backdrop-recrop/900/300' },
  beforeEach: () => {
    setMockImageOriginal('https://picsum.photos/seed/backdrop-recrop/900/300', {
      originalKey: 'originals/aino/full.jpg',
      originalUrl: 'https://picsum.photos/seed/recrop-original/1600/1200',
      crop: { x: 200, y: 100, width: 1200, height: 675 },
    });
    return () =>
      setMockImageOriginal(
        'https://picsum.photos/seed/backdrop-recrop/900/300',
        null,
      );
  },
  play: async ({ canvasElement }) => {
    const preview = await openDialog(canvasElement, /preview/i, 'Backdrop');
    await expect(
      await preview.findByRole('button', { name: 'Re-crop' }),
    ).toBeVisible();
  },
};
