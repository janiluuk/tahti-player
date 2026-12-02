import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { barLines, formatCuePosition, jumpToPosition } from '../lib/hotCues';
import type {
  NativeAnalysisDetail,
  NativeHotCue,
  NativeLibraryTrack,
  TahtiNativeLibrary,
} from '../lib/nativeLibrary';
import { usePlayerStore } from '../stores/playerStore';
import { RULE_FIELDS, smartSorts } from './smartPlaylistRules';
import { analysisRows, TrackAnalysisSection } from './TrackAnalysisSection';

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock('sonner', () => ({ toast }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.useRealTimers();
  usePlayerStore.setState({ currentId: null, currentTime: 0, duration: 0 });
});

const detail = (
  patch: Partial<NativeAnalysisDetail> = {},
): NativeAnalysisDetail => ({
  analyzed: true,
  stale: false,
  peaks: Array.from({ length: 400 }, () => 100),
  loudnessLufs: -9,
  truePeakDbtp: -1,
  tagBpm: null,
  tagKey: null,
  bpmEstimate: 120,
  bpmConfidence: 0.8,
  keyEstimate: 'Am',
  keyConfidence: 0.5,
  userBpm: null,
  userKey: null,
  bpm: 120,
  key: 'Am',
  analyzedAt: '2026-12-02 10:00:00',
  energy: 7,
  firstBeatEstimate: 0.5,
  userFirstBeat: null,
  firstBeat: 0.5,
  ...patch,
});

const cue = (slot: number, position: number): NativeHotCue => ({
  slot,
  position,
  label: '',
  color: '',
  source: 'user',
});

const track = {
  id: 't1',
  available: true,
  duration: 200,
} as NativeLibraryTrack;

function setup(cues: NativeHotCue[] = [cue(0, 32.5)]) {
  const hotCues = {
    list: vi.fn(async () => cues),
    set: vi.fn(async () => cues),
    remove: vi.fn(async () => cues),
    restore: vi.fn(async () => undefined),
  };
  const setFirstBeat = vi.fn(async () => null);
  const library = {
    analysis: {
      detail: vi.fn(async () => detail()),
      setCorrections: vi.fn(),
      restoreCorrections: vi.fn(),
      analyze: vi.fn(),
      setFirstBeat,
      hotCues,
    },
  } as unknown as TahtiNativeLibrary;
  const onPlay = vi.fn();
  render(
    <TrackAnalysisSection library={library} track={track} onPlay={onPlay} />,
  );
  return { hotCues, setFirstBeat, onPlay };
}

describe('hot cue helpers', () => {
  it('formats positions and places bar lines from the first beat', () => {
    expect(formatCuePosition(65.25)).toBe('1:05.250');
    expect(barLines(0.5, 120, 10)).toEqual([0.5, 2.5, 4.5, 6.5, 8.5]);
    const thinned = barLines(0, 120, 2000, 100);
    expect(thinned.length).toBeLessThanOrEqual(100);
    expect(thinned.length).toBeGreaterThan(50);
    expect(barLines(0, 0, 100)).toEqual([]);
  });

  it('seeks the playing track at once, or starts it and seeks once it has a length', () => {
    usePlayerStore.setState({
      currentId: 'local:t1',
      duration: 200,
      isLive: false,
    });
    jumpToPosition('t1', 30, () => {
      throw new Error('already playing');
    });
    expect(usePlayerStore.getState().seekTarget).toBe(30);

    usePlayerStore.setState({ currentId: 'local:other', seekTarget: null });
    const play = vi.fn(() =>
      usePlayerStore.setState({ currentId: 'local:t1', duration: 0 }),
    );
    jumpToPosition('t1', 45, play);
    expect(play).toHaveBeenCalled();
    expect(usePlayerStore.getState().seekTarget).toBeNull();
    usePlayerStore.setState({ duration: 200 });
    expect(usePlayerStore.getState().seekTarget).toBe(45);
  });

  it('gives up waiting for a track that never starts', () => {
    vi.useFakeTimers();
    usePlayerStore.setState({ currentId: null, seekTarget: null });
    jumpToPosition('t1', 45, () => undefined);
    vi.advanceTimersByTime(20_000);
    usePlayerStore.setState({ currentId: 'local:t1', duration: 200 });
    expect(usePlayerStore.getState().seekTarget).toBeNull();
  });
});

