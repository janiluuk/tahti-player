import type { Meta, StoryObj } from '@storybook/react-vite';
import { usePlayerStore } from '@tahti-web/stores/playerStore';
import { CollectionView } from '@tahti-web/views/CollectionView';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import {
  COLLECTION_NAME,
  COLLECTION_SLUG,
  collectionCollaborativeData,
  collectionEmptyData,
  collectionPrivateData,
} from './_fixtures/collection';
import { MOCK_USERS, withMockAuth, withTahtiRouter } from './_lib/decorators';
import { expectNoDialog, findDialog, withinBody } from './_lib/play';

const meta: Meta<typeof CollectionView> = {
  title: 'Tahti/Collection/CollectionView',
  component: CollectionView,
  parameters: {
    layout: 'padded',
    mockData: collectionCollaborativeData,
    docs: {
      description: {
        component:
          'The public playlist page at `/u/$username/c/$slug`: header (play, queue all, Jam, favorite, and a More menu with embed, RSS, subscribe and report), track table with "Added by" + note lines on collaborative playlists (embed-only tracks sit in the same table), linked releases and the add-a-track panel for collaborative public playlists. Fixtures live in `_fixtures/collection.ts`.',
      },
    },
  },
  args: { slug: COLLECTION_SLUG },
  decorators: [withTahtiRouter(`/u/northern-lights/c/${COLLECTION_SLUG}`)],
};

export default meta;
type Story = StoryObj<typeof meta>;

async function findCollection(canvasElement: HTMLElement) {
  const canvas = within(canvasElement);
  await canvas.findByRole('heading', { level: 1, name: COLLECTION_NAME });
  return canvas;
}

export const CollaborativeVisitor: Story = {
  decorators: [withMockAuth(MOCK_USERS.listener)],
  play: async ({ canvasElement, step }) => {
    const canvas = await findCollection(canvasElement);

    await step(
      'contribution lines credit other people by username',
      async () => {
        const lines = await canvas.findAllByTestId('collection-contribution');
        await expect(lines).toHaveLength(3);
        await expect(lines[0]).toHaveTextContent('“Where it all started.”');
        await expect(lines[1]).toHaveTextContent(
          'Added by @listener-liina · “Perfect for the 3am bus home”',
        );
        await expect(
          within(lines[2]!).getByRole('link', { name: '@dj-moonlight' }),
        ).toHaveAttribute('href', '/u/dj-moonlight');
      },
    );

    await step('header actions for a visitor', async () => {
      await expect(canvas.getByText(/\(collaborative\)/)).toBeVisible();
      await userEvent.click(canvas.getByRole('button', { name: 'More' }));
      const menu = withinBody(canvasElement);
      await waitFor(() =>
        expect(menu.getByRole('button', { name: 'Embed' })).toBeVisible(),
      );
      for (const name of ['Embed', 'Copy RSS feed', 'Report']) {
        await expect(menu.getByRole('button', { name })).toBeVisible();
      }
      await userEvent.keyboard('{Escape}');
      await expect(
        canvas.queryByRole('link', { name: 'Edit in Studio' }),
      ).toBeNull();
    });

    await step('favorite toggles pressed state', async () => {
      const header = within(canvas.getByTestId('collection-social-header'));
      const favorites = header.getAllByRole('button', {
        name: /^Favorite /,
        pressed: false,
      });
      await expect(favorites).toHaveLength(1);
      const [favorite] = favorites;
      await userEvent.click(favorite!);
      await waitFor(() =>
        expect(
          header.getByRole('button', {
            name: /^Favorite /,
            pressed: true,
          }),
        ).toBeVisible(),
      );
      await userEvent.click(
        header.getByRole('button', { name: /^Favorite /, pressed: true }),
      );
    });

    await step('Play starts the first track', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Play' }));
      await waitFor(() =>
        expect(usePlayerStore.getState().currentId).toBe(
          'sound:northern-lights-archive-1',
        ),
      );
    });

    await step('embed-only rows, linked releases and add panel', async () => {
      await expect(
        canvas.getByText('Deep Space Transmission (hearthis.at)'),
      ).toBeVisible();
      await expect(
        canvas.getByRole('link', { name: 'Polar Static' }),
      ).toHaveAttribute('href', '/r/northern-lights-release-2');
      await expect(
        canvas.getByRole('region', { name: 'Add to this playlist' }),
      ).toBeVisible();
    });

    await step('report dialog opens and cancels', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'More' }));
      await userEvent.click(
        await withinBody(canvasElement).findByRole('button', {
          name: 'Report',
        }),
      );
      const dialog = await findDialog(
        canvasElement,
        `Report ${COLLECTION_NAME}`,
      );
      await userEvent.click(dialog.getByRole('button', { name: 'Cancel' }));
      await expectNoDialog(canvasElement);
    });
  },
};

