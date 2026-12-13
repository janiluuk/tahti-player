import { beforeEach, describe, expect, it } from 'vitest';

import type { TahtiPlayable } from '../api/types';
import { usePlayerStore } from './playerStore';

const track = (name: string): TahtiPlayable => ({
  id: `local:${name}`,
  kind: 'sound',
  title: name,
  artist: 'Artist',
  streamUrl: `asset://${name}`,
  protocol: 'https',
  sourceProvider: 'local',
  durationSec: 60,
});
const current = () => usePlayerStore.getState().currentId;

beforeEach(() => {
  usePlayerStore.getState().clearQueue();
  usePlayerStore.setState({
    repeatMode: 'off',
    shuffle: false,
    failedSkips: 0,
  });
});

describe('skipFailed', () => {
  it('moves straight on to the next track when one will not load', () => {
    usePlayerStore
      .getState()
      .play(track('a'), { enqueueRest: [track('b'), track('c')] });
    expect(usePlayerStore.getState().skipFailed()).toBe(true);
    expect(current()).toBe('local:b');
  });

  it('skips even when the broken track is on repeat-one', () => {
    usePlayerStore.setState({ repeatMode: 'one' });
    usePlayerStore.getState().play(track('a'), { enqueueRest: [track('b')] });
    expect(usePlayerStore.getState().skipFailed()).toBe(true);
    expect(current()).toBe('local:b');
  });

  it('stops instead of looping once every queued track has failed', () => {
    usePlayerStore.setState({ repeatMode: 'all' });
    usePlayerStore
      .getState()
      .play(track('a'), { enqueueRest: [track('b'), track('c')] });
    expect(usePlayerStore.getState().skipFailed()).toBe(true);
    expect(usePlayerStore.getState().skipFailed()).toBe(true);
    expect(usePlayerStore.getState().skipFailed()).toBe(false);
  });

  it('starts counting again after a track plays', () => {
    usePlayerStore
      .getState()
      .play(track('a'), { enqueueRest: [track('b'), track('c')] });
    usePlayerStore.getState().skipFailed();
    usePlayerStore.getState().setStatus('playing');
    expect(usePlayerStore.getState().failedSkips).toBe(0);
  });

  it('has nothing to skip to at the end of the queue', () => {
    usePlayerStore.getState().play(track('a'), { enqueueRest: [track('b')] });
    usePlayerStore.getState().skipFailed();
    expect(usePlayerStore.getState().skipFailed()).toBe(false);
    expect(current()).toBe('local:b');
  });

  it('returns to the last radio station when the failing track has no next item', () => {
    const radio: TahtiPlayable = {
      id: 'radio:tahti-radio',
      kind: 'radio',
      title: 'Tahti Radio',
      artist: 'Tahti',
      streamUrl: 'https://cdn.example/tahti-radio/master.m3u8',
      protocol: 'hls',
    };
    usePlayerStore.getState().play(radio);
    usePlayerStore.getState().play(track('broken'));
    expect(usePlayerStore.getState().skipFailed()).toBe(true);
    expect(current()).toBe('radio:tahti-radio');
  });
});
