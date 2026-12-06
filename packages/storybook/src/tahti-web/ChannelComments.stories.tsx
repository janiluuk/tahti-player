import type { Meta, StoryObj } from '@storybook/react-vite';
import { ChannelComments } from '@tahti-web/components/ChannelComments';
import { useAuthModalStore } from '@tahti-web/stores/authModalStore';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { CHANNEL_COMMENTS } from './_fixtures/chat';
import { MOCK_USERS, withMockAuth } from './_lib/decorators';
import { mockData } from './_lib/mock-data';

const meta: Meta<typeof ChannelComments> = {
  title: 'Tahti/Channel/ChannelComments',
  component: ChannelComments,
  parameters: {
    layout: 'padded',
    mockData: mockData({
      channelComments: { comments: CHANNEL_COMMENTS, commentsEnabled: true },
    }),
  },
  tags: ['autodocs'],
  args: { slug: 'northern-lights', isOwner: false },
  beforeEach: () => {
    useAuthModalStore.setState({ isOpen: false, mode: 'login' });
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const SignedInVisitor: Story = {
  name: 'Signed-in visitor (deletes own comment)',
  decorators: [withMockAuth(MOCK_USERS.listener)],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const list = await canvas.findByTestId('channel-comments');
    await expect(within(list).getAllByRole('listitem')).toHaveLength(3);
    await expect(
      canvas.queryByRole('button', { name: 'Delete comment by Lumi' }),
    ).toBeNull();
    await userEvent.click(
      canvas.getByRole('button', { name: 'Delete comment by Liina' }),
    );
    const confirmation = within(canvasElement.ownerDocument.body).getByRole(
      'dialog',
      { name: 'Remove this comment?' },
    );
    await expect(
      within(confirmation).getByRole('button', { name: 'Remove' }).className,
    ).toContain('bg-accent-red');
    await userEvent.click(
      within(confirmation).getByRole('button', { name: 'Remove' }),
    );
    await waitFor(() =>
      expect(
        within(canvasElement.ownerDocument.body).queryByRole('dialog'),
      ).toBeNull(),
    );
    await waitFor(() =>
      expect(within(list).getAllByRole('listitem')).toHaveLength(2),
    );
    await expect(
      canvas.queryByText('The ambient hour last week was something else.'),
    ).toBeNull();
  },
};

export const PostComment: Story = {
  name: 'Post a comment',
  decorators: [withMockAuth(MOCK_USERS.listener)],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole('button', { name: 'Comment' }),
    );
    const box = await canvas.findByRole('textbox', {
      name: 'Write a comment',
    });
    const post = canvas.getByRole('button', { name: 'Post comment' });
    await expect(post).toBeDisabled();
    await userEvent.type(box, 'Cannot wait for Friday.');
    await userEvent.click(post);
    await waitFor(() =>
      expect(canvas.getByText('Cannot wait for Friday.')).toBeVisible(),
    );
    await expect(box).toHaveValue('');
  },
};

export const Owner: Story = {
  name: 'Owner (can delete any comment)',
  args: { isOwner: true },
  decorators: [withMockAuth(MOCK_USERS.artist)],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByTestId('channel-comments');
    await expect(
      canvas.getAllByRole('button', { name: /^Delete comment by/ }),
    ).toHaveLength(3);
  },
};

export const SignedOut: Story = {
  decorators: [withMockAuth(null)],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole('button', { name: 'Log in to comment' }),
    );
    await expect(useAuthModalStore.getState()).toMatchObject({
      isOpen: true,
      mode: 'login',
    });
    await expect(canvas.queryByRole('button', { name: /^Delete/ })).toBeNull();
  },
};

export const CommentsOff: Story = {
  name: 'Comments off (older comments kept)',
  decorators: [withMockAuth(MOCK_USERS.listener)],
  parameters: {
    mockData: mockData({
      channelComments: { comments: CHANNEL_COMMENTS, commentsEnabled: false },
    }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() =>
      expect(
        canvas.getByText('Comments are off for this channel.'),
      ).toBeVisible(),
    );
    await expect(
      canvas.queryByRole('textbox', { name: 'Write a comment' }),
    ).toBeNull();
  },
};

export const NoCommentsYet: Story = {
  decorators: [withMockAuth(MOCK_USERS.listener)],
  parameters: {
    mockData: mockData({
      channelComments: { comments: [], commentsEnabled: true },
    }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() =>
      expect(canvas.getByText('No comments yet.')).toBeVisible(),
    );
    await expect(
      canvas.queryByRole('textbox', { name: 'Write a comment' }),
    ).toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: 'Comment' }));
    await expect(
      canvas.getByRole('textbox', { name: 'Write a comment' }),
    ).toHaveFocus();
  },
};

export const HiddenWhenOffAndEmpty: Story = {
  name: 'Hidden (off, no comments)',
  decorators: [withMockAuth(MOCK_USERS.listener)],
  parameters: {
    mockData: mockData({
      channelComments: { comments: [], commentsEnabled: false },
    }),
  },
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      expect(
        within(canvasElement).queryByRole('region', {
          name: 'Channel comments',
        }),
      ).toBeNull(),
    );
  },
};

export const PhoneComposer: Story = {
  name: 'Composer fits at 390 px',
  decorators: [withMockAuth(MOCK_USERS.listener)],
  parameters: {
    viewport: { defaultViewport: 'mobile1' },
    layout: 'padded',
  },
  render: (args) => (
    <div className="w-[390px] max-w-full overflow-hidden">
      <ChannelComments {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole('button', { name: 'Comment' }),
    );
    const composer = await canvas.findByTestId('channel-comments-composer');
    await expect(composer).toBeVisible();
    const box = composer.getBoundingClientRect();
    await expect(box.width).toBeLessThanOrEqual(390);
    await expect(composer.scrollWidth).toBeLessThanOrEqual(
      composer.clientWidth + 1,
    );
    const post = canvas.getByRole('button', { name: 'Post comment' });
    await expect(post.getBoundingClientRect().right).toBeLessThanOrEqual(
      box.right + 1,
    );
  },
};
