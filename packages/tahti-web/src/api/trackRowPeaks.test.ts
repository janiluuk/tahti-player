import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  fetchTrackRowPeaks,
  resetTrackRowPeaksForTests,
  ROW_PEAKS_BATCH,
} from './trackRowPeaks';

vi.mock('./mode', () => ({ isForceMock: () => false }));

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('fetchTrackRowPeaks', () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    resetTrackRowPeaksForTests();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('asks the batch route in chunks of 60 and merges the answers', async () => {
    const ids = Array.from({ length: ROW_PEAKS_BATCH + 2 }, (_, i) => `s${i}`);
    fetchMock
      .mockResolvedValueOnce(json({ peaks: { s0: [0.1] } }))
      .mockResolvedValueOnce(json({ peaks: { s61: [0.3] } }));
    expect(await fetchTrackRowPeaks(ids)).toEqual({ s0: [0.1], s61: [0.3] });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[0]![0])).toContain(
      '/api/v1/tracks/peaks?ids=s0,s1,',
    );
    expect(String(fetchMock.mock.calls[1]![0])).toContain('ids=s60,s61');
  });

  it('falls back to one request per track when the batch route is missing', async () => {
    fetchMock.mockImplementation(async (url: string) =>
      String(url).includes('/api/v1/tracks/peaks')
        ? json({ error: 'Not Found' }, 404)
        : String(url).endsWith('/a')
          ? json({ peaks: [0.5, 0.6] })
          : json({ peaks: null }),
    );
    expect(await fetchTrackRowPeaks(['a', 'b'])).toEqual({ a: [0.5, 0.6] });
    fetchMock.mockClear();
    await fetchTrackRowPeaks(['a']);
    expect(String(fetchMock.mock.calls[0]![0])).toContain(
      '/api/reactions/track/a',
    );
  });
});
