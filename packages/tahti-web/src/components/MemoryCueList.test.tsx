import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { loopRegion } from '../lib/hotCues';
import type {
  NativeLibraryTrack,
  NativeMemoryCue,
  TahtiNativeLibrary,
} from '../lib/nativeLibrary';
import { usePlayerStore } from '../stores/playerStore';
import { MemoryCueList } from './MemoryCueList';

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock('sonner', () => ({ toast }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  usePlayerStore.setState({
    currentId: null,
    currentTime: 0,
    duration: 0,
    seekTarget: null,
  });
});

const memory = (
  id: number,
  position: number,
  loopEnd: number | null = null,
  label = '',
): NativeMemoryCue => ({
  id,
  position,
  loopEnd,
  label,
  color: '',
  source: 'rekordbox',
});

const track = {
  id: 't1',
  available: true,
  duration: 200,
} as NativeLibraryTrack;

const CUES = [memory(1, 64.5), memory(2, 96, 104, 'Build loop')];

function setup(cues: NativeMemoryCue[] = CUES) {
  const memoryCues = {
    list: vi.fn(async () => cues),
    add: vi.fn(async () => cues),
    remove: vi.fn(async () => cues),
    restore: vi.fn(async () => undefined),
  };
  const library = {
    analysis: { memoryCues },
  } as unknown as TahtiNativeLibrary;
  const onPlay = vi.fn();
  const onChanged = vi.fn(async () => undefined);
  render(
    <MemoryCueList
      library={library}
      track={track}
      cues={cues}
      onChanged={onChanged}
      onPlay={onPlay}
    />,
  );
  return { memoryCues, onPlay, onChanged };
}

const playing = (currentTime: number) =>
  act(() =>
    usePlayerStore.setState({
      currentId: 'local:t1',
      duration: 200,
      isLive: false,
      currentTime,
    }),
  );

describe('MemoryCueList', () => {
  it('shows an empty state with a hint to import or add', () => {
    setup([]);
    expect(screen.getByText(/No memory cues or loops yet/)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Add memory cue at the playhead' }),
    ).toBeDisabled();
  });

  it('lists memory cues and loops and starts the track to jump', () => {
    const { onPlay } = setup();
    expect(
      screen.getByRole('button', { name: 'Jump to Memory cue at 1:04.500' }),
    ).toBeInTheDocument();
    expect(screen.getByText('1:36.000 to 1:44.000')).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('button', { name: 'Jump to Build loop at 1:36.000' }),
    );
    expect(onPlay).toHaveBeenCalledWith(track);
  });

  it('plays a loop: seeks back at its end until the listener exits', () => {
    playing(10);
    setup();
    const loop = screen.getByRole('button', {
      name: 'Play loop Build loop (1:36.000 to 1:44.000)',
    });
    fireEvent.click(loop);
    expect(usePlayerStore.getState().seekTarget).toBe(96);
    expect(screen.getByRole('status')).toHaveTextContent(
      'Looping 1:36.000 to 1:44.000',
    );

    usePlayerStore.setState({ seekTarget: null });
    playing(104.05);
    expect(usePlayerStore.getState().seekTarget).toBe(96);

    fireEvent.click(
      screen.getByRole('button', { name: 'Exit loop Build loop' }),
    );
    usePlayerStore.setState({ seekTarget: null });
    playing(104.05);
    expect(usePlayerStore.getState().seekTarget).toBeNull();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('adds a cue at the playhead and removes one with undo', async () => {
    playing(12.25);
    const { memoryCues } = setup();
    fireEvent.click(
      screen.getByRole('button', { name: 'Add memory cue at the playhead' }),
    );
    await waitFor(() =>
      expect(memoryCues.add).toHaveBeenCalledWith('t1', {
        id: 0,
        position: 12.25,
        loopEnd: null,
        label: '',
        color: '',
        source: 'user',
      }),
    );
    await waitFor(() => expect(toast.success).toHaveBeenCalledTimes(1));

    fireEvent.click(screen.getByRole('button', { name: 'Remove Build loop' }));
    await waitFor(() =>
      expect(memoryCues.remove).toHaveBeenCalledWith('t1', 2),
    );
    await waitFor(() =>
      expect(toast.success).toHaveBeenLastCalledWith(
        'Removed Build loop.',
        expect.anything(),
      ),
    );
    const [, options] = toast.success.mock.calls[1] as [
      string,
      { action: { onClick: () => void } },
    ];
    options.action.onClick();
    expect(memoryCues.restore).toHaveBeenCalledWith('t1', CUES);
  });
});

describe('loopRegion', () => {
  it('starts the track, loops once it lands, and ends when the listener seeks away', () => {
    usePlayerStore.setState({ currentId: 'local:other', duration: 100 });
    const onExit = vi.fn();
    const play = vi.fn(() =>
      usePlayerStore.setState({
        currentId: 'local:t1',
        duration: 0,
        currentTime: 0,
      }),
    );
    const stop = loopRegion('t1', 30, 34, play, onExit);
    expect(play).toHaveBeenCalledOnce();
    usePlayerStore.setState({ duration: 200 });
    expect(usePlayerStore.getState().seekTarget).toBe(30);

    usePlayerStore.setState({ seekTarget: null, currentTime: 34.05 });
    expect(usePlayerStore.getState().seekTarget).toBe(30);
    expect(onExit).not.toHaveBeenCalled();

    usePlayerStore.setState({ seekTarget: null, currentTime: 120 });
    expect(onExit).toHaveBeenCalledOnce();
    usePlayerStore.setState({ currentTime: 34.05 });
    expect(usePlayerStore.getState().seekTarget).toBeNull();
    stop();
  });

  it('reads the audio element clock when present', () => {
    const audio = { currentTime: 30 } as HTMLAudioElement;
    usePlayerStore.setState({
      currentId: 'local:t1',
      duration: 200,
      currentTime: 0,
      audioElement: audio,
      seekTarget: null,
      isLive: false,
    });
    const stop = loopRegion('t1', 30, 34, vi.fn());
    audio.currentTime = 34.04;
    usePlayerStore.setState({ currentTime: 33 });
    expect(usePlayerStore.getState().seekTarget).toBe(30);
    stop();
  });

  it('ends when another track plays', () => {
    usePlayerStore.setState({
      currentId: 'local:t1',
      duration: 200,
      isLive: false,
    });
    const onExit = vi.fn();
    loopRegion('t1', 30, 34, vi.fn(), onExit);
    usePlayerStore.setState({ currentId: 'local:t2' });
    expect(onExit).toHaveBeenCalledOnce();
  });
});
