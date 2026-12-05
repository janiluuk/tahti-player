import type {
  MediaArtworkRenditionSrc,
  MediaArtworkRenditionWidth,
} from '@tahti-player/ui';

/** The tahti-org public media host. Images stored there get WebP copies next
 * to the original (`<url>.w256.webp`, `.w384.webp`, `.w640.webp`, `.w1280.webp`), made on
 * upload and by the nightly backfill (tahti-org `@tahti/images`). */
export const MEDIA_ORIGIN =
  import.meta.env.VITE_MEDIA_ORIGIN?.replace(/\/$/, '') ||
  'https://cdn.tahti.live';

const RASTER_PATH = /\.(jpe?g|png|webp|gif|avif)$/i;
const RENDITION_PATH = /\.w\d+\.webp$/;

/** The bundled default covers (`public/artwork-presets/`) ship 256, 384
 * and 640 px copies next to the 800 px original. */
const PRESET_PATH = /^\/artwork-presets\/artwork-\d{2}\.webp$/;

function bundledPresetPath(src: string): string | null {
  if (src.startsWith('/')) {
    return PRESET_PATH.test(src) ? src : null;
  }
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const url = new URL(src);
    return url.origin === window.location.origin &&
      !url.search &&
      PRESET_PATH.test(url.pathname)
      ? url.pathname
      : null;
  } catch {
    return null;
  }
}

export function imageRenditionUrl(
  src: string,
  width: MediaArtworkRenditionWidth,
  mediaOrigin: string = MEDIA_ORIGIN,
): string | null {
  const preset = bundledPresetPath(src);
  if (preset) {
    return width === 1280 ? src : preset.replace(/\.webp$/, `.w${width}.webp`);
  }
  let url: URL;
  try {
    url = new URL(src);
  } catch {
    return null;
  }
  // A query string means a presigned link: its signature covers the exact
  // key, so a sibling key cannot be derived from it.
  if (url.origin !== mediaOrigin || url.search) {
    return null;
  }
  if (!RASTER_PATH.test(url.pathname) || RENDITION_PATH.test(url.pathname)) {
    return null;
  }
  return `${url.origin}${url.pathname}.w${width}.webp`;
}

export const mediaArtworkRendition: MediaArtworkRenditionSrc = (src, width) =>
  imageRenditionUrl(src, width);
