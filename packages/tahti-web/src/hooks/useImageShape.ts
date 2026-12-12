import { useEffect, useState } from 'react';

export type ImageShape = { width: number; height: number; portrait: boolean };

const shapes = new Map<string, ImageShape>();

/** Natural size of an image (loaded once per URL) and whether it stands
 * taller than wide. Null until known or without a URL. */
export function useImageShape(
  url: string | null | undefined,
): ImageShape | null {
  const [shape, setShape] = useState<ImageShape | null>(() =>
    url ? (shapes.get(url) ?? null) : null,
  );
  useEffect(() => {
    if (!url) {
      setShape(null);
      return;
    }
    const known = shapes.get(url);
    if (known) {
      setShape(known);
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (!img.naturalWidth || !img.naturalHeight) {
        return;
      }
      const found = {
        width: img.naturalWidth,
        height: img.naturalHeight,
        portrait: img.naturalHeight > img.naturalWidth * 1.05,
      };
      shapes.set(url, found);
      if (!cancelled) {
        setShape(found);
      }
    };
    img.src = url;
    return () => {
      cancelled = true;
    };
  }, [url]);
  return shape;
}
