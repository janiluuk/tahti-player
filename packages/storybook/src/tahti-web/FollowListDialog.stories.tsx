import type { Meta, StoryObj } from '@storybook/react-vite';
import { FollowListDialog } from '@tahti-web/components/FollowListDialog';
import { expect, fn, within } from 'storybook/test';

import { Tabs } from '@tahti-player/ui';

import { withTahtiRouter } from './_lib/decorators';

const users = [
  {
    username: 'northern-lights',
    displayName: 'Northern Lights',
    avatarUrl: null,
  },
  {
    username: 'midnight-cartography',
    displayName: 'Midnight Cartography',
    avatarUrl: null,
  },
  { username: 'dj-moonlight', displayName: 'DJ Moonlight', avatarUrl: null },
];

const meta: Meta<typeof FollowListDialog> = {
  title: 'Tahti/Listen/FollowListDialog',
  component: FollowListDialog,
  tags: ['autodocs'],
  decorators: [withTahtiRouter()],
  args: {
    isOpen: true,
    title: 'Followers',
    users,
    loading: false,
    error: false,
    hasMore: false,
    emptyMessage: 'No one follows Northern Lights yet',
    onLoadMore: fn(),
    onClose: fn(),
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const MoreToLoad: Story = { args: { hasMore: true } };

export const Loading: Story = { args: { users: [], loading: true } };

export const Empty: Story = { args: { users: [] } };

export const Failed: Story = { args: { users: [], error: true } };

/** The artist page opens this with Followers / Following tabs on top. */
export const WithTabs: Story = {
  args: {
    header: (
      <Tabs.Root variant="underline" selectedIndex={0}>
        <Tabs.List aria-label="Northern Lights" className="mb-2">
          <Tabs.Tab>Followers</Tabs.Tab>
          <Tabs.Tab>Following</Tabs.Tab>
        </Tabs.List>
      </Tabs.Root>
    ),
  },
  play: async () => {
    const dialog = within(await within(document.body).findByRole('dialog'));
    await expect(
      dialog.getByRole('tab', { name: 'Following' }),
    ).toBeInTheDocument();
    await expect(dialog.getByText('Northern Lights')).toBeInTheDocument();
  },
};