describe('energy and beatgrid', () => {
  it('shows energy and where the first beat is, with its origin', () => {
    const rows = Object.fromEntries(
      analysisRows(detail()).map((r) => [r.label, r.value]),
    );
    expect(rows.Energy).toBe('7/10 (estimate)');
    expect(rows['First beat']).toBe('0.500 s (estimate)');
    const yours = Object.fromEntries(
      analysisRows(detail({ userFirstBeat: 0.25, firstBeat: 0.25 })).map(
        (r) => [r.label, r.value],
      ),
    );
    expect(yours['First beat']).toBe('0.250 s (your correction)');
  });

  it('is a smart playlist field and sort', () => {
    expect(RULE_FIELDS.find((f) => f.id === 'energy')?.kind).toBe('number');
    const t = ((key: string) => key) as never;
    expect(smartSorts(t).some((s) => s.id === 'energy')).toBe(true);
  });

  it('draws the grid and saves your first beat with undo', async () => {
    const { setFirstBeat } = setup();
    await screen.findByTestId('waveform');
    expect(screen.getByTestId('first-beat-marker')).toBeInTheDocument();
    expect(screen.getAllByTestId('bar-line').length).toBeGreaterThan(50);
    const input = screen.getByLabelText('Your first beat (s)');
    fireEvent.change(input, { target: { value: '999' } });
    expect(
      screen.getByText('That is past the end of the track'),
    ).toBeInTheDocument();
    fireEvent.change(input, { target: { value: '0.48' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save beatgrid' }));
    await waitFor(() => expect(setFirstBeat).toHaveBeenCalledWith('t1', 0.48));
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    const [, options] = toast.success.mock.calls[0] as [
      string,
      { action: { onClick: () => void } },
    ];
    options.action.onClick();
    expect(setFirstBeat).toHaveBeenLastCalledWith('t1', null);
  });
});

describe('hot cue pads', () => {
  it('marks set cues on the waveform and jumps to one', async () => {
    usePlayerStore.setState({
      currentId: 'local:t1',
      duration: 200,
      isLive: false,
    });
    const { onPlay } = setup();
    expect(await screen.findByTestId('hot-cue-marker')).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('button', { name: 'Jump to hot cue A at 0:32.500' }),
    );
    expect(usePlayerStore.getState().seekTarget).toBe(32.5);
    expect(onPlay).not.toHaveBeenCalled();
  });

  it('starts a track that is not playing before jumping', async () => {
    const { onPlay } = setup();
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Jump to hot cue A at 0:32.500',
      }),
    );
    expect(onPlay).toHaveBeenCalledWith(track);
  });

  it('sets an empty slot at the playhead only while the track plays', async () => {
    const { hotCues } = setup();
    await screen.findByTestId('waveform');
    const setB = screen.getByRole('button', {
      name: 'Set hot cue B at the playhead',
    });
    expect(setB).toBeDisabled();
    act(() =>
      usePlayerStore.setState({ currentId: 'local:t1', currentTime: 61.25 }),
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'Set hot cue B at the playhead' }),
    );
    await waitFor(() =>
      expect(hotCues.set).toHaveBeenCalledWith('t1', {
        slot: 1,
        position: 61.25,
        label: '',
        color: '',
        source: 'user',
      }),
    );
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith(
        'Hot cue B set.',
        expect.anything(),
      ),
    );
  });

  it('clears a cue and undo puts the previous set back', async () => {
    const { hotCues } = setup();
    fireEvent.click(
      await screen.findByRole('button', { name: 'Clear hot cue A' }),
    );
    await waitFor(() => expect(hotCues.remove).toHaveBeenCalledWith('t1', 0));
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    const [, options] = toast.success.mock.calls[0] as [
      string,
      { action: { onClick: () => void } },
    ];
    options.action.onClick();
    expect(hotCues.restore).toHaveBeenCalledWith('t1', [cue(0, 32.5)]);
  });
});
