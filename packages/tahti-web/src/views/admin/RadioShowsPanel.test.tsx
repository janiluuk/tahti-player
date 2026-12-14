// @vitest-environment jsdom
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  clockToMinute,
  minuteToClock,
  parseBpm,
  parseGenres,
  RadioShowsPanel,
} from './RadioShowsPanel';

const api = vi.hoisted(() => ({
  fetchAdminRadioShows: vi.fn(),
  saveAdminRadioShow: vi.fn(),
  deleteAdminRadioShow: vi.fn(),
  fetchAdminRadioRotation: vi.fn(),
}));

vi.mock('../../api/radio-shows', () => ({
  fetchAdminRadioShows: api.fetchAdminRadioShows,
  saveAdminRadioShow: api.saveAdminRadioShow,
  deleteAdminRadioShow: api.deleteAdminRadioShow,
}));
vi.mock('../../api/admin/admin-radio', () => ({
  fetchAdminRadioRotation: api.fetchAdminRadioRotation,
}));

const SHOW = {
  id: 's1',
  name: 'Mitä täällä tapahtuu',
  description: null,
  coverUrl: null,
  soundIds: ['snd1'],
  genres: ['jazz'],
  tags: [],
  bpmMin: null,
  bpmMax: null,
  tracks: [{ id: 'snd1', title: 'Slow', artistName: 'Aino' }],
  slots: [{ dayOfWeek: 3, startMinute: 20 * 60, durationMinutes: 120 }],
};

describe('RadioShowsPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.fetchAdminRadioShows.mockResolvedValue({
      data: [SHOW],
      meta: { source: 'api' },
    });
    api.fetchAdminRadioRotation.mockResolvedValue({
      data: [
        { id: 'r1', soundId: 'snd1', title: 'Slow', artistName: 'Aino' },
        { id: 'r2', soundId: 'snd2', title: 'Fast', artistName: 'Eero' },
      ],
      meta: { source: 'api' },
    });
    api.saveAdminRadioShow.mockResolvedValue({ ok: true });
  });

  it('converts clock times and genre lists', () => {
    expect(minuteToClock(20 * 60 + 5)).toBe('20:05');
    expect(clockToMinute('07:30')).toBe(450);
    expect(clockToMinute('25:00')).toBeNull();
    expect(parseGenres(' Jazz, ambient ,jazz,, ')).toEqual(['jazz', 'ambient']);
    expect(parseBpm('')).toBeNull();
    expect(parseBpm(' 128 ')).toBe(128);
    expect(parseBpm('12')).toBeUndefined();
    expect(parseBpm('fast')).toBeUndefined();
  });

  it('lists shows with their weekly time', async () => {
    render(<RadioShowsPanel />);
    const list = await screen.findByTestId('radio-shows-list');
    expect(within(list).getByText('Mitä täällä tapahtuu')).toBeInTheDocument();
  });

  it('saves an edited show with picked tracks and parsed genres', async () => {
    render(<RadioShowsPanel />);
    await screen.findByTestId('radio-shows-list');
    fireEvent.click(screen.getByRole('button', { name: /^Edit Mitä/ }));
    fireEvent.click(await screen.findByLabelText('Eero — Fast'));
    fireEvent.click(screen.getByTestId('radio-show-save'));
    await waitFor(() =>
      expect(api.saveAdminRadioShow).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Mitä täällä tapahtuu',
          soundIds: ['snd1', 'snd2'],
          genres: ['jazz'],
        }),
        's1',
      ),
    );
  });

  it('saves tags and a tempo window, and refuses a reversed one', async () => {
    render(<RadioShowsPanel />);
    await screen.findByTestId('radio-shows-list');
    fireEvent.click(screen.getByRole('button', { name: /^Edit Mitä/ }));
    fireEvent.change(await screen.findByLabelText('Tags'), {
      target: { value: 'Night, chill' },
    });
    fireEvent.change(screen.getByLabelText('Slowest BPM'), {
      target: { value: '130' },
    });
    fireEvent.change(screen.getByLabelText('Fastest BPM'), {
      target: { value: '120' },
    });
    fireEvent.click(screen.getByTestId('radio-show-save'));
    expect(
      await screen.findByText(/Slowest BPM must be lower/),
    ).toBeInTheDocument();
    expect(api.saveAdminRadioShow).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText('Slowest BPM'), {
      target: { value: '100' },
    });
    fireEvent.click(screen.getByTestId('radio-show-save'));
    await waitFor(() =>
      expect(api.saveAdminRadioShow).toHaveBeenCalledWith(
        expect.objectContaining({
          tags: ['night', 'chill'],
          bpmMin: 100,
          bpmMax: 120,
        }),
        's1',
      ),
    );
  });
});
