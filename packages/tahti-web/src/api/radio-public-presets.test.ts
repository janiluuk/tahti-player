import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchEnabledInternetRadioPresets } from './radio-public';

describe('public internet radio presets', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('keeps retired Bauer presets off public radio surfaces', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          presets: [
            { id: 'nova', name: 'Radio Nova' },
            { id: 'nrj', name: 'NRJ' },
            { id: 'finn', name: 'FinnRadio' },
          ],
        }),
        { status: 200 },
      ),
    );

    await expect(fetchEnabledInternetRadioPresets()).resolves.toMatchObject({
      data: [{ id: 'finn', name: 'FinnRadio' }],
    });
  });
});
