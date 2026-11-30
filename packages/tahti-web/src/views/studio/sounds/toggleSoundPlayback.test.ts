// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { usePlayerStore } from '../../../stores/playerStore';
import { toggleSoundPlayback } from './toggleSoundPlayback';

const playable = {
  id: 'sound:s1',
  kind: 'sound' as const,
  title: 'Moonlight Drive',
  artist: 'You',
  streamUrl: 'https://cdn.example/s1.mp3',
  protocol: 'https' as const,
};

describe('toggleSoundPlayback', () => {
  beforeEach(() => {
    usePlayerStore.getState().clearQueue();
  });
  afterEach(() => {
    usePlayerStore.getState().clearQueue();
  });

  it('starts a track that is not current', () => {
    const start = vi.fn();
    toggleSoundPlayback('s1', start);
    expect(start).toHaveBeenCalledTimes(1);
  });

  it('pauses the current track without reloading it', () => {
    usePlayerStore.getState().play(playable);
    usePlayerStore.getState().setStatus('playing');
    const start = vi.fn();
    toggleSoundPlayback('s1', start);
    expect(start).not.toHaveBeenCalled();
    expect(usePlayerStore.getState().status).toBe('paused');
  });

  it('resumes the current track when it is paused', () => {
    usePlayerStore.getState().play(playable);
    usePlayerStore.getState().setStatus('paused');
    const start = vi.fn();
    toggleSoundPlayback('s1', start);
    expect(start).not.toHaveBeenCalled();
    expect(usePlayerStore.getState().status).toBe('playing');
  });
});
