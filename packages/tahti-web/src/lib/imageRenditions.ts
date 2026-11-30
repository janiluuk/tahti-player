import type {
  MediaArtworkRenditionSrc,
  MediaArtworkRenditionWidth,
} from '@tahti-player/ui';

/** The tahti-org public media host. Images stored there get WebP copies next
 * to the original (`<url>.w256.webp`, `.w640.webp`, `.w1280.webp`), made on
 * upload and by the nightly backfill (tahti-org `@tahti/images`). */
export const MEDIA_ORIGIN =
  import.meta.env.VITE_MEDIA_ORIGIN?.replace(/\/$/, '') ||
  'https://cdn.tahti.live';

const RASTER_PATH = /\.(jpe?g|png|webp|gif|avif)$/i;
const RENDITION_PATH = /\.w\d+\.webp$/;

export function imageRenditionUrl(
  src: string,
  width: MediaArtworkRenditionWidth,
  mediaOrigin: string = MEDIA_ORIGIN,
): string | null {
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
