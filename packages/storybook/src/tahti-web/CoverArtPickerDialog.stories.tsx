import type { Meta, StoryObj } from '@storybook/react-vite';
import { setMockImageOriginal } from '@tahti-web/api/image-originals';
import { CoverArtPickerDialog } from '@tahti-web/components/CoverArtPickerDialog';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

const meta = {
  title: 'Tahti/Media/CoverArtPickerDialog',
  component: CoverArtPickerDialog,
  parameters: {
    docs: {
      description: {
        component:
          'Opened from a cover slot: upload a new image, or pick one from the enabled artwork presets combined with your own uploaded images.',
      },
    },
  },
  args: {
    isOpen: true,
    onClose: fn(),
    onSelect: fn(),
    label: 'Cover art',
    value: '/artwork-presets/artwork-02.webp',
  },
} satisfies Meta<typeof CoverArtPickerDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ args }) => {
    const dialog = within(document.body);
    await expect(
      dialog.getByRole('button', { name: 'Upload image' }),
    ).toBeVisible();
    await waitFor(() =>
      expect(
        dialog.getAllByRole('button', { name: /^Use artwork \d+$/ }).length,
      ).toBeGreaterThanOrEqual(16),
    );
    await userEvent.click(
      dialog.getByRole('button', { name: 'Use artwork 5' }),
    );
    await expect(args.onSelect).toHaveBeenCalledWith(
      '/artwork-presets/artwork-05.webp',
      'gallery',
    );
  },
};

/** The current cover's full original was kept, so Re-crop shows. */
export const WithKeptOriginal: Story = {
  args: { value: 'https://picsum.photos/seed/cover-recrop/600' },
  beforeEach: () => {
    setMockImageOriginal('https://picsum.photos/seed/cover-recrop/600', {
      originalKey: 'originals/aino/full.jpg',
      originalUrl: 'https://picsum.photos/seed/recrop-original/1600/1200',
      crop: { x: 200, y: 100, width: 800, height: 800 },
    });
    return () =>
      setMockImageOriginal('https://picsum.photos/seed/cover-recrop/600', null);
  },
  play: async () => {
    const dialog = within(document.body);
    await expect(
      await dialog.findByRole('button', { name: 'Re-crop' }),
    ).toBeVisible();
  },
};
