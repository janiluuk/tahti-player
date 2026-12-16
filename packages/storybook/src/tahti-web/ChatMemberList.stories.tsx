import type { Meta, StoryObj } from '@storybook/react-vite';
import { ChatMemberList } from '@tahti-web/components/ChatMemberList';
import { expect, within } from 'storybook/test';

/** Right-hand "In chat" column; the mock member list has three people. */
const meta: Meta<typeof ChatMemberList> = {
  title: 'Tahti/Channel/ChatMemberList',
  component: ChatMemberList,
  parameters: { layout: 'padded' },
  tags: ['autodocs'],
  args: { slug: 'northern-lights' },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const list = await within(canvasElement).findByTestId('chat-member-list');
    await expect(list).toHaveTextContent('Mira');
    await expect(list).toHaveTextContent('Owner');
    await expect(list).toHaveTextContent('sara_k');
  },
};
