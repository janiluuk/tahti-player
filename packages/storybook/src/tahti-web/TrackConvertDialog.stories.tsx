import type { Meta, StoryObj } from '@storybook/react-vite';
import { TrackConvertDialog } from '@tahti-web/components/TrackConvertDialog';

const meta: Meta<typeof TrackConvertDialog> = {
  title: 'Tahti/Media/TrackConvertDialog',
  component: TrackConvertDialog,
  parameters: { layout: 'centered' },
  args: {
    isOpen: true,
    title: 'Northern Lights — Aurora',
    sourceFormat: 'wav',
    targets: ['flac', 'mp3', 'aac'],
    loading: false,
    converting: null,
    error: null,
    onConvert: () => {},
    onClose: () => {},
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const LosslessSource: Story = {};

export const FlacSource: Story = {
  args: {
    sourceFormat: 'flac',
    targets: ['mp3', 'aac'],
  },
};

export const LossySource: Story = {
  args: {
    sourceFormat: 'mp3',
    targets: [],
  },
};

export const Loading: Story = {
  args: {
    sourceFormat: null,
    targets: [],
    loading: true,
  },
};

export const Converting: Story = {
  args: {
    converting: 'mp3',
  },
};

export const Failed: Story = {
  args: {
    targets: ['flac', 'mp3'],
    error: 'This browser cannot encode AAC. Try FLAC or MP3 instead.',
  },
};

export const AacNeedsFfmpeg: Story = {
  args: {
    targets: ['flac', 'mp3'],
    notice: 'AAC needs ffmpeg installed on this computer.',
  },
};