export const Owner: Story = {
  decorators: [withMockAuth(MOCK_USERS.artist)],
  play: async ({ canvasElement }) => {
    const canvas = await findCollection(canvasElement);
    await expect(
      canvas.getByRole('link', { name: 'Edit in Studio' }),
    ).toHaveAttribute(
      'href',
      `/studio/collections/${COLLECTION_SLUG}?edit=true`,
    );
    await userEvent.click(canvas.getByRole('button', { name: 'More' }));
    const menu = withinBody(canvasElement);
    await waitFor(() =>
      expect(menu.getByRole('button', { name: 'Embed' })).toBeVisible(),
    );
    await expect(menu.queryByRole('button', { name: 'Report' })).toBeNull();
    await userEvent.keyboard('{Escape}');
    const header = within(canvas.getByTestId('collection-social-header'));
    await expect(
      header.queryByRole('button', { name: /^Favorite / }),
    ).toBeNull();
    await expect(
      await header.findByRole('button', { name: 'Sort sounds' }),
    ).toBeVisible();
  },
};

export const SignedOut: Story = {
  decorators: [withMockAuth(null)],
  play: async ({ canvasElement }) => {
    const canvas = await findCollection(canvasElement);
    const add = within(
      canvas.getByRole('region', { name: 'Add to this playlist' }),
    );
    await expect(add.getByRole('link', { name: 'Sign in' })).toBeVisible();
  },
};

export const Private: Story = {
  decorators: [withMockAuth(MOCK_USERS.listener)],
  parameters: { mockData: collectionPrivateData },
  play: async ({ canvasElement }) => {
    const canvas = await findCollection(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'More' }));
    const menu = withinBody(canvasElement);
    await waitFor(() =>
      expect(menu.getByRole('button', { name: 'Embed' })).toBeVisible(),
    );
    await expect(
      menu.queryByRole('button', { name: 'Copy RSS feed' }),
    ).toBeNull();
    await expect(menu.queryByRole('button', { name: 'Report' })).toBeNull();
    await userEvent.keyboard('{Escape}');
    await expect(
      canvas.queryByRole('region', { name: 'Add to this playlist' }),
    ).toBeNull();
  },
};

export const Empty: Story = {
  decorators: [withMockAuth(MOCK_USERS.listener)],
  parameters: { mockData: collectionEmptyData },
  play: async ({ canvasElement }) => {
    const canvas = await findCollection(canvasElement);
    await expect(canvas.getByText('No tracks in this playlist')).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Play' })).toBeDisabled();
  },
};

export const Playing: Story = {
  decorators: [withMockAuth(MOCK_USERS.listener)],
  play: async ({ canvasElement }) => {
    const canvas = await findCollection(canvasElement);
    const header = within(canvas.getByTestId('collection-social-header'));
    await userEvent.click(header.getByRole('button', { name: 'Play' }));
    const pauseBtn = await header.findByRole('button', { name: 'Pause' });
    await expect(pauseBtn).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(pauseBtn);
    await expect(
      await header.findByRole('button', { name: 'Play' }),
    ).toHaveAttribute('aria-pressed', 'false');
    usePlayerStore.getState().clearQueue();
  },
};
