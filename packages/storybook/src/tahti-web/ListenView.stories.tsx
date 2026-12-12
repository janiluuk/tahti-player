import type { Meta, StoryObj } from '@storybook/react-vite';
import { useLibraryStore } from '@tahti-web/stores/libraryStore';
import { useListenerWidgetsStore } from '@tahti-web/stores/listenerWidgetsStore';
import { ListenView } from '@tahti-web/views/ListenView';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { MOCK_USERS, withMockAuth, withTahtiRouter } from './_lib/decorators';
import { keyboardMoveDown } from './_lib/play';

const meta: Meta<typeof ListenView> = {
  title: 'Tahti/Listen/ListenView',
  component: ListenView,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'The home Listen page (`/`) with its Listen section tab (History lives in Library). Listen shows Tahti Radio, Tahti Selects, playable releases with type pills, internet radio, On air channels, new tracks, listener widgets and the disco widgets; signed-in listeners also get the widget store. The Order toggle in the header shows a drag handle on every section and widget; a widget added from the store goes to the top.',
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const SignedIn: Story = {
  decorators: [withMockAuth(MOCK_USERS.listener), withTahtiRouter('/')],
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    await step('Listen opens with its title and Radio on top', async () => {
      await expect(
        await canvas.findByRole('heading', { level: 1, name: 'Listen' }),
      ).toBeVisible();
      await expect(
        canvas.queryByRole('tablist', { name: 'Listen sections' }),
      ).toBeNull();
      await expect(await canvas.findByTestId('radio-view')).toBeVisible();
    });

    await step('Listen dashboard sections render', async () => {
      const dashboard = within(await canvas.findByTestId('listen-dashboard'));
      for (const section of ['listen-on-air', 'listen-new-tracks']) {
        const [first] = await dashboard.findAllByTestId(section);
        await expect(first).toBeVisible();
      }
      await waitFor(() =>
        expect(
          dashboard.getByRole('heading', { name: 'New tracks' }),
        ).toBeVisible(),
      );
    });

    await step('release cards offer playback and a type pill', async () => {
      const releases = within(await canvas.findByTestId('listen-new-releases'));
      await expect(await releases.findByText('EP')).toBeInTheDocument();
      await expect(releases.getByTestId('media-artwork-play')).toHaveAttribute(
        'aria-label',
        'Play Night Drive · Shift+click to queue',
      );
      await expect(
        releases.getByTestId('listen-new-releases-play-all'),
      ).toHaveAccessibleName('Play all new releases');
    });
  },
};

export const SignedOut: Story = {
  decorators: [withMockAuth(null), withTahtiRouter('/')],
};

const resetListenOrder = () => {
  const saved = useListenerWidgetsStore.getState();
  useListenerWidgetsStore.setState({
    listenOrder: [],
    savedBrowserStations: [],
    instances: [],
    installedTypeIds: [],
  });
  return () =>
    useListenerWidgetsStore.setState({
      listenOrder: saved.listenOrder,
      savedBrowserStations: saved.savedBrowserStations,
      instances: saved.instances,
      installedTypeIds: saved.installedTypeIds,
    });
};

/** A listener who has played something, so Listen leads with Tahti Radio
 * rather than the radio channels. */
const withListenHistory = () => {
  const saved = useLibraryStore.getState().history;
  useLibraryStore.setState({
    history: [
      {
        playable: {
          id: 'story-recent-1',
          kind: 'sound',
          title: 'Northern Lights',
          artist: 'Aino',
          streamUrl: 'https://cdn.example/story-recent-1.mp3',
          protocol: 'https',
        },
        playedAt: '2026-10-23T10:00:00.000Z',
      },
    ],
  });
  return () => useLibraryStore.setState({ history: saved });
};

const withoutListenHistory = () => {
  const saved = useLibraryStore.getState().history;
  useLibraryStore.setState({ history: [] });
  return () => useLibraryStore.setState({ history: saved });
};

const dashboardBlockIds = (canvasElement: HTMLElement) =>
  Array.from(
    canvasElement.querySelectorAll<HTMLElement>(
      '[data-testid="listen-dashboard"] [data-sortable-block]',
    ),
  ).map((node) => node.dataset.sortableBlock);

export const OrderSections: Story = {
  name: 'Order sections (drag handles)',
  decorators: [withMockAuth(MOCK_USERS.listener), withTahtiRouter('/')],
  beforeEach: () => {
    const restoreOrder = resetListenOrder();
    const restoreHistory = withListenHistory();
    return () => {
      restoreHistory();
      restoreOrder();
    };
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByTestId('listen-dashboard');
    await expect(
      canvas.queryByRole('button', {
        name: 'Move Tahti Selects',
      }),
    ).toBeNull();
    const toggle = canvas.getByRole('button', { name: 'Order sections' });
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    const handle = canvas.getByRole('button', {
      name: 'Move Tahti Selects',
    });
    await keyboardMoveDown(handle);
    await waitFor(() =>
      expect(dashboardBlockIds(canvasElement).slice(0, 2)).toEqual([
        'new-releases',
        'selects',
      ]),
    );
    await expect(useListenerWidgetsStore.getState().listenOrder[0]).toBe(
      'new-releases',
    );
    await userEvent.click(toggle);
    await expect(
      canvas.queryByRole('button', {
        name: 'Move Tahti Selects',
      }),
    ).toBeNull();
  },
};

/** Radio and stations stay pinned above the sortable dashboard; a new
 * listener's first reorderable block is Tahti Selects. */
export const NewListenerRadioFirst: Story = {
  name: 'New listener starts on radio',
  decorators: [withMockAuth(MOCK_USERS.listener), withTahtiRouter('/')],
  beforeEach: () => {
    const restoreOrder = resetListenOrder();
    const restoreHistory = withoutListenHistory();
    return () => {
      restoreHistory();
      restoreOrder();
    };
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByTestId('radio-view');
    await canvas.findByTestId('radio-stations');
    await canvas.findByTestId('listen-dashboard');
    await waitFor(() => {
      const ids = dashboardBlockIds(canvasElement);
      expect(ids).not.toContain('radio');
      expect(ids[0]).toBe('selects');
    });
  },
};

export const SavedStationInRadioRow: Story = {
  name: 'A saved station joins the radio row',
  decorators: [withMockAuth(MOCK_USERS.listener), withTahtiRouter('/')],
  beforeEach: () => {
    const restore = resetListenOrder();
    useListenerWidgetsStore.getState().addSavedBrowserStation({
      id: 'story-kexp',
      name: 'KEXP',
      streamUrl: 'https://kexp.example/stream',
      country: 'United States',
    });
    return restore;
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByTestId('listen-dashboard');
    await expect(dashboardBlockIds(canvasElement)).not.toContain(
      'widget:browser-stations',
    );
    await expect(dashboardBlockIds(canvasElement)).not.toContain('radio');
    const stations = await canvas.findByTestId('radio-stations');
    await waitFor(() =>
      expect(within(stations).getByText('KEXP')).toBeVisible(),
    );
  },
};
