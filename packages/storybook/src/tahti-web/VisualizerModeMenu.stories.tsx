import type { Meta, StoryObj } from '@storybook/react-vite';
import { VisualizerModeMenu } from '@tahti-web/components/VisualizerModeMenu';
import { useState } from 'react';
import { expect, userEvent, within } from 'storybook/test';

import type { VisualizerMode } from '@tahti-player/visualizer';

const meta: Meta<typeof VisualizerModeMenu> = {
  title: 'Tahti/Player/VisualizerModeMenu',
  component: VisualizerModeMenu,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Animated preview grid for choosing the visualizer behind the full-screen player. The visualizer there is a backdrop under the player content, so its own mode controls cannot be clicked; this button lives in the top bar instead.',
      },
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

function Demo({ initial }: { initial: VisualizerMode }) {
  const [mode, setMode] = useState<VisualizerMode>(initial);
  return (
    <div className="flex min-h-96 justify-end">
      <VisualizerModeMenu mode={mode} onModeChange={setMode} />
    </div>
  );
}

export const Closed: Story = {
  render: () => <Demo initial="spectrum" />,
};

export const PickAMode: Story = {
  render: () => <Demo initial="spectrum" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(canvas.getByTestId('visualizer-mode-trigger'));
    const menu = await body.findByTestId('visualizer-mode-menu');
    await expect(
      within(menu).getAllByTestId('visualizer-mode-preview'),
    ).toHaveLength(12);
    const preview = within(menu).getAllByTestId('visualizer-mode-preview')[0]!;
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    await expect(getComputedStyle(preview).animationName).toBe(
      reduced ? 'none' : 'tahti-tone-drift',
    );
    await expect(
      within(menu).getByRole('menuitemradio', { name: 'Spectrum' }),
    ).toHaveAttribute('aria-checked', 'true');
    await userEvent.click(
      within(menu).getByRole('menuitemradio', { name: 'Cymatics' }),
    );
    await expect(
      within(menu).getByRole('menuitemradio', { name: 'Cymatics' }),
    ).toHaveAttribute('aria-checked', 'true');
    await userEvent.tab();
    await expect(
      within(menu).getByRole('menuitemradio', { name: 'Landscape Chrome' }),
    ).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(
      within(menu).getByRole('menuitemradio', { name: 'Landscape Chrome' }),
    ).toHaveAttribute('aria-checked', 'true');
  },
};

export const ArrowKeyGrid: Story = {
  name: 'Arrow keys move across the grid',
  render: () => <Demo initial="spectrum" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(canvas.getByTestId('visualizer-mode-trigger'));
    const menu = await body.findByTestId('visualizer-mode-menu');
    const ambientGlow = within(menu).getByTestId(
      'visualizer-scene-ambient-glow',
    );
    ambientGlow.focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(
      within(menu).getByTestId('visualizer-scene-ambient-water'),
    ).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    await expect(ambientGlow).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    await expect(
      within(menu).getByRole('menuitemradio', { name: 'Oscilloscope' }),
    ).toHaveFocus();
  },
};
