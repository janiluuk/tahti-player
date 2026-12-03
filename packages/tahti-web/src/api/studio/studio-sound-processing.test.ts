import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { retrySoundProcessing } from './studio-sound-processing';

// A fetch spy, not `vi.mock('./studio-request')`: with a shuffled file order
// under `isolate: false` this module was sometimes evaluated against the real
// request helper (docs/agent/TESTING.md), while a global spy always applies.
function stubFetch(response: Response) {
  return vi.spyOn(globalThis, 'fetch').mockResolvedValue(response);
}

describe('retrySoundProcessing', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_FORCE_MOCK', '0');
    vi.stubEnv('VITE_ALLOW_MOCK_FALLBACK', '0');
  });
  afterEach(() => vi.unstubAllEnvs());

  it('posts to the retry route', async () => {
    const fetch = stubFetch(
      new Response(JSON.stringify({ id: 'a b', status: 'PENDING' }), {
        status: 200,
      }),
    );
    expect(await retrySoundProcessing('a b')).toEqual({ ok: true });
    expect(fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/me\/sound\/a%20b\/retry-processing$/),
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it("passes the API's refusal through", async () => {
    stubFetch(
      new Response(
        JSON.stringify({
          error: 'Only a sound that failed processing can be retried',
        }),
        { status: 409 },
      ),
    );
    expect(await retrySoundProcessing('a')).toEqual({
      ok: false,
      error: 'Only a sound that failed processing can be retried',
    });
  });
});
