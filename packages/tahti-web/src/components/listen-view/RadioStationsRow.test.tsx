import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { EnabledInternetRadioPreset } from '../../api/client';
import { DEFAULT_ENABLED_STATION_IDS } from '../../content/radioStations';
import { useListenerWidgetsStore } from '../../stores/listenerWidgetsStore';
import { renderWithRouter } from '../../test/renderWithRouter';
import { AddStationUrlDialog } from '../plugin-store/radio-category/AddStationUrlDialog';
import { RadioStationsRow } from './RadioStationsRow';

const radio = vi.hoisted(() => ({
  resolveStreamUrl: vi.fn(),
  lookupStationByUrl: vi.fn(),
  testRadioStream: vi.fn(),
}));
const radioPublic = vi.hoisted(() => ({
  fetchRadioStation: vi.fn(),
}));

vi.mock('../../api/radio-sources', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../api/radio-sources')>()),
  ...radio,
}));
vi.mock('../../api/radio-public', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../../api/radio-public')>();
  return {
    ...actual,
    fetchRadioStation: (...args: Parameters<typeof actual.fetchRadioStation>) =>
      radioPublic.fetchRadioStation(...args),
  };
});

const ylexPreset: EnabledInternetRadioPreset = {
  id: 'preset-ylex',
  name: 'YleX',
  genre: 'Pop / Hits',
  description: null,
  iconUrl: null,
  programmingUrl: null,
  streamUrl: 'https://example.com/ylex',
};

function AddByUrl() {
  const [open, setOpen] = useState(true);
  return open ? (
    <AddStationUrlDialog
      onAdd={useListenerWidgetsStore.getState().addSavedBrowserStation}
      onClose={() => setOpen(false)}
    />
  ) : null;
}

function renderRow(presets: Parameters<typeof RadioStationsRow>[0]['presets']) {
  return renderWithRouter(
    <RadioStationsRow
      presets={presets}
      setPresets={() => {}}
      onRetry={() => {}}
      signedIn
    />,
  );
}

describe('RadioStationsRow', () => {
  beforeEach(() => {
    radioPublic.fetchRadioStation.mockReset();
    radioPublic.fetchRadioStation.mockResolvedValue({
      data: null,
      playable: null,
      meta: { source: 'mock' },
    });
    useListenerWidgetsStore.setState({
      savedBrowserStations: [],
      enabledStationIds: [...DEFAULT_ENABLED_STATION_IDS],
    });
  });

  it('waits for the curated presets before showing catalog stations', async () => {
    await renderRow({ data: [], status: 'loading' });
    expect(
      screen.queryByRole('button', { name: 'Play YleX' }),
    ).not.toBeInTheDocument();
  });

  it('reserves the filter line while loading when enough stations are enabled', async () => {
    useListenerWidgetsStore.setState({
      enabledStationIds: Array.from({ length: 9 }, (_, i) => `station-${i}`),
    });
    await renderRow({ data: [], status: 'loading' });
    expect(
      screen.getByTestId('listen-section-filter-skeleton'),
    ).toBeInTheDocument();
  });

  it('does not reserve the filter line for eight stations or fewer', async () => {
    useListenerWidgetsStore.setState({
      enabledStationIds: Array.from({ length: 6 }, (_, i) => `station-${i}`),
    });
    await renderRow({ data: [], status: 'loading' });
    expect(
      screen.queryByTestId('listen-section-filter-skeleton'),
    ).not.toBeInTheDocument();
  });

  it('holds the still skeleton until the Tahti station has loaded, so cards do not shift in', async () => {
    let resolveStation: (value: unknown) => void = () => {};
    radioPublic.fetchRadioStation.mockReturnValue(
      new Promise((resolve) => {
        resolveStation = resolve;
      }),
    );
    const { container } = await renderRow({
      data: [ylexPreset],
      status: 'ready',
    });
    expect(
      screen.queryByRole('button', { name: 'Play YleX' }),
    ).not.toBeInTheDocument();
    expect(
      container.querySelector('[data-testid="listen-radio"]'),
    ).toHaveAttribute('data-status', 'loading');
    expect(
      container.querySelector('[data-testid="skeleton"]:not(.animate-pulse)'),
    ).not.toBeNull();

    resolveStation({ data: null, playable: null, meta: { source: 'mock' } });
    expect(
      await screen.findByRole('button', { name: 'Play YleX' }),
    ).toBeInTheDocument();
    expect(container.querySelector('[data-status="loading"]')).toBeNull();
  });

  it('shows one card per station once a preset covers it', async () => {
    await renderRow({ data: [ylexPreset], status: 'ready' });
    expect(
      await screen.findAllByRole('button', { name: 'Play YleX' }),
    ).toHaveLength(1);
    expect(
      screen.getByRole('button', { name: 'Play Radio Helsinki' }),
    ).toBeInTheDocument();
  });

  it('puts a station added by URL in the radio row with the other stations', async () => {
    radio.resolveStreamUrl.mockResolvedValue({
      streamUrl: 'https://kaamos.example/stream',
      title: 'Kaamos FM',
    });
    radio.lookupStationByUrl.mockResolvedValue(null);
    radio.testRadioStream.mockResolvedValue({
      ok: true,
      message: 'Plays fine',
    });
    await renderWithRouter(
      <>
        <RadioStationsRow
          presets={{ data: [ylexPreset], status: 'ready' }}
          setPresets={() => {}}
          onRetry={() => {}}
          signedIn
        />
        <AddByUrl />
      </>,
    );
    expect(
      screen.queryByRole('button', { name: 'Play Kaamos FM', hidden: true }),
    ).not.toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText(/example.com\/stream/), {
      target: { value: 'https://kaamos.example/stream' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Resolve & test' }));
    await screen.findByText(/Plays fine/);
    fireEvent.click(screen.getByRole('button', { name: /Add to my stations/ }));

    const radioRow = screen.getAllByTestId('listen-radio')[0]!;
    expect(
      await within(radioRow).findByRole('button', { name: 'Play Kaamos FM' }),
    ).toBeInTheDocument();
    expect(
      within(radioRow).getByRole('button', { name: 'Play YleX' }),
    ).toBeInTheDocument();
  });

  it('removes a saved station from the row after confirming', async () => {
    useListenerWidgetsStore.setState({
      savedBrowserStations: [
        {
          id: 'kaamos',
          name: 'Kaamos FM',
          streamUrl: 'https://kaamos.example/stream',
        },
      ],
    });
    await renderRow({ data: [ylexPreset], status: 'ready' });
    fireEvent.click(
      await screen.findByRole('button', { name: 'Remove Kaamos FM' }),
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Remove' }));
    await waitFor(() =>
      expect(
        useListenerWidgetsStore.getState().savedBrowserStations,
      ).toHaveLength(0),
    );
  });

  it('shows the active Tahti Radio show name on the station card', async () => {
    radioPublic.fetchRadioStation.mockResolvedValue({
      data: {
        nowPlayingShow: {
          id: 'show-1',
          name: 'Night Ambient',
          description: null,
          coverUrl: null,
          endsAt: '2026-12-13T22:00:00Z',
        },
      },
      playable: {
        id: 'radio:tahti-radio',
        kind: 'radio',
        title: 'Tahti Radio LIVE',
        artist: 'Tahti Radio',
        streamUrl: 'https://radio.example/tahti.m3u8',
        protocol: 'hls',
        channelSlug: 'tahti-radio',
      },
      meta: { source: 'api' },
    });

    await renderRow({ data: [ylexPreset], status: 'ready' });
    expect(await screen.findByText('Night Ambient')).toBeInTheDocument();
  });
});
