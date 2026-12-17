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
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useLibraryStore } from '../../stores/libraryStore';
import { useSettingsModalStore } from '../../stores/settingsModalStore';
import { ListenRadioStations } from './ListenRadioStations';
import { useRadioPresets } from './useListenSections';

function Harness() {
  const radio = useRadioPresets();
  return (
    <ListenRadioStations
      presets={radio.presets}
      setPresets={radio.setPresets}
      onRetry={radio.retry}
      signedIn={false}
    />
  );
}

describe('ListenRadioStations', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_FORCE_MOCK', '1');
    useLibraryStore.setState({ favoriteTracks: [] });
    useSettingsModalStore.setState({ isOpen: false });
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
  });

  const renderStations = async () => {
    const router = createRouter({
      routeTree: createRootRoute({ component: Harness }),
      history: createMemoryHistory({ initialEntries: ['/'] }),
    });
    await act(async () => {
      render(<RouterProvider router={router} />);
    });
  };

  it('shows the station row and keeps favorites in their own row', async () => {
    await renderStations();
    expect(screen.queryByTestId('radio-favorites')).toBeNull();
    const row = await screen.findByTestId('listen-radio');
    const helsinki = (
      await within(row).findByRole('link', { name: 'Radio Helsinki' })
    ).closest('[data-testid="card"]') as HTMLElement;
    await act(async () => {
      fireEvent.click(
        within(helsinki).getByRole('button', {
          name: 'Favorite Radio Helsinki',
        }),
      );
    });
    const favorites = screen.getByTestId('radio-favorites');
    expect(
      within(favorites).getByRole('link', { name: 'Radio Helsinki' }),
    ).toBeTruthy();
  });

  it('opens the Radio Browser configure dialog from the station row', async () => {
    await renderStations();
    const actions = await screen.findByTestId('radio-row-actions');
    fireEvent.click(
      within(actions).getByRole('button', { name: 'Add station' }),
    );
    // The dialog is lazy-loaded and each test starts a fresh module graph, so
    // its first open can take longer than findBy's default one second.
    expect(
      await screen.findByRole(
        'dialog',
        { name: /Configure Radio Browser directory/ },
        { timeout: 5000 },
      ),
    ).toBeTruthy();
    expect(useSettingsModalStore.getState().isOpen).toBe(false);
  });

  it('has one Add station button and no separate Add new', async () => {
    await renderStations();
    expect(screen.queryByTestId('radio-add-stations')).toBeNull();
    const actions = await screen.findByTestId('radio-row-actions');
    expect(within(actions).getAllByRole('button')).toHaveLength(1);
    expect(
      within(actions).queryByRole('button', { name: 'Add new' }),
    ).toBeNull();
  });

  it('lists Tahti Radio first among the stations', async () => {
    await renderStations();
    const link = await screen.findByRole('link', { name: 'Tahti Radio' });
    const row = screen.getAllByTestId('listen-radio')[0]!;
    const first = within(row).getAllByRole('link')[0];
    expect(first).toBe(link);
  });
});
