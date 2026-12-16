// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { TahtiPlayable } from '../api/types';
import { useAuthStore } from '../stores/authStore';
import { usePlayerStore } from '../stores/playerStore';
import { renderWithRouter } from '../test/renderWithRouter';
import { PlayableAmbientTrackList } from './PlayableAmbientTrackList';

const { seekbarRenders, tableRenders } = vi.hoisted(() => ({
  seekbarRenders: [] as { title: string; progress: number }[],
  tableRenders: { count: 0 },
}));

vi.mock('./PlayableTrackTable', () => ({
  PlayableTrackTable: () => {
    tableRenders.count += 1;
    return <div data-testid="track-table" />;
  },
}));

vi.mock('@tahti-player/ui', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tahti-player/ui')>()),
  Waveform: ({
    'aria-label': label,
    progress,
    onSeek,
  }: {
    'aria-label'?: string;
    progress: number;
    onSeek?: (fraction: number) => void;
  }) => {
    seekbarRenders.push({
      title: label?.replace(/^Seek /, '') ?? '',
      progress,
    });
    return (
      <button type="button" aria-label={label} onClick={() => onSeek?.(0.5)}>
        {progress.toFixed(2)}
      </button>
    );
  },
}));

const ROWS = 20;
const items: TahtiPlayable[] = Array.from({ length: ROWS }, (_, index) => ({
  id: `sound:s${index}`,
  kind: 'sound',
  title: `Track ${index}`,
  artist: 'Artist',
  streamUrl: `https://cdn.example/${index}.mp3`,
  protocol: 'https',
  durationSec: 200,
  peaks: [10, 20, 30],
}));

beforeEach(() => {
  localStorage.clear();
  seekbarRenders.length = 0;
  usePlayerStore.getState().clearQueue();
});

afterEach(() => {
  cleanup();
  usePlayerStore.getState().clearQueue();
});

describe('PlayableAmbientTrackList during playback', () => {
  it('redraws only the playing row on a progress tick', async () => {
    usePlayerStore.getState().play(items[3]!);
    await renderWithRouter(<PlayableAmbientTrackList items={items} />);
    act(() => usePlayerStore.getState().setProgress(10, 200));
    seekbarRenders.length = 0;

    act(() => usePlayerStore.getState().setProgress(11, 200));

    expect(seekbarRenders).toEqual([{ title: 'Track 3', progress: 11 / 200 }]);
  });

  it('leaves the table view alone on a progress tick', async () => {
    usePlayerStore.getState().play(items[3]!);
    await renderWithRouter(
      <PlayableAmbientTrackList items={items} initialView="list" />,
    );
    await screen.findByTestId('track-table');
    act(() => usePlayerStore.getState().setProgress(10, 200));
    tableRenders.count = 0;

    act(() => usePlayerStore.getState().setProgress(11, 200));
    act(() => usePlayerStore.getState().setProgress(12, 200));

    expect(tableRenders.count).toBe(0);
  });

  it('seeks the playing row and leaves the others at the start', async () => {
    usePlayerStore.getState().play(items[3]!);
    await renderWithRouter(<PlayableAmbientTrackList items={items} />);
    act(() => usePlayerStore.getState().setProgress(50, 200));

    expect(
      screen.getByRole('button', { name: 'Seek Track 3' }).textContent,
    ).toBe('0.25');
    expect(
      screen.getByRole('button', { name: 'Seek Track 4' }).textContent,
    ).toBe('0.00');

    fireEvent.click(screen.getByRole('button', { name: 'Seek Track 3' }));
    expect(usePlayerStore.getState().seekTarget).toBe(100);
  });
});

