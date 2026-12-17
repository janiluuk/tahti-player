// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { TahtiPlayable } from '../api/types';
import { usePlayerStore } from '../stores/playerStore';
import { usePlayerWaveformStore } from '../stores/playerWaveformStore';
import { ConnectedPlayerBar } from './ConnectedPlayerBar';

vi.mock('@tanstack/react-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-router')>()),
  useNavigate: () => vi.fn(),
}));
vi.mock('./PlayerSeekBar', () => ({
  ConnectedSeekBar: () => <div>seek bar</div>,
  PlayerLiveBadge: () => <span>live</span>,
}));
vi.mock('./SidebarQueuePanel', () => ({ SidebarQueuePanel: () => null }));

const TRACK: TahtiPlayable = {
  id: 'sound:abc',
  kind: 'sound',
  title: 'Night Drive',
  artist: 'Aino',
  streamUrl: 'https://cdn.example/a.mp3',
  protocol: 'https',
};

const STORAGE_KEY = 'tahti-web:player-waveform';

async function renderBar() {
  await act(async () => {
    render(<ConnectedPlayerBar />);
  });
}

describe('ConnectedPlayerBar waveform view', () => {
  beforeEach(() => {
    localStorage.removeItem(STORAGE_KEY);
    usePlayerWaveformStore.setState({ open: true });
    usePlayerStore.getState().clearQueue();
    usePlayerStore.getState().playFromList([TRACK], 0);
    usePlayerStore.setState({ status: 'playing' });
  });

  afterEach(() => {
    cleanup();
    usePlayerStore.getState().clearQueue();
    usePlayerWaveformStore.setState({ open: true });
    localStorage.removeItem(STORAGE_KEY);
  });

  it('opens with the waveform by default and hides the plain seek bar', async () => {
    await renderBar();
    expect(screen.getByTestId('player-waveform')).toBeInTheDocument();
    expect(screen.getByTestId('player-seek-elapsed')).toBeInTheDocument();
    expect(screen.queryByText('seek bar')).toBeNull();
  });

  it('minimizes to the plain seek bar and maximizes back', async () => {
    await renderBar();
    fireEvent.click(screen.getByTestId('player-waveform-hide'));
    expect(screen.queryByTestId('player-waveform')).toBeNull();
    expect(screen.getByText('seek bar')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('player-waveform-show'));
    expect(screen.getByTestId('player-waveform')).toBeInTheDocument();
    expect(screen.queryByText('seek bar')).toBeNull();
  });

  it('remembers a minimized waveform across reloads', async () => {
    await renderBar();
    fireEvent.click(screen.getByTestId('player-waveform-hide'));
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}').state).toEqual(
      { open: false },
    );

    cleanup();
    usePlayerWaveformStore.setState({ open: false });
    await renderBar();
    expect(screen.queryByTestId('player-waveform')).toBeNull();
    expect(screen.getByTestId('player-waveform-show')).toBeInTheDocument();
  });

  it('shows no waveform for a live stream', async () => {
    usePlayerStore.setState({ isLive: true });
    await renderBar();
    expect(screen.queryByTestId('player-waveform')).toBeNull();
    expect(screen.queryByTestId('player-waveform-show')).toBeNull();
    usePlayerStore.setState({ isLive: false });
  });
});
