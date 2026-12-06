import type { Meta, StoryObj } from '@storybook/react-vite';
import { RadioNowPlayingOverlay } from '@tahti-web/components/radio/RadioNowPlayingOverlay';
import { expect, within } from 'storybook/test';

const meta: Meta<typeof RadioNowPlayingOverlay> = {
  title: 'Tahti/Radio/RadioNowPlayingOverlay',
  component: RadioNowPlayingOverlay,
  parameters: { layout: 'centered' },
  decorators: [
    (Story) => (
      <div className="bg-accent-purple flex w-[22rem] items-end justify-center bg-gradient-to-br from-black to-zinc-800 p-8">
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof meta>;

export const ShortTitle: Story = {
  args: {
    label: 'Now playing',
    current: { title: 'Aurora Drift', subtitle: 'Northern Lights' },
    next: null,
  },
};

export const LongTitleMarquee: Story = {
  name: 'Long title scrolls',
  args: {
    label: 'Now playing',
    current: {
      title:
        'A very long radio title that should not stay truncated forever when the panel is narrow',
      subtitle: 'Northern Lights · late night rotation',
    },
    next: {
      title: 'Route 550 (live dub)',
      subtitle: 'Up next',
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const title = await canvas.findByTestId('radio-now-playing-title');
    await expect(title).toHaveTextContent(/very long radio title/);
  },
};
