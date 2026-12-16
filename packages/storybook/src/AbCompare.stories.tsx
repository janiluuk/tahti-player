import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';

import { AbCompare } from '@tahti-player/ui';

const meta: Meta<typeof AbCompare> = {
  title: 'Components/AbCompare',
  component: AbCompare,
  parameters: { layout: 'padded' },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof AbCompare>;

const PEAKS = Array.from(
  { length: 120 },
  (_, i) => 0.25 + 0.6 * Math.abs(Math.sin(i / 7)),
);

export const Default: Story = {
  args: {
    a: {
      label: 'Original',
      description: 'As uploaded',
      src: 'https://example.com/original.mp3',
    },
    b: {
      label: 'Mastered',
      description: 'Matched to “Reference track”',
      src: 'https://example.com/mastered.wav',
    },
    durationSec: 214,
    peaks: PEAKS,
    labels: {
      play: 'Play',
      pause: 'Pause',
      compare: 'Compare versions',
      listening: 'Listening',
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const a = canvas.getByTestId('ab-compare-a');
    const b = canvas.getByTestId('ab-compare-b');
    await expect(a).toHaveAttribute('aria-checked', 'true');
    await userEvent.click(b);
    await expect(b).toHaveAttribute('aria-checked', 'true');
    await expect(a).toHaveAttribute('aria-checked', 'false');
  },
};

export const StackedWaveforms: Story = {
  args: {
    ...Default.args,
    peaks: PEAKS.map((peak) => peak * 0.7),
    peaksB: PEAKS.map((peak) => Math.min(1, peak * 1.1)),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByTestId('ab-compare-wave-a')).toHaveAttribute(
      'data-active',
      'true',
    );
    await userEvent.click(canvas.getByTestId('ab-compare-b'));
    await expect(canvas.getByTestId('ab-compare-wave-b')).toHaveAttribute(
      'data-active',
      'true',
    );
  },
};
