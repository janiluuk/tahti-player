import { act, renderHook } from '@testing-library/react';

import { usePresence } from './usePresence';

describe('usePresence', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('stays mounted while closing, then unmounts after the exit time', () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(
      ({ open }) => usePresence(open, 200),
      { initialProps: { open: true } },
    );
    expect(result.current).toEqual({ mounted: true, closing: false });

    rerender({ open: false });
    expect(result.current).toEqual({ mounted: true, closing: true });

    act(() => {
      vi.advanceTimersByTime(199);
    });
    expect(result.current.mounted).toBe(true);

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current).toEqual({ mounted: false, closing: false });
  });

  it('unmounts at once with no exit time', () => {
    const { result, rerender } = renderHook(
      ({ open }) => usePresence(open, 0),
      { initialProps: { open: true } },
    );
    rerender({ open: false });
    expect(result.current).toEqual({ mounted: false, closing: false });
  });

  it('reopens mid-close without unmounting', () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(
      ({ open }) => usePresence(open, 200),
      { initialProps: { open: true } },
    );
    rerender({ open: false });
    rerender({ open: true });
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(result.current).toEqual({ mounted: true, closing: false });
  });

  it('starts unmounted when closed', () => {
    const { result } = renderHook(() => usePresence(false, 200));
    expect(result.current).toEqual({ mounted: false, closing: false });
  });
});
