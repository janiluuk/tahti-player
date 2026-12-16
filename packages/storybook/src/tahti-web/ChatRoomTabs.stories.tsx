import type { Meta, StoryObj } from '@storybook/react-vite';
import { ChatRoomTabs } from '@tahti-web/components/ChatRoomTabs';
import { expect, userEvent, within } from 'storybook/test';

/** Chat and Fan room tabs in the chat panel header. */
const meta: Meta<typeof ChatRoomTabs> = {
  title: 'Tahti/Channel/ChatRoomTabs',
  component: ChatRoomTabs,
  parameters: { layout: 'padded' },
  tags: ['autodocs'],
  args: {
    inFanRoom: false,
    canJoinFanChat: true,
    onPublicRoom: () => {},
    onFanRoom: () => {},
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('tab', { name: 'Chat' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await userEvent.click(canvas.getByRole('tab', { name: 'Fan room' }));
  },
};

export const PublicOnly: Story = {
  args: { canJoinFanChat: false },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).queryByRole('tab', { name: 'Fan room' }),
    ).toBeNull();
  },
};
