import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const loads = { count: 0 };

type Loader = typeof import('./hlsLoader');

async function freshLoader(): Promise<Loader> {
  vi.resetModules();
  vi.doMock('hls.js', () => {
    loads.count += 1;
    return { default: class FakeHls {} };
  });
  return import('./hlsLoader');
}

async function flush() {
  await vi.dynamicImportSettled();
}

function setSaveData(saveData: boolean | undefined) {
  Object.defineProperty(navigator, 'connection', {
    configurable: true,
    value: saveData === undefined ? undefined : { saveData },
  });
}

function stubAirPlay(nativeHls: boolean) {
  Object.defineProperty(window, 'WebKitPlaybackTargetAvailabilityEvent', {
    configurable: true,
    value: class {},
  });
  vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockReturnValue(
    nativeHls ? 'maybe' : '',
  );
}

beforeEach(() => {
  loads.count = 0;
  setSaveData(undefined);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
  Reflect.deleteProperty(window, 'WebKitPlaybackTargetAvailabilityEvent');
});

describe('loadHls', () => {
  it('shares one import across callers', async () => {
    const { loadHls } = await freshLoader();
    const first = loadHls();
    expect(loadHls()).toBe(first);
    await first;
    expect(loadHls()).toBe(first);
    expect(loads.count).toBe(1);
  });

  it('reuses a prefetched import for playback', async () => {
    const { loadHls, prefetchHls } = await freshLoader();
    prefetchHls();
    prefetchHls();
    await flush();
    await loadHls();
    expect(loads.count).toBe(1);
  });
});

describe('idle behaviour', () => {
  it('does not fetch hls.js just by loading the module', async () => {
    vi.useFakeTimers();
    const requestIdleCallback = vi.fn();
    vi.stubGlobal('requestIdleCallback', requestIdleCallback);
    await freshLoader();
    await vi.runAllTimersAsync();
    vi.useRealTimers();
    await flush();
    expect(requestIdleCallback).not.toHaveBeenCalled();
    expect(loads.count).toBe(0);
  });
});

describe('prefersNativeHls', () => {
  it('needs both AirPlay and native HLS support', async () => {
    const { canPlayNativeHls, prefersNativeHls } = await freshLoader();
    const audio = {
      canPlayType: (type: string) =>
        type === 'application/vnd.apple.mpegurl' ? 'maybe' : '',
    };
    expect(canPlayNativeHls(audio)).toBe(true);
    expect(prefersNativeHls(audio)).toBe(false);

    stubAirPlay(true);
    expect(prefersNativeHls(audio)).toBe(true);
  });

  it('reports no native support when the browser rejects the mime type', async () => {
    const { canPlayNativeHls, prefersNativeHls } = await freshLoader();
    const audio = { canPlayType: () => '' };
    expect(canPlayNativeHls(audio)).toBe(false);
    expect(prefersNativeHls(audio)).toBe(false);
  });
});

describe('prefetchHls', () => {
  it('skips when the user asked to save data', async () => {
    setSaveData(true);
    const { prefetchHls } = await freshLoader();
    prefetchHls();
    await flush();
    expect(loads.count).toBe(0);
  });

  it('skips in AirPlay-capable browsers that play HLS natively', async () => {
    stubAirPlay(true);
    const { prefetchHls } = await freshLoader();
    prefetchHls();
    await flush();
    expect(loads.count).toBe(0);
  });

  it('still prefetches on AirPlay browsers without native HLS', async () => {
    stubAirPlay(false);
    const { prefetchHls } = await freshLoader();
    prefetchHls();
    await flush();
    expect(loads.count).toBe(1);
  });
});
