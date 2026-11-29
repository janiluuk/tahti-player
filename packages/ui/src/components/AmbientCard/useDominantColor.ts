import { useEffect, useState } from 'react';

const SAMPLE_SIZE = 24;
const CACHE_LIMIT = 256;
type Rgb = [number, number, number];

const colorCache = new Map<string, Rgb | null>();
const colorRequests = new Map<string, Promise<Rgb | null>>();

const rememberColor = (url: string, color: Rgb | null) => {
  colorCache.delete(url);
  colorCache.set(url, color);
  if (colorCache.size > CACHE_LIMIT) {
    const oldest = colorCache.keys().next().value;
    if (oldest !== undefined) {
      colorCache.delete(oldest);
    }
  }
};

const sampleDominantColor = (url: string): Promise<Rgb | null> => {
  const cached = colorCache.get(url);
  if (cached !== undefined || colorCache.has(url)) {
    return Promise.resolve(cached ?? null);
  }
  const pending = colorRequests.get(url);
  if (pending) {
    return pending;
  }

  const request = new Promise<Rgb | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = SAMPLE_SIZE;
        canvas.height = SAMPLE_SIZE;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
        const { data } = ctx.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
        let r = 0;
        let g = 0;
        let b = 0;
        let n = 0;
        for (let i = 0; i < data.length; i += 4) {
          r += data[i]!;
          g += data[i + 1]!;
          b += data[i + 2]!;
          n += 1;
        }
        resolve(
          n > 0
            ? [Math.round(r / n), Math.round(g / n), Math.round(b / n)]
            : null,
        );
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  }).then((color) => {
    colorRequests.delete(url);
    rememberColor(url, color);
    return color;
  });

  colorRequests.set(url, request);
  return request;
};

export const resetDominantColorCache = () => {
  colorCache.clear();
  colorRequests.clear();
};

/** Average RGB of an image via a small offscreen canvas. Returns null
 * while loading, on a missing url, or if the canvas is CORS-tainted. */
export function useDominantColor(url: string | null | undefined): Rgb | null {
  const [color, setColor] = useState<Rgb | null>(() =>
    url && colorCache.has(url) ? (colorCache.get(url) ?? null) : null,
  );

  useEffect(() => {
    if (!url) {
      setColor(null);
      return;
    }
    if (colorCache.has(url)) {
      setColor(colorCache.get(url) ?? null);
      return;
    }
    let cancelled = false;
    setColor(null);
    void sampleDominantColor(url).then((sampled) => {
      if (cancelled) {
        return;
      }
      setColor(sampled);
    });
    return () => {
      cancelled = true;
    };
  }, [url]);

  return color;
}

export function luminance(rgb: [number, number, number]): number {
  return (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
}

/** Bright covers get a light frosted label (dark text); dark covers get
 * a dark frosted label (light text) so titles stay readable on glass. */
export function labelTone(
  rgb: [number, number, number] | null,
): 'light' | 'dark' {
  if (!rgb) {
    return 'dark';
  }
  return luminance(rgb) > 0.62 ? 'light' : 'dark';
}
