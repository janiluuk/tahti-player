import { afterEach, describe, expect, it, vi } from 'vitest';

import { useStudioPreviewStore } from '../../stores/studioPreviewStore';
import { fetchFanPayoutSummary, fetchRecentSounds } from './studio-recent';

function failWith(status: number) {
  return vi.fn().mockResolvedValue(
    new Response(JSON.stringify({ error: 'nope' }), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  );
}

describe('studio recent activity', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    useStudioPreviewStore.setState({ active: false });
  });

  it('shows sample uploads in the Studio preview when the API fails', async () => {
    vi.stubGlobal('fetch', failWith(401));
    useStudioPreviewStore.setState({ active: true });

    const { data, meta } = await fetchRecentSounds();
    expect(data.length).toBeGreaterThan(0);
    expect(meta.source).toBe('mock');
  });

  it('shows sample income in the Studio preview when the API fails', async () => {
    vi.stubGlobal('fetch', failWith(401));
    useStudioPreviewStore.setState({ active: true });

    const { data, meta } = await fetchFanPayoutSummary();
    expect(data).toEqual({ thisMonthNetCents: 1240 });
    expect(meta.source).toBe('mock');
  });

  it('reports an API error with no data outside the preview', async () => {
    vi.stubEnv('VITE_ALLOW_MOCK_FALLBACK', '0');
    vi.stubGlobal('fetch', failWith(500));

    const sounds = await fetchRecentSounds();
    expect(sounds.data).toEqual([]);
    expect(sounds.meta.source).toBe('api');

    const income = await fetchFanPayoutSummary();
    expect(income.data).toBeNull();
    expect(income.meta.source).toBe('api');
  });
});
