import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  clearExternalAnalyser,
  getAnalyser,
  getAnalyserVersion,
  getEngineCtx,
  getMasterGain,
  hasExternalAnalyser,
  isExternalPlaybackActive,
  preferInternalEngine,
  setExternalAnalyser,
  setExternalPlaybackActive,
  subscribeAnalyserChange,
} from './index';

function AudioContextCtor(): typeof AudioContext | null {
  const Ctx =
    globalThis.AudioContext ||
    (globalThis as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  return typeof Ctx === 'function' ? Ctx : null;
}

describe('audio-core', () => {
  afterEach(() => {
    setExternalPlaybackActive(false);
    preferInternalEngine();
  });

  it('exposes engine bridge helpers', () => {
    expect(typeof getEngineCtx).toBe('function');
    expect(typeof getMasterGain).toBe('function');
    expect(typeof preferInternalEngine).toBe('function');
    preferInternalEngine();
  });

  it('keeps getMasterGain on the same context as getEngineCtx', () => {
    const Ctx = AudioContextCtor();
    if (!Ctx) {
      return;
    }
    const ctx = getEngineCtx();
    const gain = getMasterGain();
    expect(gain.context).toBe(ctx);
  });

  it('preferInternalEngine clears an external analyser bridge', () => {
    const Ctx = AudioContextCtor();
    if (!Ctx) {
      return;
    }
    const external = new Ctx();
    const analyser = external.createAnalyser();
    setExternalAnalyser(analyser, external);
    expect(getEngineCtx()).toBe(external);
    expect(getMasterGain().context).toBe(external);
    preferInternalEngine();
    const internal = getEngineCtx();
    expect(internal).not.toBe(external);
    expect(getMasterGain().context).toBe(internal);
    void external.close();
  });

  it('notifies subscribers when the external analyser or playback status changes', () => {
    const listener = vi.fn();
    const unsubscribe = subscribeAnalyserChange(listener);
    const startVersion = getAnalyserVersion();
    const fakeAnalyser = {
      context: { sampleRate: 48000 },
      fftSize: 256,
    } as unknown as AnalyserNode;

    expect(hasExternalAnalyser()).toBe(false);
    expect(isExternalPlaybackActive()).toBe(false);

    setExternalAnalyser(fakeAnalyser, fakeAnalyser.context as AudioContext);
    expect(hasExternalAnalyser()).toBe(true);
    expect(getAnalyser()).toBe(fakeAnalyser);
    expect(getAnalyserVersion()).toBe(startVersion + 1);
    expect(listener).toHaveBeenCalledTimes(1);

    setExternalPlaybackActive(true);
    expect(isExternalPlaybackActive()).toBe(true);
    expect(listener).toHaveBeenCalledTimes(2);

    clearExternalAnalyser();
    expect(hasExternalAnalyser()).toBe(false);
    expect(listener).toHaveBeenCalledTimes(3);

    unsubscribe();
    setExternalPlaybackActive(false);
    expect(listener).toHaveBeenCalledTimes(3);
  });
});
