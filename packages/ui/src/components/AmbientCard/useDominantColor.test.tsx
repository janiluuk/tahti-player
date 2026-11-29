import { act, renderHook } from '@testing-library/react';

import { resetDominantColorCache, useDominantColor } from './useDominantColor';

type MockImageInstance = {
  onload: (() => void) | null;
  onerror: (() => void) | null;
  src: string;
};

describe('useDominantColor', () => {
  const originalImage = globalThis.Image;
  const images: MockImageInstance[] = [];

  beforeEach(() => {
    resetDominantColorCache();
    images.length = 0;
    class MockImage {
      crossOrigin = '';
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      src = '';

      constructor() {
        images.push(this);
      }
    }
    Object.defineProperty(globalThis, 'Image', {
      configurable: true,
      writable: true,
      value: MockImage,
    });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage: vi.fn(),
      getImageData: () => ({
        data: new Uint8ClampedArray([10, 20, 30, 255, 30, 40, 50, 255]),
      }),
    } as unknown as CanvasRenderingContext2D);
  });

  afterEach(() => {
    Object.defineProperty(globalThis, 'Image', {
      configurable: true,
      writable: true,
      value: originalImage,
    });
    vi.restoreAllMocks();
  });

  it('shares an in-flight sample and reuses the cached colour', async () => {
    const first = renderHook(() => useDominantColor('/same-cover.jpg'));
    const second = renderHook(() => useDominantColor('/same-cover.jpg'));

    expect(images).toHaveLength(1);

    await act(async () => {
      images[0]!.onload?.();
      await Promise.resolve();
    });

    expect(first.result.current).toEqual([20, 30, 40]);
    expect(second.result.current).toEqual([20, 30, 40]);

    first.unmount();
    second.unmount();
    const cached = renderHook(() => useDominantColor('/same-cover.jpg'));

    expect(cached.result.current).toEqual([20, 30, 40]);
    expect(images).toHaveLength(1);
  });

  it('samples different artwork independently', () => {
    renderHook(() => useDominantColor('/first-cover.jpg'));
    renderHook(() => useDominantColor('/second-cover.jpg'));

    expect(images).toHaveLength(2);
  });
});