describe('PlayableAmbientTrackList initialLimit', () => {
  const rowCount = () =>
    screen.queryAllByRole('button', { name: /^Seek Track / }).length;

  it('renders the first rows and reveals the rest on Show more', async () => {
    await renderWithRouter(
      <PlayableAmbientTrackList items={items} initialLimit={8} />,
    );
    expect(rowCount()).toBe(8);

    fireEvent.click(
      screen.getByRole('button', { name: 'Show 12 more tracks' }),
    );

    expect(rowCount()).toBe(ROWS);
    expect(screen.queryByTestId('track-list-show-more')).toBeNull();
  });

  it('counts DJ sets as sets on the Show more button', async () => {
    await renderWithRouter(
      <PlayableAmbientTrackList
        items={items}
        initialLimit={8}
        itemNoun="sets"
      />,
    );
    expect(
      screen.getByRole('button', { name: 'Show 12 more sets' }),
    ).toBeInTheDocument();
  });

  it('shows no control when the list already fits', async () => {
    await renderWithRouter(
      <PlayableAmbientTrackList items={items} initialLimit={ROWS} />,
    );
    expect(rowCount()).toBe(ROWS);
    expect(screen.queryByTestId('track-list-show-more')).toBeNull();
  });

  it('filters across every track, not just the visible ones', async () => {
    await renderWithRouter(
      <PlayableAmbientTrackList items={items} initialLimit={8} filterable />,
    );
    fireEvent.change(screen.getByRole('searchbox'), {
      target: { value: 'Track 19' },
    });

    expect(screen.getByRole('button', { name: 'Seek Track 19' })).toBeTruthy();
    expect(screen.queryByTestId('track-list-show-more')).toBeNull();
  });

  it('keeps the initial DOM under the home New-tracks node budget', async () => {
    const many = Array.from({ length: 80 }, (_, index) => ({
      ...items[0]!,
      id: `sound:home-${index}`,
      title: `Track ${index}`,
      streamUrl: `https://cdn.example/home-${index}.mp3`,
    }));
    const { container } = await renderWithRouter(
      <div data-testid="listen-new-tracks">
        <PlayableAmbientTrackList items={many} filterable initialLimit={12} />
      </div>,
    );
    expect(rowCount()).toBe(12);
    expect(
      screen.getByRole('button', { name: 'Show 68 more tracks' }),
    ).toBeTruthy();
    expect(container.querySelectorAll('*').length).toBeLessThan(900);
  });

  it('keeps a sane DOM ceiling after Show more expands the list', async () => {
    const many = Array.from({ length: 80 }, (_, index) => ({
      ...items[0]!,
      id: `sound:home-expand-${index}`,
      title: `Track ${index}`,
      streamUrl: `https://cdn.example/home-expand-${index}.mp3`,
    }));
    const { container } = await renderWithRouter(
      <div data-testid="listen-new-tracks-expanded">
        <PlayableAmbientTrackList items={many} filterable initialLimit={12} />
      </div>,
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'Show 68 more tracks' }),
    );
    expect(rowCount()).toBe(80);
    expect(container.querySelectorAll('*').length).toBeLessThan(4500);
  });
});

describe('PlayableAmbientTrackList row actions', () => {
  afterEach(() => {
    cleanup();
    useAuthStore.setState({ user: null, hydrated: true, loading: false });
  });

  it('offers Add to playlist to a signed-in listener and opens the picker', async () => {
    useAuthStore.setState({
      user: {
        id: 'u1',
        email: 'listener@tahti.live',
        username: 'listener',
        displayName: 'Listener',
        role: 'LISTENER',
        isBoard: false,
        isMember: false,
      },
      hydrated: true,
      loading: false,
    });
    await renderWithRouter(
      <PlayableAmbientTrackList items={items.slice(0, 2)} />,
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'Add Track 0 to a playlist' }),
    );
    expect(await screen.findByText('Add to playlist')).toBeTruthy();
  });

  it('queues a row on Shift+click of its artwork play control', async () => {
    await renderWithRouter(
      <PlayableAmbientTrackList items={items.slice(0, 2)} />,
    );
    const play = screen.getByRole('button', {
      name: 'Play Track 1 · Shift+click to queue',
    });
    fireEvent.click(play, { shiftKey: true });
    const player = usePlayerStore.getState();
    expect(player.queue.map((queued) => queued.id)).toEqual(['sound:s1']);
    expect(player.currentId).not.toBe('sound:s1');
  });

  it('does not offer it signed out', async () => {
    await renderWithRouter(
      <PlayableAmbientTrackList items={items.slice(0, 2)} />,
    );
    expect(
      screen.queryByRole('button', { name: 'Add Track 0 to a playlist' }),
    ).toBeNull();
  });

  it('drops a leading artist name from the title when the artist is listed', async () => {
    await renderWithRouter(
      <PlayableAmbientTrackList
        items={[
          {
            id: 'sound:dup',
            kind: 'sound',
            title: 'Minh Nguyen — Acoustic Set',
            artist: 'Minh Nguyen',
            streamUrl: 'https://cdn.example/dup.mp3',
            protocol: 'https',
            durationSec: 120,
          },
        ]}
      />,
    );
    expect(screen.getByText('Acoustic Set')).toBeTruthy();
    expect(screen.getByText('Minh Nguyen')).toBeTruthy();
    expect(screen.queryByText('Minh Nguyen — Acoustic Set')).toBeNull();
  });

  it('opens the track context menu on right-click and skips Shift+right-click', async () => {
    await renderWithRouter(
      <PlayableAmbientTrackList items={items.slice(0, 2)} />,
    );
    const rows = screen.getAllByTestId('ambient-track-row');
    fireEvent.contextMenu(rows[0]!, {
      shiftKey: true,
      clientX: 20,
      clientY: 30,
    });
    expect(screen.queryByText('Play now')).toBeNull();

    fireEvent.contextMenu(rows[0]!, { clientX: 120, clientY: 90 });
    expect(
      await screen.findByText('Play now', {}, { timeout: 8000 }),
    ).toBeTruthy();
    expect(screen.getByText('Add to queue')).toBeTruthy();
  });
});

describe('PlayableAmbientTrackList empty', () => {
  it('shows the empty CTA when there are no tracks', async () => {
    await renderWithRouter(
      <PlayableAmbientTrackList items={[]} emptyMessage="No blocks yet" />,
    );
    expect(screen.getByText('No blocks yet')).toBeTruthy();
  });
});
