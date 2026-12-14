import { useEffect, useState } from 'react';

import { extractArtworkPalette, type ArtworkPalette } from './artworkPalette';
import { sameOriginArtworkSrc } from './imageRenditions';

const SAMPLE_SIZE = 48;
const CACHE_LIMIT = 64;
const cache = new Map<string, ArtworkPalette | null>();

function remember(url: string, palette: ArtworkPalette | null) {
  cache.set(url, palette);
  if (cache.size > CACHE_LIMIT) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) {
      cache.delete(oldest);
    }
  }
}

/** The cover's main colours and average, read from a small canvas copy and
 * kept per URL. Null while loading, without a URL, or when the image can't
 * be read (a CORS-tainted canvas). */
export function useArtworkPalette(
  url: string | null | undefined,
): ArtworkPalette | null {
  const [palette, setPalette] = useState<ArtworkPalette | null>(() =>
    url ? (cache.get(url) ?? null) : null,
  );

  useEffect(() => {
    if (!url) {
      setPalette(null);
      return;
    }
    if (cache.has(url)) {
      setPalette(cache.get(url) ?? null);
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      let result: ArtworkPalette | null = null;
      try {
        const canvas = document.createElement('canvas');
        canvas.width = SAMPLE_SIZE;
        canvas.height = SAMPLE_SIZE;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
          result = extractArtworkPalette(
            ctx.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE).data,
          );
        }
      } catch {
        result = null;
      }
      remember(url, result);
      if (!cancelled) {
        setPalette(result);
      }
    };
    img.onerror = () => {
      if (!cancelled) {
        setPalette(null);
      }
    };
    img.src = sameOriginArtworkSrc(url);
    return () => {
      cancelled = true;
    };
  }, [url]);

  return palette;
}
