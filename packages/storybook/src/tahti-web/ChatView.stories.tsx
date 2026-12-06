import type { Meta, StoryObj } from '@storybook/react-vite';
import { ChatView } from '@tahti-web/views/ChatView';
import { expect, waitFor, within } from 'storybook/test';

import { CHANNEL_SLUG } from './_fixtures/channel';
import { MOCK_USERS, withMockAuth, withTahtiRouter } from './_lib/decorators';

const meta: Meta<typeof ChatView> = {
  title: 'Tahti/Channel/ChatView',
  component: ChatView,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Full-screen community chat. `/chat` redirects to Tahti - Yleinen; other active channel rooms appear as tabs with a subtle unread count.',
      },
    },
  },
  decorators: [withMockAuth(MOCK_USERS.listener)],
};

export default meta;
type Story = StoryObj<typeof meta>;

export const TahtiSelects: Story = {
  args: { slug: 'tahti-selects' },
  decorators: [withTahtiRouter('/chat/tahti-selects')],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole('heading', { name: 'Community chat' }),
    ).toBeVisible();
    await expect(
      canvas.getByTestId('chat-room-tab-tahti-selects'),
    ).toHaveAttribute('aria-selected', 'true');
    await expect(
      canvas.getByTestId('chat-room-tab-tahti-selects'),
    ).toHaveTextContent('Tahti - Yleinen');
    await waitFor(() =>
      expect(canvas.getByRole('log', { name: 'Chat messages' })).toBeVisible(),
    );
  },
};

export const ChannelChat: Story = {
  args: { slug: CHANNEL_SLUG },
  decorators: [withTahtiRouter(`/chat/${CHANNEL_SLUG}`)],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole('link', { name: 'Open channel' }),
    ).toHaveAttribute('href', `/channel/${CHANNEL_SLUG}`);
    await waitFor(() =>
      expect(canvas.getByRole('log', { name: 'Chat messages' })).toBeVisible(),
    );
  },
};
