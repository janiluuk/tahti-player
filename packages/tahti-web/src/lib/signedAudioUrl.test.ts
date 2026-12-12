import { beforeEach, describe, expect, it, vi } from 'vitest';

import { fetchTrackDetail } from '../api/client';
import { freshSoundStreamUrl, isSignedStorageUrl } from './signedAudioUrl';

vi.mock('../api/client', () => ({
  fetchTrackDetail: vi.fn(),
}));

describe('signedAudioUrl', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('isSignedStorageUrl', () => {
    it('detects X-Amz-Signature query parameter case-insensitively', () => {
      expect(
        isSignedStorageUrl(
          'https://r2.tahti.live/a.mp3?X-Amz-Signature=abc123',
        ),
      ).toBe(true);
      expect(
        isSignedStorageUrl(
          'https://r2.tahti.live/a.mp3?foo=1&x-amz-signature=abc',
        ),
      ).toBe(true);
      expect(isSignedStorageUrl('https://cdn.tahti.live/a.mp3')).toBe(false);
    });
  });

  describe('freshSoundStreamUrl', () => {
    it('returns the fresh audioUrl from fetchTrackDetail', async () => {
      vi.mocked(fetchTrackDetail).mockResolvedValue({
        data: { audioUrl: 'https://cdn.tahti.live/fresh.mp3' },
      } as Awaited<ReturnType<typeof fetchTrackDetail>>);

      await expect(freshSoundStreamUrl('s1')).resolves.toBe(
        'https://cdn.tahti.live/fresh.mp3',
      );
      expect(fetchTrackDetail).toHaveBeenCalledWith('s1');
    });

    it('returns null when audioUrl is missing or the request rejects', async () => {
      vi.mocked(fetchTrackDetail).mockResolvedValue({
        data: { audioUrl: null },
      } as unknown as Awaited<ReturnType<typeof fetchTrackDetail>>);
      await expect(freshSoundStreamUrl('s2')).resolves.toBeNull();

      vi.mocked(fetchTrackDetail).mockRejectedValue(new Error('network'));
      await expect(freshSoundStreamUrl('s3')).resolves.toBeNull();
    });
  });
});
