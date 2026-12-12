import { describe, expect, it } from 'vitest';

import {
  DEFAULT_ARTWORK_COUNT,
  defaultArtworkUrl,
  isPlaceholderArtworkUrl,
  placeholderArtworkUrl,
} from './placeholderArt';

describe('placeholderArt', () => {
  describe('placeholderArtworkUrl and isPlaceholderArtworkUrl', () => {
    it('generates deterministic SVG data URLs recognized by isPlaceholderArtworkUrl', () => {
      const a = placeholderArtworkUrl('track-1');
      const b = placeholderArtworkUrl('track-1');
      expect(a).toBe(b);
      expect(a.startsWith('data:image/svg+xml,')).toBe(true);
      expect(isPlaceholderArtworkUrl(a)).toBe(true);
    });

    it('rejects non-placeholder URLs and custom SVGs', () => {
      expect(isPlaceholderArtworkUrl('https://cdn.tahti.live/cover.jpg')).toBe(
        false,
      );
      expect(isPlaceholderArtworkUrl('data:image/svg+xml,<svg></svg>')).toBe(
        false,
      );
    });
  });

  describe('defaultArtworkUrl', () => {
    it('returns a deterministic preset path within 01..DEFAULT_ARTWORK_COUNT', () => {
      const url = defaultArtworkUrl('artist-slug');
      expect(url).toBe(defaultArtworkUrl('artist-slug'));
      const match = url.match(/^\/artwork-presets\/artwork-(\d{2})\.webp$/);
      expect(match).not.toBeNull();
      const num = Number(match![1]);
      expect(num).toBeGreaterThanOrEqual(1);
      expect(num).toBeLessThanOrEqual(DEFAULT_ARTWORK_COUNT);
    });
  });
});
