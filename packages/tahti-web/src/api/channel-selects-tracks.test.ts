import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchChannelSound } from './client';
import { clearGetCache } from './getCache';

describe('fetchChannelSound Tahti Selects', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    clearGetCache();
  });

  it('appends curated picks and leaves Yaniho off the channel', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/items')) {
        return Response.json([
          {
            id: 'owned',
            title: 'Lag',
            artistName: 'Loyalty Freak Music',
            audioUrl: 'https://cdn.example/lag.mp3',
          },
        ]);
      }
      return Response.json({
        items: [
          {
            soundId: 'pick',
            title: 'Dominator',
            artistName: 'EANP',
            artistUsername: null,
            channelSlug: 'anna-virtanen-fi',
            bannerUrl: null,
            durationSec: 180,
            audioUrl: 'https://cdn.example/dom.mp3',
          },
          {
            soundId: 'yaniho-track',
            title: 'Hysterizer',
            artistName: 'Yaniho',
            artistUsername: 'yaniho',
            channelSlug: 'yaniho',
            bannerUrl: null,
            durationSec: 365,
            audioUrl: 'https://cdn.example/h.mp3',
          },
        ],
      });
    });

    const result = await fetchChannelSound('tahti-selects');
    expect(result.data.map((item) => item.title)).toEqual(['Lag', 'Dominator']);
    expect(result.data[1]?.channelSlug).toBe('anna-virtanen-fi');
  });

  it('leaves another channel on its own tracks', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      Response.json([{ id: 'owned', title: 'Lag' }]),
    );
    const result = await fetchChannelSound('yaniho');
    expect(result.data.map((item) => item.title)).toEqual(['Lag']);
  });
});
