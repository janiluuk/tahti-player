// @vitest-environment jsdom
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { preloadSortableBlocks } from '@tahti-player/ui';

import * as discover from '../api/discover';
import * as listen from '../api/listen';
import type { AuthUser } from '../api/types';
import { clearSnapshots } from '../lib/useSnapshotFetch';
import { useAuthStore, type AuthUser } from '../stores/authStore';
import { useLibraryStore } from '../stores/libraryStore';
import {
  LATEST_NEWS_BLOCK_ID,
  NEWS_WIDGET_TYPE_ID,
  useListenerWidgetsStore,
} from '../stores/listenerWidgetsStore';
import { useStationHealthStore } from '../stores/stationHealthStore';
import { ListenView } from './ListenView';

beforeAll(async () => {
  await preloadSortableBlocks();
});

vi.mock('sonner', () => ({
  toast: { error: vi.fn(), success: vi.fn(), info: vi.fn() },
  Toaster: () => null,
}));

vi.mock('../api/radio-sources', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/radio-sources')>()),
  readIcyStreamTitle: async () => null,
}));

function never<T>(): Promise<T> {
  return new Promise<T>(() => undefined);
}

async function renderListen() {
  const router = createRouter({
    routeTree: createRootRoute({ component: () => <ListenView /> }),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  });
  await act(async () => {
    render(<RouterProvider router={router} />);
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

describe('ListenView sections', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_FORCE_MOCK', '1');
    clearSnapshots();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('shows a loading state for a slow section while the others render', async () => {
    vi.spyOn(discover, 'fetchLatestTracks').mockImplementation(never);
    await renderListen();

    const tracks = await screen.findByTestId('listen-new-tracks');
    expect(tracks.getAttribute('data-status')).toBe('loading');
    expect(tracks.getAttribute('aria-label')).toBe('Loading new tracks…');
    expect(within(tracks).getByTestId('track-table-skeleton')).toBeTruthy();
    await waitFor(() =>
      expect(screen.getByTestId('listen-on-air').textContent).toContain(
        'Northern Lights',
      ),
    );
  });

  it('shows Retry on a failed section without affecting the others', async () => {
    const onAirSpy = vi
      .spyOn(listen, 'fetchOnAirChannels')
      .mockResolvedValueOnce({
        data: { live: [], replaying: [], recent: [] },
        meta: { source: 'api', reason: 'HTTP 503' },
      });
    await renderListen();

    const onAir = await screen.findByTestId('listen-on-air');
    await within(onAir).findByText("Live & replays couldn't load");
    const tracks = await screen.findByTestId('listen-new-tracks');
    expect(tracks.getAttribute('data-status')).toBeNull();

    fireEvent.click(within(onAir).getByRole('button', { name: 'Retry' }));
    await waitFor(() =>
      expect(screen.getByTestId('listen-on-air').textContent).toContain(
        'Northern Lights',
      ),
    );
    expect(onAirSpy).toHaveBeenCalledTimes(2);
    expect(screen.queryByText("Live & replays couldn't load")).toBeNull();
  });

  it('lists new tracks in the ambient list with its sort menu', async () => {
    await renderListen();

    const tracks = await screen.findByTestId('listen-new-tracks');
    await waitFor(() =>
      expect(
        within(tracks).getByRole('button', { name: /^Sort tracks/ }),
      ).toBeTruthy(),
    );
  });

  it('shows an empty state, not an error, when nothing is on air', async () => {
    vi.spyOn(listen, 'fetchOnAirChannels').mockResolvedValue({
      data: { live: [], replaying: [], recent: [] },
      meta: { source: 'api' },
    });
    await renderListen();

    const onAir = await screen.findByTestId('listen-on-air');
    await waitFor(() =>
      expect(onAir.getAttribute('data-status')).toBe('ready'),
    );
    expect(within(onAir).getByText('Nobody is live right now')).toBeTruthy();
    expect(within(onAir).queryByRole('button', { name: 'Retry' })).toBeNull();
  });

  it('marks live cards on the artwork instead of repeating "Live now" as the subtitle', async () => {
    const { data } = await listen.fetchOnAirChannels();
    const channel = [...data.live, ...data.replaying][0]!;
    vi.spyOn(listen, 'fetchOnAirChannels').mockResolvedValue({
      data: {
        live: [{ ...channel, state: 'LIVE' }],
        replaying: [],
        recent: [],
      },
      meta: { source: 'api' },
    });
    await renderListen();

    const live = await screen.findByTestId('listen-on-air');
    await waitFor(() =>
      expect(live.textContent).toContain(channel.user.displayName),
    );
    expect(within(live).getByTestId('on-air-live-marker')).toHaveTextContent(
      'Live',
    );
    expect(within(live).getByText(`@${channel.user.username}`)).toBeTruthy();
    expect(
      within(live).queryAllByText('Live now', {
        selector: '[data-testid="card"] *',
      }),
    ).toHaveLength(0);
  });

  it('lists live and replaying channels in one row, live first, with the live pill only on live ones', async () => {
    const { data } = await listen.fetchOnAirChannels();
    const live = [...data.live, ...data.replaying][0]!;
    const replaying = {
      ...live,
      slug: 'replay-channel',
      state: 'REPLAY' as typeof live.state,
      hlsUrl: 'https://cdn.example/replay-channel/master.m3u8',
      nowPlaying: { title: 'Rotation', artistName: 'Replay', artworkUrl: null },
      user: {
        ...live.user,
        displayName: 'Replay Channel',
        username: 'replay-channel',
      },
    };
    const silent = {
      ...replaying,
      slug: 'silent-channel',
      hlsUrl: 'https://cdn.example/silent-channel/master.m3u8',
      nowPlaying: null,
      user: { ...replaying.user, displayName: 'Silent Channel' },
    };
    vi.spyOn(listen, 'fetchOnAirChannels').mockResolvedValue({
      data: { live: [live], replaying: [replaying, silent], recent: [] },
      meta: { source: 'api' },
    });
    await renderListen();

    const row = await screen.findByTestId('listen-on-air');
    await waitFor(() =>
      expect(row.textContent).toContain(replaying.user.displayName),
    );
    expect(row.textContent).not.toContain(silent.user.displayName);
    expect(screen.queryByTestId('listen-replays')).toBeNull();
    expect(within(row).getAllByTestId('on-air-live-marker')).toHaveLength(1);
    const text = row.textContent ?? '';
    expect(text.indexOf(live.user.displayName)).toBeLessThan(
      text.indexOf(replaying.user.displayName),
    );
  });

  it('hides a replay channel once its stream fails to play', async () => {
    const { data } = await listen.fetchOnAirChannels();
    const replay = data.replaying.find((c) => c.nowPlaying)!;
    vi.spyOn(listen, 'fetchOnAirChannels').mockResolvedValue({
      data: { live: [], replaying: [replay], recent: [] },
      meta: { source: 'api' },
    });
    await renderListen();

    const row = await screen.findByTestId('listen-on-air');
    await waitFor(() =>
      expect(row.textContent).toContain(replay.user.displayName),
    );
    act(() =>
      useStationHealthStore
        .getState()
        .markUnavailable(replay.hlsUrl!, { reason: 'unreachable' }),
    );
    await waitFor(() =>
      expect(screen.queryByText(replay.user.displayName)).toBeNull(),
    );
    useStationHealthStore.getState().reset();
  });
});

describe('ListenView block order', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_FORCE_MOCK', '1');
    clearSnapshots();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    useListenerWidgetsStore.setState({
      instances: [],
      installedTypeIds: [],
      savedBrowserStations: [],
      listenOrder: [],
      hiddenListenBlockIds: [],
    });
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    useAuthStore.setState({ user: null });
    useLibraryStore.setState({ history: [] });
  });

  const blockIds = () =>
    Array.from(
      screen
        .getByTestId('listen-dashboard')
        .querySelectorAll<HTMLElement>('[data-sortable-block]'),
    ).map((node) => node.dataset.sortableBlock);

  const returningListener = () => {
    useAuthStore.setState({
      user: { id: 'listener-1', username: 'listener' } as AuthUser,
    });
    useLibraryStore.setState({
      history: [
        {
          playable: {
            id: 'sound:1',
            kind: 'sound',
            title: 'First listen',
            artist: 'Aino',
            streamUrl: 'https://cdn.example/1.mp3',
            protocol: 'https',
          },
          playedAt: '2026-10-23T10:00:00.000Z',
        },
      ],
    });
  };

  it('pins Radio and stations above the sortable dashboard for a new listener', async () => {
    await renderListen();
    expect(
      await screen.findByTestId('radio-view', {}, { timeout: 5000 }),
    ).toBeTruthy();
    expect(
      await screen.findByTestId('radio-stations', {}, { timeout: 5000 }),
    ).toBeTruthy();
    expect(blockIds()).not.toContain('radio');
    expect(blockIds()[0]).toBe('selects');
  });

  it('keeps Radio pinned for a signed-in listener with no history', async () => {
    useAuthStore.setState({
      user: { id: 'listener-2', username: 'newcomer' } as AuthUser,
    });
    await renderListen();
    expect(await screen.findByTestId('radio-view')).toBeTruthy();
    expect(blockIds()).not.toContain('radio');
    expect(blockIds()[0]).toBe('selects');
  });

  it('leads with Tahti Selects once they have listened, with Recently played now under History', async () => {
    returningListener();
    await renderListen();
    expect(blockIds()[0]).toBe('selects');
    expect(blockIds()).not.toContain('recently-played');
    expect(blockIds()).not.toContain('radio');
    expect(blockIds()).not.toContain('tahti-radio');
    expect(blockIds()).not.toContain('news');
    expect(screen.queryByTestId('listen-recently-played')).toBeNull();
    expect(
      screen.queryByRole('heading', { name: 'Recently played' }),
    ).toBeNull();
    expect(
      await within(screen.getByTestId('listen-selects')).findByRole('heading', {
        name: 'Tahti Selects',
      }),
    ).toBeTruthy();
  });

  it('leads with the news widget when there is no saved order', async () => {
    returningListener();
    useListenerWidgetsStore.setState({
      instances: [
        {
          id: 'news-1',
          typeId: NEWS_WIDGET_TYPE_ID,
          input: '',
          label: 'Latest news',
          addedAt: '2026-11-01T00:00:00.000Z',
        },
      ],
      listenOrder: [],
    });
    await renderListen();
    expect(blockIds()[0]).toBe(LATEST_NEWS_BLOCK_ID);
    expect(blockIds()[1]).toBe('selects');
  });

  it('keeps the news widget first in the dashboard under pinned Radio', async () => {
    useListenerWidgetsStore.setState({
      instances: [
        {
          id: 'news-1',
          typeId: NEWS_WIDGET_TYPE_ID,
          input: '',
          label: 'Latest news',
          addedAt: '2026-11-01T00:00:00.000Z',
        },
      ],
      listenOrder: [],
    });
    await renderListen();
    expect(await screen.findByTestId('radio-view')).toBeTruthy();
    expect(blockIds().slice(0, 2)).toEqual([LATEST_NEWS_BLOCK_ID, 'selects']);
  });

  it('lists a newly saved station under Radio, not a block of its own', async () => {
    returningListener();
    await renderListen();
    expect(blockIds()[0]).toBe('selects');

    act(() => {
      useListenerWidgetsStore.getState().addSavedBrowserStation({
        id: 'kexp',
        name: 'KEXP',
        streamUrl: 'https://kexp.example/stream',
      });
    });

    expect(blockIds()).not.toContain('widget:browser-stations');
    expect(blockIds()).not.toContain('radio');
    expect(blockIds()[0]).toBe('selects');
    expect(
      within(screen.getByTestId('radio-stations')).getByRole('button', {
        name: 'Play KEXP',
      }),
    ).toBeInTheDocument();
  });

  it('keeps Order and Add in the header on wide screens', async () => {
    await renderListen();
    expect(screen.queryByTestId('listen-phone-actions')).toBeNull();
    expect(screen.getByTestId('listen-order-toggle')).toBeTruthy();
  });

  it('moves Order and Add into the tab row on phones', async () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query) =>
        ({
          matches: true,
          media: query,
          addEventListener: () => undefined,
          removeEventListener: () => undefined,
        }) as unknown as MediaQueryList,
    );
    await renderListen();
    const row = within(screen.getByTestId('listen-phone-actions'));
    expect(row.getByTestId('listen-order-toggle')).toBeTruthy();
    expect(screen.getAllByTestId('listen-order-toggle')).toHaveLength(1);
  });

  it('shows drag handles only while the Order toggle is on', async () => {
    await renderListen();
    expect(
      screen.queryByRole('button', { name: 'Move Tahti Selects' }),
    ).toBeNull();

    const toggle = screen.getByRole('button', { name: 'Order sections' });
    fireEvent.click(toggle);

    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    expect(
      screen.getByRole('button', { name: 'Move Tahti Selects' }),
    ).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Move Radio' })).toBeNull();

    fireEvent.click(toggle);
    expect(
      screen.queryByRole('button', { name: 'Move Tahti Selects' }),
    ).toBeNull();
  });

  it('follows the stored order and ignores a retired radio block id', async () => {
    returningListener();
    useListenerWidgetsStore.setState({
      listenOrder: ['radio', 'selects'],
    });
    await renderListen();
    const ids = blockIds();
    expect(ids).not.toContain('radio');
    expect(ids[0]).toBe('selects');
    expect(ids.indexOf('new-tracks')).toBeGreaterThan(ids.indexOf('selects'));
  });

  it('removes a section while ordering and restores it with Reset widgets', async () => {
    await renderListen();
    fireEvent.click(screen.getByRole('button', { name: 'Order sections' }));
    expect(
      screen.queryByRole('button', { name: 'Remove New releases' }),
    ).toBeTruthy();
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove New releases' }),
    );
    expect(screen.getByText(/Add it back from Add widget/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^Remove$/ }));
    expect(blockIds()).not.toContain('new-releases');
    expect(useListenerWidgetsStore.getState().hiddenListenBlockIds).toContain(
      'new-releases',
    );

    fireEvent.click(screen.getByTestId('listen-reset-widgets'));
    const dialog = screen.getByRole('dialog');
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Reset widgets' }),
    );
    expect(blockIds()).toContain('new-releases');
    expect(useListenerWidgetsStore.getState().hiddenListenBlockIds).toEqual([]);
  });
});
