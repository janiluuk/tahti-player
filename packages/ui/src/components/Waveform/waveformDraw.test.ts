import { describe, expect, it, vi } from 'vitest';

import {
  barAmplitudes,
  barCountFor,
  BOLD_DRAW_OPTIONS,
  coverWaveformColors,
  drawBoldWaveform,
  rgbToHsl,
} from './waveformDraw';

function fakeContext(width: number, height: number) {
  const calls: Array<{ x: number; y: number; w: number; h: number }> = [];
  const fades: Array<{ w: number }> = [];
  const gradient = { addColorStop: vi.fn() };
  const composite: string[] = [];
  const ctx = {
    canvas: { width, height, style: { width: `${width}px` } },
    fillStyle: '',
    set globalCompositeOperation(value: string) {
      composite.push(value);
    },
    get globalCompositeOperation() {
      return composite[composite.length - 1] ?? 'source-over';
    },
    fillRect: (x: number, y: number, w: number, h: number) => {
      if (composite[composite.length - 1] === 'destination-out') {
        fades.push({ w });
        return;
      }
      calls.push({ x, y, w, h });
    },
    createLinearGradient: vi.fn(() => gradient),
  };
  return {
    ctx: ctx as unknown as CanvasRenderingContext2D,
    calls,
    composite,
    gradient,
  };
}

function hslLightness(color: string): number {
  return Number(/(\d+)%\)$/.exec(color)![1]) / 100;
}

describe('barAmplitudes', () => {
  it('keeps the loudest value in each bar so transients survive', () => {
    const channel = [0.1, 0.9, 0.1, 0.1, 0.2, 0.1, 0.1, 0.1];
    expect(barAmplitudes(channel, 2, 0.04)).toEqual([0.9, 0.2]);
  });

  it('floors silence so a bar is still drawn', () => {
    expect(barAmplitudes([0, 0, 0, 0], 2, 0.04)).toEqual([0.04, 0.04]);
  });

  it('uses the floor when there is no data', () => {
    expect(barAmplitudes([], 3, 0.04)).toEqual([0.04, 0.04, 0.04]);
  });

  it('never exceeds full height', () => {
    expect(barAmplitudes([4], 1, 0.04)).toEqual([1]);
  });
});

describe('barCountFor', () => {
  it('fits bars and gaps into the width', () => {
    expect(barCountFor(450, 3, 1.5)).toBe(100);
  });

  it('always draws at least one bar', () => {
    expect(barCountFor(0, 3, 1.5)).toBe(1);
  });
});

describe('drawBoldWaveform', () => {
  const channel = Array.from({ length: 90 }, (_, i) => (i % 9) / 9);

  it('stands bars on a baseline with a mirrored reflection below', () => {
    const { ctx, calls } = fakeContext(180, 100);
    drawBoldWaveform([channel], ctx, BOLD_DRAW_OPTIONS);
    const baseline = Math.round(100 * 0.7);
    const bars = calls.filter((c) => c.y + c.h <= baseline + 0.001);
    const reflections = calls.filter((c) => c.y > baseline);
    expect(bars.length).toBeGreaterThan(0);
    expect(reflections.length).toBe(bars.length);
    for (const r of reflections) {
      expect(r.y + r.h).toBeLessThanOrEqual(100.001);
    }
  });

  it('fades the reflection out with destination-out and restores the mode', () => {
    const { ctx, composite, gradient } = fakeContext(180, 100);
    drawBoldWaveform([channel], ctx, BOLD_DRAW_OPTIONS);
    expect(composite).toContain('destination-out');
    expect(composite[composite.length - 1]).toBe('source-over');
    expect(gradient.addColorStop).toHaveBeenCalledTimes(2);
  });

  it('centres bars and skips the fade when reflection is off', () => {
    const { ctx, calls, composite } = fakeContext(180, 100);
    drawBoldWaveform([channel], ctx, {
      ...BOLD_DRAW_OPTIONS,
      reflection: false,
    });
    expect(composite).toEqual([]);
    for (const c of calls) {
      expect(c.y + c.h / 2).toBeCloseTo(50, 5);
    }
  });

  it('keeps a bar visible for silent buckets', () => {
    const { ctx, calls } = fakeContext(60, 100);
    drawBoldWaveform([[0, 0, 0, 0]], ctx, {
      ...BOLD_DRAW_OPTIONS,
      reflection: false,
    });
    expect(calls.length).toBeGreaterThan(0);
    for (const c of calls) {
      expect(c.h).toBeGreaterThanOrEqual(1);
    }
  });
});

describe('coverWaveformColors', () => {
  it('returns null without a cover colour', () => {
    expect(coverWaveformColors(null, true)).toBeNull();
    expect(coverWaveformColors(undefined, false)).toBeNull();
  });

  it('returns null for a grey cover so the theme colours stay', () => {
    expect(coverWaveformColors([128, 128, 130], true)).toBeNull();
  });

  it('plays in the cover hue and unplayed/cursor in the opposite hue', () => {
    const [hue] = rgbToHsl([200, 60, 40]);
    const colors = coverWaveformColors([200, 60, 40], true)!;
    const opposite = Math.round((hue + 180) % 360);
    expect(colors.played).toContain(`hsl(${Math.round(hue)} `);
    expect(colors.unplayed).toContain(`hsl(${opposite} `);
    expect(colors.cursor).toContain(`hsl(${opposite} `);
    expect(hslLightness(colors.cursor)).toBeGreaterThan(
      hslLightness(colors.unplayed),
    );
  });

  it.each([true, false])(
    'separates played from unplayed by lightness (dark=%s)',
    (dark) => {
      const colors = coverWaveformColors([40, 90, 200], dark)!;
      const gap = Math.abs(
        hslLightness(colors.played) - hslLightness(colors.unplayed),
      );
      expect(gap).toBeGreaterThanOrEqual(0.25);
      if (dark) {
        expect(hslLightness(colors.played)).toBeGreaterThan(
          hslLightness(colors.unplayed),
        );
      } else {
        expect(hslLightness(colors.played)).toBeLessThan(
          hslLightness(colors.unplayed),
        );
      }
    },
  );
});
