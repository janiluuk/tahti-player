import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { resetRowPeaksForTests, useRowPeaks } from './useRowPeaks';

const fetchTrackRowPeaks = vi.fn();
vi.mock('../api/trackRowPeaks', () => ({
  fetchTrackRowPeaks: (ids: string[]) => fetchTrackRowPeaks(ids),
}));

describe('useRowPeaks', () => {
  beforeEach(() => {
    resetRowPeaksForTests();
    fetchTrackRowPeaks.mockReset();
  });
  afterEach(() => {
    resetRowPeaksForTests();
  });

  it('fetches waveforms only for rows that arrived without peaks', async () => {
    fetchTrackRowPeaks.mockResolvedValue({ b: [0.2, 0.4] });
    const items = [
      { id: 'sound:a', peaks: [0.1] },
      { id: 'sound:b', peaks: null },
      { id: 'sound:c' },
      { id: 'local:file.mp3' },
    ];
    const { result } = renderHook(() => useRowPeaks(items));
    await waitFor(() => {
      expect(result.current).toEqual({ 'sound:b': [0.2, 0.4] });
    });
    expect(fetchTrackRowPeaks).toHaveBeenCalledTimes(1);
    expect(fetchTrackRowPeaks).toHaveBeenCalledWith(['b', 'c']);
  });

  it('does not ask again for ids it already resolved', async () => {
    fetchTrackRowPeaks.mockResolvedValue({});
    const items = [{ id: 'sound:x', peaks: null }];
    const first = renderHook(() => useRowPeaks(items));
    await waitFor(() => expect(fetchTrackRowPeaks).toHaveBeenCalledTimes(1));
    first.unmount();
    renderHook(() => useRowPeaks([...items]));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(fetchTrackRowPeaks).toHaveBeenCalledTimes(1);
  });
});
