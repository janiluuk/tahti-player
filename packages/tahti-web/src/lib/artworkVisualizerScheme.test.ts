import { describe, expect, it } from 'vitest';

import {
  artworkVisualizerScheme,
  coverMotion,
} from './artworkVisualizerScheme';

const CHANNEL_SCHEME = {
  accent: '#22D3EE',
  highlight: '#A78BFA',
  bg: '#0B1220',
  text: '#F8FAFC',
  muted: '#64748B',
};

describe('artworkVisualizerScheme', () => {
  it('keeps the channel scheme without artwork colour', () => {
    expect(artworkVisualizerScheme(CHANNEL_SCHEME, null)).toBe(CHANNEL_SCHEME);
  });

  it('keeps the channel scheme for grey artwork', () => {
    expect(artworkVisualizerScheme(CHANNEL_SCHEME, [128, 128, 128])).toBe(
      CHANNEL_SCHEME,
    );
    expect(artworkVisualizerScheme(CHANNEL_SCHEME, [130, 128, 126])).toBe(
      CHANNEL_SCHEME,
    );
  });

  it('takes accent from the artwork hue and a shifted highlight', () => {
    expect(artworkVisualizerScheme(CHANNEL_SCHEME, [0, 0, 255])).toEqual({
      ...CHANNEL_SCHEME,
      accent: '#0000FF',
      highlight: '#CF70FF',
      palette: ['#0000FF', '#CF70FF'],
      bg: '#09091B',
      motion: 1.15,
    });
  });

  it('brightens and saturates dark, muddy artwork', () => {
    expect(artworkVisualizerScheme(CHANNEL_SCHEME, [60, 30, 20])).toMatchObject(
      {
        accent: '#C65C39',
        highlight: '#DFD890',
      },
    );
  });

  it('takes the highlight from the cover’s most different colour and keeps every colourful one', () => {
    const scheme = artworkVisualizerScheme(
      CHANNEL_SCHEME,
      [90, 60, 90],
      [
        [20, 30, 140],
        [40, 50, 170],
        [128, 128, 128],
        [240, 200, 30],
      ],
    );
    expect(scheme.accent).toBe('#2030DF');
    expect(scheme.highlight).toBe('#F0C81E');
    expect(scheme.palette).toHaveLength(3);
    expect(scheme.bg).toMatch(/^#0/);
  });

  it('uses a grey-averaged cover when it still has colourful areas', () => {
    expect(
      artworkVisualizerScheme(
        CHANNEL_SCHEME,
        [128, 128, 128],
        [
          [128, 128, 128],
          [200, 30, 30],
        ],
      ).accent,
    ).not.toBe(CHANNEL_SCHEME.accent);
  });
});

describe('coverMotion', () => {
  it('slows for dark, muted covers and quickens for bright, vivid ones', () => {
    expect(coverMotion({ hue: 0, saturation: 0.2, lightness: 0.15 })).toBe(0.7);
    expect(coverMotion({ hue: 0, saturation: 0.9, lightness: 0.55 })).toBe(
      1.15,
    );
    expect(coverMotion({ hue: 0, saturation: 0.5, lightness: 0.4 })).toBe(1);
  });
});
