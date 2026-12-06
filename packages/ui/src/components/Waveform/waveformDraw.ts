export type Rgb = [number, number, number];

export type WaveformDrawOptions = {
  /** Bar width and gap in CSS pixels. */
  barWidth: number;
  barGap: number;
  /** Draw bars standing on a baseline with a faded mirror image below. */
  reflection: boolean;
  /** Share of the height given to the reflection. */
  reflectionFraction: number;
  /** Opacity of the reflection at the baseline, fading to 0 at the bottom. */
  reflectionOpacity: number;
  /** Smallest drawn bar, as a share of the full height, so silence still
   * reads as a bar. */
  floor: number;
};

export const BOLD_DRAW_OPTIONS: WaveformDrawOptions = {
  barWidth: 3,
  barGap: 1.5,
  reflection: true,
  reflectionFraction: 0.3,
  reflectionOpacity: 0.5,
  floor: 0.04,
};

const REFLECTION_GAP_PX = 1;
const MIN_REFLECTION_HEIGHT_PX = 36;
const SHORT_REFLECTION_FRACTION = 0.22;
const BAR_HEIGHT_SHARE = 0.96;

type Channel = ArrayLike<number>;

/** Each bar shows the loudest peak inside its slice of the track, so short
 * transients survive the downsampling. Nothing is smoothed or boosted. */
export function barAmplitudes(
  channel: Channel,
  bars: number,
  floor: number,
): number[] {
  const total = channel.length;
  return Array.from({ length: bars }, (_, index) => {
    if (total === 0) {
      return floor;
    }
    const start = Math.floor((index / bars) * total);
    const end = Math.max(start + 1, Math.floor(((index + 1) / bars) * total));
    let peak = 0;
    for (let i = start; i < end && i < total; i++) {
      peak = Math.max(peak, Math.abs(channel[i] ?? 0));
    }
    return Math.min(1, Math.max(floor, peak));
  });
}

export function barCountFor(
  width: number,
  barWidth: number,
  barGap: number,
): number {
  return Math.max(1, Math.floor((width + barGap) / (barWidth + barGap)));
}

function pixelRatioOf(canvas: HTMLCanvasElement): number {
  const cssWidth = Number.parseFloat(canvas.style.width);
  if (Number.isFinite(cssWidth) && cssWidth > 0) {
    return canvas.width / cssWidth;
  }
  return window.devicePixelRatio || 1;
}

function bar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  if (typeof ctx.roundRect === 'function' && radius > 0) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    ctx.fill();
    return;
  }
  ctx.fillRect(x, y, width, height);
}

/** `renderFunction` for wavesurfer: bold bars, optionally on a baseline with
 * a faded reflection. wavesurfer sets `fillStyle` to the wave colour and
 * recolours the alpha shape for the played part, so the reflection fade
 * carries over to the progress colour. */
export function drawBoldWaveform(
  channels: Array<Channel>,
  ctx: CanvasRenderingContext2D,
  options: WaveformDrawOptions,
) {
  const canvas = ctx.canvas;
  const pr = pixelRatioOf(canvas);
  const width = canvas.width;
  const height = canvas.height;
  const channel = channels[0] ?? [];
  const barWidth = options.barWidth * pr;
  const barGap = options.barGap * pr;
  const count = barCountFor(width, barWidth, barGap);
  const step = width / count;
  const drawn = Math.max(1, step - barGap);
  const amplitudes = barAmplitudes(channel, count, options.floor);
  const radius = Math.min(drawn / 2, 2 * pr);
  const reflectionFraction =
    height / pr < MIN_REFLECTION_HEIGHT_PX
      ? Math.min(options.reflectionFraction, SHORT_REFLECTION_FRACTION)
      : options.reflectionFraction;

  if (!options.reflection) {
    amplitudes.forEach((amp, index) => {
      const bh = Math.max(pr, amp * height * BAR_HEIGHT_SHARE);
      bar(ctx, index * step, (height - bh) / 2, drawn, bh, radius);
    });
    return;
  }

  const baseline = Math.round(height * (1 - reflectionFraction));
  const rise = baseline * BAR_HEIGHT_SHARE;
  const reflectionTop = baseline + REFLECTION_GAP_PX * pr;
  const reflectionHeight = height - reflectionTop;
  amplitudes.forEach((amp, index) => {
    const bh = Math.max(pr, amp * rise);
    const x = index * step;
    bar(ctx, x, baseline - bh, drawn, bh, radius);
    const rh = Math.min(bh, reflectionHeight);
    if (rh > 0) {
      bar(ctx, x, reflectionTop, drawn, rh, radius);
    }
  });
  if (reflectionHeight > 0) {
    const fade = ctx.createLinearGradient(0, reflectionTop, 0, height);
    fade.addColorStop(0, `rgba(0, 0, 0, ${1 - options.reflectionOpacity})`);
    fade.addColorStop(1, 'rgba(0, 0, 0, 1)');
    const previous = ctx.globalCompositeOperation;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = fade;
    ctx.fillRect(0, reflectionTop, width, reflectionHeight);
    ctx.globalCompositeOperation = previous;
  }
}

