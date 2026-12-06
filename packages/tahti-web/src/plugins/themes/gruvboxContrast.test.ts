import { describe, expect, it } from 'vitest';

import { GRUVBOX_THEME } from './presets-community-claude-to-neon';

const channel = (value: number) => Math.min(1, Math.max(0, value));

function luminance(oklch: string): number {
  const [l, c, h] = (oklch.match(/-?\d*\.?\d+/g) ?? []).map(Number);
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const lms = [
    l + 0.3963377774 * a + 0.2158037573 * b,
    l - 0.1055613458 * a - 0.0638541728 * b,
    l - 0.0894841775 * a - 1.291485548 * b,
  ].map((value) => value ** 3);
  const r =
    4.0767416621 * lms[0] - 3.3077115913 * lms[1] + 0.2309699292 * lms[2];
  const g =
    -1.2684380046 * lms[0] + 2.6097574011 * lms[1] - 0.3413193965 * lms[2];
  const blue =
    -0.0041960863 * lms[0] - 0.7034186147 * lms[1] + 1.707614701 * lms[2];
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(blue);
}

function contrast(foreground: string, background: string): number {
  const [light, dark] = [luminance(foreground), luminance(background)].sort(
    (x, y) => y - x,
  );
  return (light + 0.05) / (dark + 0.05);
}

describe('Gruvbox contrast', () => {
  const dark = { ...GRUVBOX_THEME.vars, ...GRUVBOX_THEME.dark };

  it('keeps dark filled buttons well above AA for body text', () => {
    expect(
      contrast(dark['primary-foreground'], dark.primary),
    ).toBeGreaterThanOrEqual(8);
  });

  it('keeps the primary readable on the dark page', () => {
    expect(contrast(dark.primary, dark.background)).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps light filled buttons at AA', () => {
    const light = GRUVBOX_THEME.vars;
    expect(
      contrast(light['primary-foreground'], light.primary),
    ).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps secondary text at AA on the dark page and raised panels', () => {
    for (const surface of [dark.background, dark['background-secondary']]) {
      expect(
        contrast(dark['foreground-secondary'], surface),
      ).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each(['green', 'yellow', 'purple', 'blue', 'orange', 'cyan', 'red'])(
    'keeps the %s accent readable as text on dark raised panels',
    (accent) => {
      expect(
        contrast(dark[`accent-${accent}`], dark['background-secondary']),
      ).toBeGreaterThanOrEqual(4.5);
    },
  );

  it('keeps light secondary text at AA on raised panels', () => {
    const light = GRUVBOX_THEME.vars;
    for (const surface of [light.background, light['background-secondary']]) {
      expect(
        contrast(light['foreground-secondary'], surface),
      ).toBeGreaterThanOrEqual(5);
    }
  });
});
