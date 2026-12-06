import type { Meta, StoryObj } from '@storybook/react-vite';
import { VenuesDirectory } from '@tahti-web/components/VenuesDirectory';
import { expect, within } from 'storybook/test';

import { withTahtiRouter } from './_lib/decorators';

const meta: Meta<typeof VenuesDirectory> = {
  title: 'Tahti/Discover/VenuesDirectory',
  component: VenuesDirectory,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Discover → Venues: verified venues as cards. The place and the capacity sit on their own lines, so neither is cut off on a phone. Empty and load-error states use `demo` props so Storybook does not depend on the live venues fixture.',
      },
    },
  },
  decorators: [withTahtiRouter('/discover?tab=venues')],
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByRole('link', { name: 'Kuudes Linja' });
    await expect(canvas.getByText(/Helsinki/)).toBeInTheDocument();
    await expect(canvas.getByText('cap. 400')).toBeInTheDocument();
  },
};

export const Phone: Story = {
  parameters: { viewport: { defaultViewport: 'mobile1' } },
  globals: { viewport: { value: 'mobile1', isRotated: false } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByRole('link', { name: 'Kuudes Linja' });
    const place = canvas.getByText(/Helsinki/);
    const capacity = canvas.getByText('cap. 400');
    await expect(place).not.toBe(capacity);
    await expect(place.parentElement).toBe(capacity.parentElement);
  },
};

export const Empty: Story = {
  args: {
    demo: { venues: [], loadError: null },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByText('No verified venues'),
    ).toBeInTheDocument();
    await expect(
      canvas.getByRole('link', { name: /Register a venue/i }),
    ).toBeInTheDocument();
  },
};

export const Error: Story = {
  args: {
    demo: { venues: [], loadError: 'HTTP 502' },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByText('Could not load venues'),
    ).toBeInTheDocument();
    await expect(canvas.getByText('HTTP 502')).toBeInTheDocument();
    await expect(
      canvas.getByRole('button', { name: 'Retry' }),
    ).toBeInTheDocument();
  },
};
