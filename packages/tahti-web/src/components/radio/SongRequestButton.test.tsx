// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import * as aiDj from '../../api/ai-dj';
import { useAuthStore } from '../../stores/authStore';
import { renderWithRouter } from '../../test/renderWithRouter';
import { SongRequestButton } from './SongRequestButton';

let requestsOpen = true;

vi.mock('../../api/ai-dj', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../api/ai-dj')>()),
  fetchStationLibrary: vi.fn(async () => ({
    data: {
      requestsOpen,
      tracks: [
        {
          id: 'snd-1',
          title: 'Atmos',
          artistName: 'Yani & Ho',
          durationSec: 300,
        },
      ],
    },
    meta: { source: 'api' },
  })),
  requestSong: vi.fn(async () => ({
    ok: true,
    data: {
      id: 'r1',
      soundId: 'snd-1',
      soundTitle: 'Atmos',
      artistName: 'Yani & Ho',
      requesterName: 'Mira',
      message: null,
      status: 'PENDING',
      createdAt: '2026-12-07T12:00:00.000Z',
    },
  })),
}));

describe('SongRequestButton', () => {
  beforeEach(() => {
    requestsOpen = true;
    useAuthStore.setState({
      user: { id: 'u1', username: 'mira' } as never,
    });
  });
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('stays hidden while the station takes no requests', async () => {
    requestsOpen = false;
    await renderWithRouter(<SongRequestButton slug="tahti-radio" />);
    await waitFor(() => expect(aiDj.fetchStationLibrary).toHaveBeenCalled());
    expect(screen.queryByRole('button', { name: 'Request a song' })).toBeNull();
  });

  it('requests a track from the station library with a message', async () => {
    await renderWithRouter(<SongRequestButton slug="tahti-radio" />);
    fireEvent.click(
      await screen.findByRole('button', { name: 'Request a song' }),
    );
    fireEvent.click(await screen.findByRole('button', { name: /Atmos/ }));
    fireEvent.change(screen.getByLabelText('Message (optional)'), {
      target: { value: 'For the night shift' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send request' }));
    await waitFor(() =>
      expect(aiDj.requestSong).toHaveBeenCalledWith(
        'tahti-radio',
        'snd-1',
        'For the night shift',
      ),
    );
  });
});