const MIN_TINT_SATURATION = 0.12;
const PLAYED_SATURATION_MIN = 0.72;
const PLAYED_SATURATION_MAX = 1;
const PLAYED_LIGHTNESS_DARK = 0.66;
const PLAYED_LIGHTNESS_LIGHT = 0.38;
const UNPLAYED_SATURATION = 0.58;
const UNPLAYED_LIGHTNESS_DARK = 0.36;
const UNPLAYED_LIGHTNESS_LIGHT = 0.68;
const CURSOR_SATURATION = 0.9;
const CURSOR_LIGHTNESS_DARK = 0.78;
const CURSOR_LIGHTNESS_LIGHT = 0.32;

export function rgbToHsl([r, g, b]: Rgb): [number, number, number] {
  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const lightness = (max + min) / 2;
  const delta = max - min;
  if (delta === 0) {
    return [0, 0, lightness];
  }
  const saturation = delta / (1 - Math.abs(2 * lightness - 1));
  let hue: number;
  if (max === red) {
    hue = ((green - blue) / delta) % 6;
  } else if (max === green) {
    hue = (blue - red) / delta + 2;
  } else {
    hue = (red - green) / delta + 4;
  }
  return [(hue * 60 + 360) % 360, saturation, lightness];
}

/** Played bars use the cover's own hue; unplayed bars use the opposite hue,
 * both vivid, and sit on the other side of the played lightness so the two
 * stay apart for colour-blind viewers too. The playhead uses the same
 * opposite hue at a brighter/darker stop so it reads as a counter colour.
 * A grey cover returns `null`, which keeps the theme colours. */
export function coverWaveformColors(
  rgb: Rgb | null | undefined,
  dark: boolean,
): { played: string; unplayed: string; cursor: string } | null {
  if (!rgb) {
    return null;
  }
  const [hue, saturation] = rgbToHsl(rgb);
  if (saturation < MIN_TINT_SATURATION) {
    return null;
  }
  const played = Math.round(
    Math.min(
      PLAYED_SATURATION_MAX,
      Math.max(PLAYED_SATURATION_MIN, saturation),
    ) * 100,
  );
  const opposite = Math.round((hue + 180) % 360);
  const percent = (value: number) => Math.round(value * 100);
  return {
    played: `hsl(${Math.round(hue)} ${played}% ${percent(
      dark ? PLAYED_LIGHTNESS_DARK : PLAYED_LIGHTNESS_LIGHT,
    )}%)`,
    unplayed: `hsl(${opposite} ${percent(UNPLAYED_SATURATION)}% ${percent(
      dark ? UNPLAYED_LIGHTNESS_DARK : UNPLAYED_LIGHTNESS_LIGHT,
    )}%)`,
    cursor: `hsl(${opposite} ${percent(CURSOR_SATURATION)}% ${percent(
      dark ? CURSOR_LIGHTNESS_DARK : CURSOR_LIGHTNESS_LIGHT,
    )}%)`,
  };
}

/** True when the page background is darker than mid grey. Reads the colour
 * through a 1px canvas so any CSS colour syntax resolves; light is assumed
 * where canvas is unavailable. */
export function isDarkSurface(el: Element): boolean {
  const value = getComputedStyle(el)
    .getPropertyValue('--color-background')
    .trim();
  if (!value || typeof document === 'undefined') {
    return false;
  }
  const ctx = document.createElement('canvas').getContext?.('2d');
  if (!ctx) {
    return false;
  }
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = value;
  ctx.fillRect(0, 0, 1, 1);
  const [r = 255, g = 255, b = 255] = ctx.getImageData(0, 0, 1, 1).data;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.5;
}
