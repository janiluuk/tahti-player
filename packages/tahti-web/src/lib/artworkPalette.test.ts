import { describe, expect, it } from 'vitest';

import { extractArtworkPalette } from './artworkPalette';

function image(blocks: Array<[number, [number, number, number]]>): number[] {
  const data: number[] = [];
  for (const [pixels, [r, g, b]] of blocks) {
    for (let i = 0; i < pixels; i += 1) {
      data.push(r, g, b, 255);
    }
  }
  return data;
}

describe('extractArtworkPalette', () => {
  it('finds each colour of a cover, the largest area first', () => {
    const palette = extractArtworkPalette(
      image([
        [300, [20, 30, 120]],
        [200, [230, 60, 40]],
        [100, [250, 220, 40]],
      ]),
    )!;
    expect(palette.colors.slice(0, 3)).toEqual([
      [20, 30, 120],
      [230, 60, 40],
      [250, 220, 40],
    ]);
    expect(palette.colors).toHaveLength(3);
  });

  it('skips see-through pixels and returns null without any', () => {
    expect(extractArtworkPalette([10, 10, 10, 0, 10, 10, 10, 0])).toBeNull();
    const palette = extractArtworkPalette([
      ...image([[4, [200, 0, 0]]]),
      0,
      255,
      0,
      0,
    ])!;
    expect(palette.colors).toEqual([[200, 0, 0]]);
    expect(palette.average).toEqual([200, 0, 0]);
  });
});
