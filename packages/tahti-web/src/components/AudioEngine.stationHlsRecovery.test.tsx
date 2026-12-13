import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { TahtiPlayable } from '../api/types';
import { usePlayerStore } from '../stores/playerStore';
import { AudioEngine } from './AudioEngine';

const hlsInstances = vi.hoisted(() => [] as FakeHlsInstance[]);

type Handler = (event: string, data: unknown) => void;
type FakeHlsInstance = {
  handlers: Record<string, Handler>;
  startLoad: ReturnType<typeof vi.fn>;
  fire: (event: string, data?: unknown) => void;
};

vi.mock('hls.js', () => {
  class FakeHls {
    static isSupported = () => true;
    static Events = {
      ERROR: 'hlsError',
      MANIFEST_PARSED: 'hlsManifestParsed',
      FRAG_LOADED: 'hlsFragLoaded',
    };
    handlers: Record<string, Handler> = {};
    startLoad = vi.fn();
    constructor() {
      hlsInstances.push({
        handlers: this.handlers,
        startLoad: this.startLoad,
        fire: (event, data) => this.handlers[event]?.(event, data),
      });
    }
    on(event: string, handler: Handler) {
      this.handlers[event] = handler;
    }
    loadSource() {}
    attachMedia() {}
    destroy() {}
  }
  return { default: FakeHls };
});

const station: TahtiPlayable = {
  id: 'radio:tahti',
  kind: 'radio',
  title: 'Tahti Radio',
  artist: 'Tahti',
  streamUrl: 'https://stream.example/live/index.m3u8',
  protocol: 'hls',
};

const track: TahtiPlayable = {
  id: 'sound:a',
  kind: 'sound',
  title: 'A',
  artist: 'Artist',
  streamUrl: 'https://cdn.example/a.mp3',
  protocol: 'hls',
};

const networkError = {
  type: 'networkError',
  fatal: true,
  details: 'fragLoadError',
  response: { code: 404 },
};

async function start(playable: TahtiPlayable) {
  render(<AudioEngine />);
  act(() => usePlayerStore.getState().play(playable));
  await vi.waitFor(() => expect(hlsInstances.length).toBeGreaterThan(0));
  return hlsInstances[hlsInstances.length - 1]!;
}

beforeEach(() => {
  hlsInstances.length = 0;
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() =>
    Promise.resolve(),
  );
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(
    () => undefined,
  );
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(
    () => undefined,
  );
  vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockReturnValue('');
  usePlayerStore.getState().clearQueue();
  usePlayerStore.setState({ restoredPending: null, status: 'idle' });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('AudioEngine station HLS recovery', () => {
  it('restarts loading after a fatal network error instead of failing the station', async () => {
    const hls = await start(station);
    act(() => hls.fire('hlsError', networkError));
    expect(usePlayerStore.getState().status).not.toBe('error');
    await vi.waitFor(() => expect(hls.startLoad).toHaveBeenCalledTimes(1), {
      timeout: 2000,
    });
    expect(usePlayerStore.getState().status).not.toBe('error');
  });

  it('reports the station down once the retries are used up', async () => {
    const hls = await start(station);
    for (let attempt = 1; attempt <= 3; attempt++) {
      act(() => hls.fire('hlsError', networkError));
      await vi.waitFor(
        () => expect(hls.startLoad).toHaveBeenCalledTimes(attempt),
        { timeout: 5000 },
      );
    }
    act(() => hls.fire('hlsError', networkError));
    expect(usePlayerStore.getState().status).toBe('error');
    expect(hls.startLoad).toHaveBeenCalledTimes(3);
  }, 15000);

  it('starts the retry count over once a fragment loads', async () => {
    const hls = await start(station);
    for (let attempt = 1; attempt <= 3; attempt++) {
      act(() => hls.fire('hlsError', networkError));
      await vi.waitFor(
        () => expect(hls.startLoad).toHaveBeenCalledTimes(attempt),
        { timeout: 5000 },
      );
      act(() => hls.fire('hlsFragLoaded'));
    }
    act(() => hls.fire('hlsError', networkError));
    expect(usePlayerStore.getState().status).not.toBe('error');
  }, 15000);

  it('fails a media error at once, without retrying', async () => {
    const hls = await start(station);
    act(() =>
      hls.fire('hlsError', {
        type: 'mediaError',
        fatal: true,
        details: 'bufferAppendError',
      }),
    );
    expect(usePlayerStore.getState().status).toBe('error');
    expect(hls.startLoad).not.toHaveBeenCalled();
  });

  it('does not retry a track, which has its own skip path', async () => {
    const hls = await start(track);
    act(() => hls.fire('hlsError', networkError));
    expect(hls.startLoad).not.toHaveBeenCalled();
  });
});
