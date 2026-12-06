import { describe, expect, it } from 'vitest';

import { resolveArtworkVisualizerPreset } from './artworkVisualizer';

const WATER = ['WATER_RIPPLE', 'WAVEFORM_BARS', 'PARTICLE_FIELD'] as const;

describe('resolveArtworkVisualizerPreset', () => {
  it('returns a calm water variant for track artwork', () => {
    expect(WATER).toContain(resolveArtworkVisualizerPreset('release-1'));
  });

  it('is stable for the same item', () => {
    expect(resolveArtworkVisualizerPreset('playlist-1')).toBe(
      resolveArtworkVisualizerPreset('playlist-1'),
    );
  });

  it('covers every water variant across seeds', () => {
    const seen = new Set(
      Array.from({ length: 40 }, (_, index) =>
        resolveArtworkVisualizerPreset(`track-${index}`),
      ),
    );
    for (const id of WATER) {
      expect(seen.has(id)).toBe(true);
    }
  });
});
