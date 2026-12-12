export type Rgb = [number, number, number];

type AccentScheme = {
  accent: string;
  highlight: string;
  bg?: string;
  palette?: string[];
  motion?: number;
};

/** Below this HSL saturation the artwork reads as grey, and a grey accent
 * looks worse than the channel's own colours. */
const GREYSCALE_SATURATION = 0.1;
const MIN_ACCENT_SATURATION = 0.55;
const ACCENT_LIGHTNESS_MIN = 0.5;
const ACCENT_LIGHTNESS_MAX = 0.65;
const HIGHLIGHT_HUE_SHIFT_DEGREES = 40;
const HIGHLIGHT_LIGHTNESS = 0.72;
const FULL_TURN_DEGREES = 360;
const CHANNEL_MAX = 255;
const DISTINCT_HUE_DEGREES = 25;
const BACKGROUND_LIGHTNESS = 0.07;
const BACKGROUND_SATURATION_MAX = 0.5;
const CALM_MOTION = 0.7;
const LIVELY_MOTION = 1.15;

/** Dark, muted covers move slower; bright, vivid ones a little faster. */
export function coverMotion({ saturation, lightness }: Hsl): number {
  if (lightness < 0.3 && saturation < 0.35) {
    return CALM_MOTION;
  }
  if (lightness > 0.45 && saturation > 0.6) {
    return LIVELY_MOTION;
  }
  return 1;
}

export type Hsl = { hue: number; saturation: number; lightness: number };

function rgbToHsl([red, green, blue]: Rgb): Hsl {
  const r = red / CHANNEL_MAX;
  const g = green / CHANNEL_MAX;
  const b = blue / CHANNEL_MAX;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lightness = (max + min) / 2;
  const delta = max - min;
  if (delta === 0) {
    return { hue: 0, saturation: 0, lightness };
  }
  const saturation = delta / (1 - Math.abs(2 * lightness - 1));
  let sector: number;
  if (max === r) {
    sector = ((g - b) / delta) % 6;
  } else if (max === g) {
    sector = (b - r) / delta + 2;
  } else {
    sector = (r - g) / delta + 4;
  }
  const hue = (sector * 60 + FULL_TURN_DEGREES) % FULL_TURN_DEGREES;
  return { hue, saturation, lightness };
}

function hslToHex({ hue, saturation, lightness }: Hsl): string {
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const sector = hue / 60;
  const second = chroma * (1 - Math.abs((sector % 2) - 1));
  const [r, g, b] =
    sector < 1
      ? [chroma, second, 0]
      : sector < 2
        ? [second, chroma, 0]
        : sector < 3
          ? [0, chroma, second]
          : sector < 4
            ? [0, second, chroma]
            : sector < 5
              ? [second, 0, chroma]
              : [chroma, 0, second];
  const offset = lightness - chroma / 2;
  const toHex = (channel: number) =>
    Math.round((channel + offset) * CHANNEL_MAX)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

function glow({ hue, saturation, lightness }: Hsl): Hsl {
  return {
    hue,
    saturation: Math.max(saturation, MIN_ACCENT_SATURATION),
    lightness: clamp(lightness, ACCENT_LIGHTNESS_MIN, ACCENT_LIGHTNESS_MAX),
  };
}

function hueGap(a: number, b: number): number {
  const gap = Math.abs(a - b) % FULL_TURN_DEGREES;
  return Math.min(gap, FULL_TURN_DEGREES - gap);
}

/** The cover's colours made bright and saturated enough to glow on a dark
 * scene, the largest area first; grey ones are left out. */
export function glowingPalette(colors: Rgb[]): string[] {
  return colors
    .map(rgbToHsl)
    .filter((hsl) => hsl.saturation >= GREYSCALE_SATURATION)
    .map((hsl) => hslToHex(glow(hsl)));
}

/** Accent, highlight, palette and background from the artwork: accent is
 * the cover's largest colourful area, highlight the most different hue in
 * it (else a shifted accent), `palette` every glowing cover colour for
 * presets that use more than two, and `bg` a near-black tint of the
 * cover's main colour. Missing or grey artwork keeps the channel's scheme. */
export function artworkVisualizerScheme<Scheme extends AccentScheme>(
  scheme: Scheme,
  artworkRgb: Rgb | null,
  paletteRgb: Rgb[] = [],
): Scheme {
  if (!artworkRgb) {
    return scheme;
  }
  const average = rgbToHsl(artworkRgb);
  const vivid = paletteRgb
    .map(rgbToHsl)
    .filter((hsl) => hsl.saturation >= GREYSCALE_SATURATION);
  if (average.saturation < GREYSCALE_SATURATION && vivid.length === 0) {
    return scheme;
  }
  const main = vivid[0] ?? average;
  const accent = glow(main);
  const contrast = vivid
    .slice(1)
    .filter((hsl) => hueGap(hsl.hue, main.hue) >= DISTINCT_HUE_DEGREES)
    .sort((a, b) => hueGap(b.hue, main.hue) - hueGap(a.hue, main.hue))[0];
  const highlight = contrast
    ? glow(contrast)
    : {
        hue: (main.hue + HIGHLIGHT_HUE_SHIFT_DEGREES) % FULL_TURN_DEGREES,
        saturation: accent.saturation,
        lightness: HIGHLIGHT_LIGHTNESS,
      };
  const accentHex = hslToHex(accent);
  const highlightHex = hslToHex(highlight);
  const palette = [
    accentHex,
    highlightHex,
    ...vivid
      .map((hsl) => hslToHex(glow(hsl)))
      .filter((hex) => hex !== accentHex && hex !== highlightHex),
  ];
  const dominant = paletteRgb[0] ? rgbToHsl(paletteRgb[0]) : average;
  return {
    ...scheme,
    accent: accentHex,
    highlight: highlightHex,
    palette,
    motion: coverMotion(average),
    ...(scheme.bg === undefined
      ? {}
      : {
          bg: hslToHex({
            hue: dominant.hue,
            saturation: Math.min(
              dominant.saturation,
              BACKGROUND_SATURATION_MAX,
            ),
            lightness: BACKGROUND_LIGHTNESS,
          }),
        }),
  };
}
